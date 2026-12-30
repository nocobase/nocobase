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
  createDisk,
  CreateDiskInput,
  DiskChangeSchema,
  configureAccess,
  fileStorageErrorHandler,
  noStore,
  requestText,
  requireStorageConfigure,
  tags,
} from '@nocobase/app-plugin-file/server/route-kit';

/** `POST /api/file/disks`. */
const route: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes<AppPluginApplication>((app) => {
    const { container } = app;
    if (
      !container.has(authenticationToken) ||
      !container.has(authorizationToken)
    )
      return new Hono();
    const router = new Hono<AuthorizationEnv>();
    router.onError(fileStorageErrorHandler(app.config)).post(
      '/file/disks',
      noStore,
      container.resolve(authenticationToken).required({ scopedKeys: true }),
      container.resolve(authorizationToken).middleware(),
      requireStorageConfigure,
      describeRoute({
        tags,
        summary: 'Add a disk',
        operationId: 'fileCreateDisk',
        description: `Checks the disk by writing, reading, linking and deleting a temporary file, then saves it under \`drive.disks.<name>\` in the configuration store. Files can be stored on it at once. A disk that fails its check is not saved. The fields its driver marks \`immutable\` cannot change later, and a local disk always uses \`storage/uploads/<name>\`. ${configureAccess}`,
        responses: {
          201: dataResponse(DiskChangeSchema),
          400: apiErrorResponse(
            400,
            'A field is not valid (`DISK_SETTING_INVALID`), the driver is not registered (`DISK_DRIVER_UNKNOWN`), the disk did not pass its check (`DISK_CHECK_FAILED`, with the steps in `metadata.check`), its directory overlaps another disk (`DISK_LOCATION_OVERLAPS`), or the application cannot save disks (`FILE_STORAGE_READ_ONLY`, `CONFIG_STORE_DISABLED`) or secrets (`CONFIG_SECRET_REQUIRES_SEALED_STORE`).',
          ),
          409: apiErrorResponse(
            409,
            'The name is taken (`DISK_NAME_TAKEN`), or someone else changed the configuration first (`CONFIG_REVISION_CONFLICT`).',
          ),
          ...apiErrorResponses,
        },
      }),
      // The configuration records the change itself, without values.
      describeAudit(false),
      apiValidator('json', CreateDiskInput),
      async (context) => {
        const change = await createDisk(
          app,
          context.req.valid('json'),
          actorOf(context),
          requestText(context),
        );
        return context.json({ data: change }, 201);
      },
    );
    return new Hono().route('/', router);
  });

export default route;
