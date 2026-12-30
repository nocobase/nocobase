import { Readable } from 'node:stream';
import { Hono } from 'hono';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  ApiError,
  apiErrorResponse,
  apiErrorResponses,
  apiValidator,
  describeRoute,
  defineApiRoutes,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { databaseManagerToken } from '@nocobase/db';
import {
  ATTACHMENT_COLLECTION,
  type AttachmentRow,
  DOMAIN,
  tags,
  viewerOf,
  AttachmentParams,
  approvalRouter,
  approvalRouteMiddleware,
  noStore,
  openAttachmentStream,
} from '@nocobase/app-plugin-approvals/server/route-kit';
import { approvalViewsToken } from '@nocobase/app-plugin-approvals/server/tokens';

const approvalFlowsDownloadAttachment: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes((app) => {
    const { container } = app;
    const { auth, authz, operation } = approvalRouteMiddleware(app);
    const views = () => container.resolve(approvalViewsToken);
    const router = approvalRouter();
    router.get(
      '/approvalFlows/documents/:id{[0-9]+}/files/:fileId',
      auth,
      authz,
      noStore,
      describeRoute({
        tags,
        ...operation('approvalFlowsDownloadAttachment'),
        summary: 'Download an approval attachment',
        description:
          'Participants may download in person. Scoped keys need `approvalFlows.documents/view`. The file must belong to a visible field of the document or its history.',
        responses: {
          200: {
            description: 'The original file as a download.',
            content: {
              'application/octet-stream': {
                schema: { type: 'string', format: 'binary' },
              },
            },
          },
          ...apiErrorResponses,
          404: apiErrorResponse(
            404,
            'The file does not belong to this document, or the document does not exist.',
          ),
        },
      }),
      apiValidator('param', AttachmentParams),
      async (c) => {
        const { id, fileId } = c.req.valid('param');
        const context = await views().attachmentAccess(id, await viewerOf(c));
        const file =
          context &&
          (await context.ids()).has(fileId) &&
          (await container
            .resolve(databaseManagerToken)
            .connection()
            .repository<AttachmentRow>(ATTACHMENT_COLLECTION)
            .findOne({ filter: { id: fileId, documentId: id } }));
        if (!file)
          throw new ApiError({
            status: 'NOT_FOUND',
            reason: 'ATTACHMENT_NOT_FOUND',
            domain: DOMAIN,
            message: 'There is no such document attachment.',
          });
        const stream = await openAttachmentStream(app, file);
        return c.body(
          Readable.toWeb(stream) as ReadableStream<Uint8Array>,
          200,
          {
            'Content-Type': 'application/octet-stream',
            'Content-Length': String(file.size),
            'X-Content-Type-Options': 'nosniff',
            'Content-Security-Policy': "sandbox; default-src 'none'",
            'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent(file.filename).replace(/['()*]/g, (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`)}`,
          },
        );
      },
    );
    return new Hono().route('/', router);
  });

export default approvalFlowsDownloadAttachment;
