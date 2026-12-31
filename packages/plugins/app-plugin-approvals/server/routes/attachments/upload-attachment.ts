import { databaseManagerToken } from '@nocobase/db';
import { Hono } from 'hono';
import { serverFileRepositoryManagerToken } from '@nocobase/app-plugin-file/server';
import {
  driveManagerToken,
  type AppDriveConfig,
} from '@nocobase/app-server/drive';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  ApiError,
  apiBodyLimitMiddleware,
  apiErrorResponse,
  apiErrorResponses,
  apiValidator,
  dataResponse,
  describeRoute,
  defineApiRoutes,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import {
  ATTACHMENT_COLLECTION,
  canUpload,
  attachmentRef,
  orphanAttachmentCutoff,
  ApprovalFlowsError,
  DOMAIN,
  tags,
  viewerOf,
  AttachmentRefSchema,
  AttachmentUploadQuery,
  approvalRouter,
  approvalRouteMiddleware,
} from '@nocobase/app-plugin-approvals/server/route-kit';
import {
  approvalLockRunnerToken,
  approvalEngineToken,
  approvalViewsToken,
} from '@nocobase/app-plugin-approvals/server/tokens';

const approvalFlowsUploadAttachment: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes((app) => {
    const { container } = app;
    const {
      personalAuth: auth,
      authz,
      operation,
    } = approvalRouteMiddleware(app);
    const views = () => container.resolve(approvalViewsToken);
    const router = approvalRouter();
    router.post(
      '/approvalFlows/attachments',
      auth,
      authz,
      describeRoute({
        tags,
        ...operation('approvalFlowsUploadAttachment'),
        summary: 'Upload an approval attachment',
        description:
          'Supply approvalKey or documentId. Each user may have up to 50 unbound uploads. The caller must be able to edit an attachment field on the start form or specified document. The upload is bound when it is saved in the document values.',
        requestBody: {
          required: true,
          content: {
            'multipart/form-data': {
              schema: {
                type: 'object',
                required: ['file'],
                properties: {
                  file: { type: 'string', format: 'binary' },
                },
              },
            },
          },
        },
        responses: {
          201: dataResponse(AttachmentRefSchema),
          ...apiErrorResponses,
          400: apiErrorResponse(
            400,
            'Invalid multipart file or file storage is unavailable.',
          ),
          409: apiErrorResponse(
            409,
            'ATTACHMENT_LIMIT reached: save or submit the document before uploading more files. UPLOAD_BUSY: another upload by the same person is still being recorded; try again.',
          ),
          413: apiErrorResponse(413),
          415: apiErrorResponse(415),
        },
      }),
      apiValidator('query', AttachmentUploadQuery),
      async (c, next) => {
        const { approvalKey, documentId } = c.req.valid('query');
        const viewer = await viewerOf(c);
        let allowed: boolean;
        if (documentId) {
          const context = await views().attachmentAccess(documentId, viewer);
          allowed = !!context && canUpload(context.model, context.access);
        } else if (approvalKey) {
          const model = await container
            .resolve(approvalEngineToken)
            .startable(approvalKey, viewer.id);
          allowed = canUpload(model, model.columnFields('start'));
        } else {
          throw new ApprovalFlowsError(
            'INVALID_ARGUMENT',
            'Supply approvalKey or documentId.',
          );
        }
        if (!allowed)
          throw new ApprovalFlowsError(
            'PERMISSION_DENIED',
            'No attachment field is writable here.',
          );
        const disk = app.config.get<AppDriveConfig>('drive')?.default;
        if (
          !disk ||
          !container.has(serverFileRepositoryManagerToken) ||
          !container.has(driveManagerToken)
        )
          throw new ApprovalFlowsError(
            'INVALID_ARGUMENT',
            'Approval file storage is unavailable.',
          );
        const maxBytes =
          container.resolve(driveManagerToken).getUploadLimit(disk)
            .maxFileSizeMb *
          1024 *
          1024;
        await apiBodyLimitMiddleware(maxBytes)(c, next);
      },
      async (c) => {
        if (
          !c.req
            .header('content-type')
            ?.toLowerCase()
            .startsWith('multipart/form-data;')
        )
          throw new ApiError({
            status: 'INVALID_ARGUMENT',
            reason: 'UNSUPPORTED_MEDIA_TYPE',
            domain: DOMAIN,
            message: 'Expected multipart/form-data.',
            httpStatus: 415,
          });
        const form = await c.req.raw.formData().catch(() => {
          throw new ApprovalFlowsError(
            'INVALID_ARGUMENT',
            'Invalid multipart body.',
          );
        });
        const [file, extra] = form.getAll('file');
        if (!(file instanceof File) || extra !== undefined)
          throw new ApprovalFlowsError(
            'INVALID_ARGUMENT',
            'Exactly one file is required.',
            { field: 'file' },
          );

        const uploadedById = String(c.get('auth')!.user.id);
        const lock = `approvalFlows:uploads:${uploadedById}`;
        const record = await container
          .resolve(approvalLockRunnerToken)(lock, async () => {
            const files = container
              .resolve(databaseManagerToken)
              .connection()
              .repository(ATTACHMENT_COLLECTION);
            // Expired uploads no longer count, even while a failed storage deletion keeps their record for the next sweep.
            if (
              (await files.count({
                filter: (f) =>
                  f.and([
                    f.string('uploadedById').eq(uploadedById),
                    f.number('documentId').empty(),
                    f.date('createdAt').notBefore(orphanAttachmentCutoff()),
                  ]),
              })) >= 50
            )
              throw new ApiError({
                status: 'FAILED_PRECONDITION',
                reason: 'ATTACHMENT_LIMIT',
                domain: DOMAIN,
                message:
                  'You have 50 unbound attachments. Save or submit the document before uploading more files.',
                httpStatus: 409,
              });
            const manager = container.resolve(serverFileRepositoryManagerToken);
            const { record } = await manager
              .repository(ATTACHMENT_COLLECTION, {
                disk: app.config.get<AppDriveConfig>('drive')!.default,
                accessPath: '/uploads/approval-attachments',
                storagePrefix: 'approvals/attachments',
                policy: {
                  read: true,
                  create: {
                    scope: true,
                    defaults: { uploadedById },
                  },
                  update: false,
                  delete: false,
                },
              })
              .uploadOne({ file });
            return record;
          })
          .catch((error: unknown) => {
            // The same person uploading from another tab holds this lock; the approval itself is not busy.
            if (
              error instanceof ApprovalFlowsError &&
              error.code === 'APPROVAL_BUSY' &&
              error.details['lock'] === lock
            )
              throw new ApiError({
                status: 'ABORTED',
                reason: 'UPLOAD_BUSY',
                domain: DOMAIN,
                message:
                  'Another of your uploads is still being saved. Try again when it finishes.',
                httpStatus: 409,
              });
            throw error;
          });
        return c.json({ data: attachmentRef(record) }, 201);
      },
    );
    return new Hono().route('/', router);
  });

export default approvalFlowsUploadAttachment;
