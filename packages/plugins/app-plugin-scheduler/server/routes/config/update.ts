import { authenticationToken } from '@nocobase/app-plugin-authentication';
import {
  authorizationToken,
  type AuthorizationEnv,
} from '@nocobase/app-plugin-authorization';
import { describeAudit } from '@nocobase/audit';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  apiErrorHandler,
  apiErrorResponses,
  apiErrorResponse,
  apiValidator,
  dataResponse,
  defineApiRoutes,
  describeRoute,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';
import {
  ConfigChangeSchema,
  ConfigUpdateInput,
  auditOperationName,
  manageDescription,
  noStore,
  requireSettings,
  schedulerAdministrationToken,
  schedulerError,
  tags,
  userIdOf,
} from '@nocobase/app-plugin-scheduler/server/route-kit';

/** `PATCH /api/scheduler/config`. */
const route: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes<AppPluginApplication>(({ container, config }) => {
    const router = new Hono<AuthorizationEnv>();
    const authentication = container.resolve(authenticationToken);
    const authorization = container.resolve(authorizationToken);
    const scheduler = container.resolve(schedulerAdministrationToken);
    router
      .onError(async (error, context) =>
        apiErrorHandler(
          (await config.toApiError?.(error)) ?? schedulerError(error),
          context,
        ),
      )
      .patch(
        '/scheduler/config',
        noStore,
        authentication.required({ scopedKeys: true }),
        authorization.middleware(),
        requireSettings('manage'),
        describeAudit({
          operationName: auditOperationName('updateConfig'),
          resource: 'scheduler',
          target: () => ({ collection: 'configEntries', key: 'scheduler' }),
        }),
        describeRoute({
          tags,
          summary: 'Change the Scheduler settings',
          operationId: 'schedulerUpdateConfig',
          description: `Saves \`retentionDays\` (1–3650) and \`maxOccurrencesPerSchedule\` (100–50000) to the application's configuration store, over \`config.yml\`, at the \`revision\` they were read at; settings left out stay as they are. \`restore\` removes the values saved here, for every setting (\`true\`) or the ones named. They apply to the next cleanup without a restart. \`takesEffect\` is \`shadowed\` while an environment variable keeps a value in use. ${manageDescription}`,
          responses: {
            200: dataResponse(
              ConfigChangeSchema,
              'The settings after the change.',
            ),
            ...apiErrorResponses,
            400: apiErrorResponse(
              400,
              'A value is out of range (`CONFIG_INVALID`), the deployment locks a setting (`CONFIG_PATH_NOT_WRITABLE`), the application saves no settings at runtime (`CONFIG_STORE_DISABLED`, `SCHEDULER_CONFIG_READ_ONLY`), or a setting is both changed and restored (`INVALID_SETTINGS`).',
            ),
            409: apiErrorResponse(
              409,
              'Someone else changed the configuration first (`CONFIG_REVISION_CONFLICT`); read it again and resubmit.',
            ),
          },
        }),
        apiValidator('json', ConfigUpdateInput),
        async (context) => {
          return context.json({
            data: await scheduler.updateSettings(
              context.req.valid('json'),
              userIdOf(context) ?? 'unknown',
            ),
          });
        },
      );
    return new Hono().route('/', router);
  });

export default route;
