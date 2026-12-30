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

import { Hono } from 'hono';
import {
  checkDiskSettings,
  CheckDiskSettingsInput,
  CheckResultSchema,
  checkSettingsAudit,
  configureAccess,
  fileStorageErrorHandler,
  noStore,
  requestText,
  requireStorageConfigure,
  tags,
} from '@nocobase/app-plugin-file/server/route-kit';

/** `POST /api/file/disks/check`. */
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
      '/file/disks/check',
      noStore,
      container.resolve(authenticationToken).required({ scopedKeys: true }),
      container.resolve(authorizationToken).middleware(),
      requireStorageConfigure,
      describeRoute({
        tags,
        summary: 'Check disk settings before saving them',
        operationId: 'fileCheckDiskSettings',
        description: `Runs the check a save runs, without saving anything: either for a new disk, or with \`disk\` for changes to a configured one, whose saved secrets are used where none is given. A failed check answers 200 with \`ok: false\` and the failing step. ${configureAccess}`,
        responses: {
          200: dataResponse(CheckResultSchema, 'The steps of the check.'),
          400: apiErrorResponse(
            400,
            'A field is not valid (`DISK_SETTING_INVALID`, `DISK_FIELD_READONLY`), the disk cannot be changed or restored (`DISK_NOT_EDITABLE`, `DISK_NOT_RESTORABLE`), or its directory overlaps another disk (`DISK_LOCATION_OVERLAPS`).',
          ),
          404: apiErrorResponse(
            404,
            'No disk of this name is configured (`DISK_NOT_FOUND`).',
          ),
          409: apiErrorResponse(409, 'The name is taken (`DISK_NAME_TAKEN`).'),
          ...apiErrorResponses,
        },
      }),
      checkSettingsAudit,
      apiValidator('json', CheckDiskSettingsInput),
      async (context) => {
        return context.json({
          data: await checkDiskSettings(
            app,
            context.req.valid('json'),
            requestText(context),
          ),
        });
      },
    );
    return new Hono().route('/', router);
  });

export default route;
