import { authenticationToken } from '@nocobase/app-plugin-authentication';
import {
  authorizationToken,
  type AuthorizationEnv,
} from '@nocobase/app-plugin-authorization';
import {
  apiErrorHandler,
  apiErrorResponses,
  dataResponse,
  describeRoute,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';
import {
  FILE_STORAGE_CHECK,
  FileStorageSchema,
  FILE_STORAGE_CONFIGURE,
  countUsages,
  describeManagement,
  defaultDiskOf,
  tags,
  accessDescription,
  noStore,
  requestText,
  requireStorageAccess,
  storageRouteState,
} from '@nocobase/app-plugin-file/server/route-kit';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
/** `GET /api/file/storage`. */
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
      .get(
        '/file/storage',
        noStore,
        authentication.required({ scopedKeys: true }),
        authorization.middleware(),
        requireStorageAccess,
        describeRoute({
          tags,
          summary: 'Describe the file storage',
          operationId: 'fileGetStorage',
          description: `Lists the disks the application's \`drive\` configuration declares and the features that store files, with how many files each holds on each disk. \`configuration\` and each disk's \`management\` say what can be changed. The response is never cached. Disk locations are summaries: no credential, secret or absolute path on the server is included. ${accessDescription}`,
          responses: {
            200: dataResponse(FileStorageSchema),
            ...apiErrorResponses,
          },
        }),
        async (context) => {
          const authz = context.get('authz');
          const [canCheck, canConfigure, usages] = await Promise.all([
            authz.can(FILE_STORAGE_CHECK),
            authz.can(FILE_STORAGE_CONFIGURE),
            countUsages(app),
          ]);
          const text = requestText(context);
          const listed = disks(text);
          const { configuration, management } = describeManagement(
            app,
            listed,
            usages,
            canConfigure,
            text,
          );
          return context.json({
            data: {
              defaultDisk: defaultDiskOf(app.config),
              configuration,
              canCheck,
              disks: listed.map((disk) => ({
                ...disk,
                lastCheck: checks.get(disk.name) ?? null,
                management: management.get(disk.name)!,
              })),
              usages,
            },
          });
        },
      );
    return new Hono().route('/', router);
  });

export default route;
