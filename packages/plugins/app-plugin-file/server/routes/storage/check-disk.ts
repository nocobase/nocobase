import { authenticationToken } from '@nocobase/app-plugin-authentication';
import {
  authorizationToken,
  type AuthorizationEnv,
} from '@nocobase/app-plugin-authorization';
import {
  ApiError,
  apiErrorHandler,
  apiErrorResponse,
  apiErrorResponses,
  apiValidator,
  dataResponse,
  describeRoute,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';
import {
  FILE_STORAGE_CHECK,
  runCheck,
  CheckResultSchema,
  DiskParams,
  DOMAIN,
  tags,
  accessDescription,
  requireStorageAccess,
  storageRouteState,
  selectStorageDisk,
} from '@nocobase/app-plugin-file/server/route-kit';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
/** `POST /api/file/disks/:disk/check`. */
const route: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes<AppPluginApplication>((app) => {
    const { container } = app;
    const { checks, disks } = storageRouteState(app);
    const router = new Hono<AuthorizationEnv>();
    if (
      !container.has(authenticationToken) ||
      !container.has(authorizationToken)
    )
      return new Hono();

    const authentication = container.resolve(authenticationToken);
    const authorization = container.resolve(authorizationToken);
    router
      .onError((error, context) => apiErrorHandler(error, context))
      .post(
        '/file/disks/:disk/check',
        authentication.required(),
        authorization.middleware(),
        requireStorageAccess,
        async (context, next) => {
          const allowed = await context.get('authz').can(FILE_STORAGE_CHECK);
          if (!allowed)
            throw new ApiError({
              status: 'PERMISSION_DENIED',
              reason: 'FILE_STORAGE_CHECK_REQUIRED',
              domain: DOMAIN,
              message: 'Permission to check file storage is required.',
            });
          await next();
        },
        describeRoute({
          tags,
          summary: 'Check a disk',
          operationId: 'fileCheckDisk',
          description: `Writes a temporary file under the disk's \`nocobase-check/\` directory, reads it back and compares it, asks for its URL, and deletes it, reporting each step. No other file is touched, and only this application instance is checked. A disk whose configuration is incomplete is not contacted: its first step fails with \`CONFIG_INCOMPLETE\`. A failure names a fixed reason and the error's own name, never its message. ${accessDescription} The check also requires the \`settings:file-storage/check\` grant, else 403 \`FILE_STORAGE_CHECK_REQUIRED\`.`,
          responses: {
            200: dataResponse(CheckResultSchema, 'The steps of the check.'),
            ...apiErrorResponses,
            404: apiErrorResponse(
              404,
              'No disk of this name is configured (`DISK_NOT_FOUND`).',
            ),
          },
        }),
        apiValidator('param', DiskParams),
        async (context) => {
          const { disk: name } = context.req.valid('param');
          const disk = disks().find((item) => item.name === name);
          if (!disk)
            throw new ApiError({
              status: 'NOT_FOUND',
              reason: 'DISK_NOT_FOUND',
              domain: DOMAIN,
              message: `Disk "${name}" is not configured.`,
            });
          const result = await runCheck({
            disk,
            // Resolved only for a complete disk, so an incomplete one answers CONFIG_INCOMPLETE even when Drive cannot be
            // created.
            drive: {
              use: (name) => selectStorageDisk(app, name),
            },
            log: (message) => console.error(message),
          });
          checks.set(disk.name, result);
          return context.json({ data: result });
        },
      );
    return new Hono().route('/', router);
  });

export default route;
