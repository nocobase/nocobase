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
  DiskParams,
  updateDisk,
  UpdateDiskInput,
  configureAccess,
  fileStorageErrorHandler,
  noStore,
  requestText,
  requireStorageConfigure,
  tags,
} from '@nocobase/app-plugin-file/server/route-kit';

/** `PATCH /api/file/disks/:disk`. */
const route: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes<AppPluginApplication>((app) => {
    const { container } = app;
    if (
      !container.has(authenticationToken) ||
      !container.has(authorizationToken)
    )
      return new Hono();
    const router = new Hono<AuthorizationEnv>();
    router.onError(fileStorageErrorHandler(app.config)).patch(
      '/file/disks/:disk',
      noStore,
      container.resolve(authenticationToken).required({ scopedKeys: true }),
      container.resolve(authorizationToken).middleware(),
      requireStorageConfigure,
      describeRoute({
        tags,
        summary: 'Change or restore a disk',
        operationId: 'fileUpdateDisk',
        description: `Changes the given fields and leaves the others, or with \`restore\` drops every runtime change so the settings of the deployment apply again. A field set to null returns to its default. The disk is first checked with the resulting settings, and when it holds files, some of them are read; a change that fails either is not saved and the current settings stay in use. The driver, the directory of a local disk and the fields the driver marks \`immutable\` cannot change, since files already stored would be left behind; of a built-in disk only \`maxFileSizeMb\` can. The default disk stays private. Changing \`visibility\` does not change the access of files already stored. ${configureAccess}`,
        responses: {
          200: dataResponse(DiskChangeSchema),
          400: apiErrorResponse(
            400,
            'The disk cannot be changed (`DISK_NOT_EDITABLE`) or restored (`DISK_NOT_RESTORABLE`), a field is not valid (`DISK_SETTING_INVALID`), cannot change (`DISK_FIELD_IMMUTABLE`) or is fixed by the deployment or on a built-in disk (`DISK_FIELD_READONLY`), a public disk would be the default one (`DISK_NOT_PRIVATE`), the disk did not pass its check (`DISK_CHECK_FAILED`, with the steps in `metadata.check`), or the application cannot save disks (`FILE_STORAGE_READ_ONLY`, `CONFIG_STORE_DISABLED`) or secrets (`CONFIG_SECRET_REQUIRES_SEALED_STORE`).',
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
      apiValidator('param', DiskParams),
      apiValidator('json', UpdateDiskInput),
      async (context) => {
        const change = await updateDisk(
          app,
          context.req.valid('param').disk,
          context.req.valid('json'),
          actorOf(context),
          requestText(context),
        );
        return context.json({ data: change });
      },
    );
    return new Hono().route('/', router);
  });

export default route;
