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
  emptyResponse,
  defineApiRoutes,
  describeRoute,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { describeAudit } from '@nocobase/audit';
import { Hono } from 'hono';
import {
  actorOf,
  deleteDisk,
  DeleteDiskQuery,
  DiskParams,
  configureAccess,
  fileStorageErrorHandler,
  noStore,
  requireStorageConfigure,
  tags,
} from '@nocobase/app-plugin-file/server/route-kit';

/** `DELETE /api/file/disks/:disk`. */
const route: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes<AppPluginApplication>((app) => {
    const { container } = app;
    if (
      !container.has(authenticationToken) ||
      !container.has(authorizationToken)
    )
      return new Hono();
    const router = new Hono<AuthorizationEnv>();
    router.onError(fileStorageErrorHandler(app.config)).delete(
      '/file/disks/:disk',
      noStore,
      container.resolve(authenticationToken).required({ scopedKeys: true }),
      container.resolve(authorizationToken).middleware(),
      requireStorageConfigure,
      describeRoute({
        tags,
        summary: 'Delete a disk',
        operationId: 'fileDeleteDisk',
        description: `Removes a disk added at runtime. No file is deleted from the storage. A disk in use is refused: the built-in, code and deployment disks, the default disk, one a setting names, and one that holds files or takes new files of a feature. ${configureAccess}`,
        responses: {
          204: emptyResponse(),
          400: apiErrorResponse(
            400,
            'The disk cannot be deleted (`DISK_NOT_DELETABLE`, with the reason in `metadata.refusal` and the settings naming it in `metadata.references`), or the application cannot save disks (`FILE_STORAGE_READ_ONLY`).',
          ),
          404: apiErrorResponse(
            404,
            'No disk of this name is configured (`DISK_NOT_FOUND`).',
          ),
          409: apiErrorResponse(
            409,
            'Someone else changed the configuration first (`CONFIG_REVISION_CONFLICT`), or another change to the disk is in progress (`FILE_STORAGE_BUSY`).',
          ),
          ...apiErrorResponses,
        },
      }),
      // The configuration records the change itself, without values.
      describeAudit(false),
      apiValidator('param', DiskParams),
      apiValidator('query', DeleteDiskQuery),
      async (context) => {
        await deleteDisk(
          app,
          context.req.valid('param').disk,
          context.req.valid('query').revision,
          actorOf(context),
        );
        return context.body(null, 204);
      },
    );
    return new Hono().route('/', router);
  });

export default route;
