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
  serverFileRepositoryManagerToken,
  defaultDiskOf,
  tags,
  accessDescription,
  noStore,
  requireStorageAccess,
  storageRouteState,
  warnFile,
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
          description: `Lists the disks the application's \`drive\` configuration declares and the features that store files, with how many files each holds on each disk. The response is never cached. Disk locations are summaries: no credential, secret or absolute path on the server is included. ${accessDescription}`,
          responses: {
            200: dataResponse(FileStorageSchema),
            ...apiErrorResponses,
          },
        }),
        async (context) => {
          const manager = container.has(serverFileRepositoryManagerToken)
            ? container.resolve(serverFileRepositoryManagerToken)
            : undefined;
          const usages = manager?.describeUsages() ?? [];
          // One grouped aggregate per feature, in parallel; a feature whose count fails shows no figures and leaves the
          // rest.
          const stats = await Promise.allSettled(
            usages.map((usage) =>
              manager!.usageStats({
                collection: usage.collection,
                connection: usage.connection ?? undefined,
                disk: usage.disk,
              }),
            ),
          );
          stats.forEach((result, index) => {
            if (result.status === 'rejected')
              warnFile(
                app,
                `File storage could not count the files of "${usages[index].id}".`,
                { err: result.reason as unknown, usage: usages[index].id },
              );
          });
          return context.json({
            data: {
              defaultDisk: defaultDiskOf(app.config),
              canCheck: await context.get('authz').can(FILE_STORAGE_CHECK),
              disks: disks().map((disk) => ({
                ...disk,
                lastCheck: checks.get(disk.name) ?? null,
              })),
              usages: usages.map((usage, index) => {
                const result = stats[index];
                return {
                  ...usage,
                  stats: result.status === 'fulfilled' ? result.value : null,
                };
              }),
            },
          });
        },
      );
    return new Hono().route('/', router);
  });

export default route;
