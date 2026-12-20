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
  attachmentRef,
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
    const { auth, authz, operation } = approvalRouteMiddleware(app);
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
          'Supply approvalKey or documentId. Each user may have up to 50 unbound uploads. The caller must be an eligible initiator or a participant in the specified draft or in-flight document. The upload is bound when it is saved in the document values.',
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
            'ATTACHMENT_LIMIT reached. Save or submit the document before uploading more files.',
          ),
          413: apiErrorResponse(413),
          415: apiErrorResponse(415),
        },
      }),
      apiValidator('query', AttachmentUploadQuery),
      async (c, next) => {
        const { approvalKey, documentId } = c.req.valid('query');
        const { id } = await viewerOf(c);
        if (documentId) {
          const document = await views().requireVisibleDocument(documentId, {
            id,
          });
          if (!['draft', 'running', 'returned'].includes(document.status))
            throw new ApprovalFlowsError(
              'NOT_PARTICIPANT',
              'The document is no longer in flight.',
            );
        } else if (approvalKey) {
          await container
            .resolve(approvalEngineToken)
            .startable(approvalKey, id);
        } else {
          throw new ApprovalFlowsError(
            'INVALID_ARGUMENT',
            'Supply approvalKey or documentId.',
          );
        }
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
        const record = await container.resolve(approvalLockRunnerToken)(
          `approvalFlows:uploads:${uploadedById}`,
          async () => {
            const files = container
              .resolve(databaseManagerToken)
              .connection()
              .repository(ATTACHMENT_COLLECTION);
            if (
              (await files.count({
                filter: { uploadedById, documentId: null },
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
          },
        );
        return c.json({ data: attachmentRef(record) }, 201);
      },
    );
    return new Hono().route('/', router);
  });

export default approvalFlowsUploadAttachment;
