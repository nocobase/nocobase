import { authenticationToken } from '@nocobase/app-plugin-authentication';
import {
  authorizationToken,
  type AuthorizationEnv,
} from '@nocobase/app-plugin-authorization';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  apiErrorResponse,
  apiErrorResponses,
  apiValidator,
  dataResponse,
  defineApiRoutes,
  describeRoute,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { describeAudit } from '@nocobase/audit';
import { Hono } from 'hono';
import {
  actorOf,
  DiskChangeSchema,
  setDefaultDisk,
  SetDefaultDiskInput,
  configureAccess,
  fileStorageErrorHandler,
  noStore,
  requireStorageConfigure,
  tags,
} from '@nocobase/app-plugin-file/server/route-kit';

/** `PUT /api/file/storage/default`. */
const route: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes<AppPluginApplication>((app) => {
    const { container } = app;
    if (
      !container.has(authenticationToken) ||
      !container.has(authorizationToken)
    )
      return new Hono();
    const router = new Hono<AuthorizationEnv>();
    router.onError(fileStorageErrorHandler(app.config)).put(
      '/file/storage/default',
      noStore,
      container.resolve(authenticationToken).required({ scopedKeys: true }),
      container.resolve(authorizationToken).middleware(),
      requireStorageConfigure,
      describeRoute({
        tags,
        summary: 'Choose the default disk',
        operationId: 'fileSetDefaultDisk',
        description: `Features that follow the default disk store their new files on it from now on; files already stored stay where they are. The disk must be private and is checked first. ${configureAccess}`,
        responses: {
          200: dataResponse(DiskChangeSchema),
          400: apiErrorResponse(
            400,
            'The disk is public or its visibility is unknown (`DISK_NOT_PRIVATE`), it did not pass its check (`DISK_CHECK_FAILED`, with the steps in `metadata.check`), or the deployment fixes the default disk (`CONFIG_PATH_NOT_WRITABLE`, `FILE_STORAGE_READ_ONLY`).',
          ),
          404: apiErrorResponse(
            404,
            'No disk of this name is configured (`DISK_NOT_FOUND`).',
          ),
          409: apiErrorResponse(
            409,
            'Someone else changed the configuration first (`CONFIG_REVISION_CONFLICT`).',
          ),
          ...apiErrorResponses,
        },
      }),
      // The configuration records the change itself, without values.
      describeAudit(false),
      apiValidator('json', SetDefaultDiskInput),
      async (context) => {
        const change = await setDefaultDisk(
          app,
          context.req.valid('json'),
          actorOf(context),
        );
        return context.json({ data: change });
      },
    );
    return new Hono().route('/', router);
  });

export default route;
