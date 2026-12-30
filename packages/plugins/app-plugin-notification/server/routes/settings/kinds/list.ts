import type { NotificationProviderApplicationConfig } from '@nocobase/app-plugin-notification/server';
import {
  apiErrorResponses,
  apiValidator,
  describeRoute,
  listResponse,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';
import { authenticationToken } from '@nocobase/app-plugin-authentication';
import { authorizationToken } from '@nocobase/app-plugin-authorization';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  notificationErrorHandler,
  notificationRuntimeToken,
  notificationTemplateDefaultText,
  notificationTemplateRegistryToken,
  templateQuery,
  type SettingsEnv,
  tags,
  readAccess,
  kindSchema,
  access,
} from '@nocobase/app-plugin-notification/server/route-kit/settings';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
/** `GET /api/notifications/kinds`. */
const route: AppApiRouteContribution<
  AppPluginApplication<NotificationProviderApplicationConfig>
> = defineApiRoutes<
  AppPluginApplication<NotificationProviderApplicationConfig>
>(({ container }) => {
  const router = new Hono<SettingsEnv>();

  const runtime = () => container.resolve(notificationRuntimeToken);
  const kinds = () => container.resolve(notificationTemplateRegistryToken);
  router.onError(notificationErrorHandler).get(
    '/notifications/kinds',
    container.resolve(authenticationToken).required({ scopedKeys: true }),
    container.resolve(authorizationToken).middleware(),
    access('read'),
    describeRoute({
      tags,
      summary: 'List notification kinds',
      operationId: 'notificationsListKinds',
      description: `The notification kinds plugins registered, with their channel policies and sends in the last seven days. Notifications sent by \`send()\` directly, such as by a workflow, are not listed. A bounded configuration directory, not paginated. ${readAccess}`,
      responses: { 200: listResponse(kindSchema), ...apiErrorResponses },
    }),
    apiValidator('query', templateQuery),
    async (context) => {
      const query = context.req.valid('query');
      const since = new Date(
        Date.now() - 7 * 24 * 60 * 60 * 1000,
      ).toISOString();
      const sent =
        (await runtime().store.countSendsByKind?.(since)) ??
        new Map<string, number>();
      const matched = kinds()
        .list()
        .filter(
          (item) =>
            (!query.category ||
              item.categoryKey === query.category ||
              notificationTemplateDefaultText(item.category) ===
                query.category) &&
            (!query.channel ||
              item.channels.some(
                (channel) =>
                  channel.name === query.channel ||
                  channel.type === query.channel,
              ) ||
              Boolean(
                item.policies?.some(({ type }) => type === query.channel),
              )) &&
            (!query.search ||
              [
                item.id,
                item.contributor,
                ...[
                  item.name,
                  item.category,
                  item.trigger,
                  item.recipients,
                  item.contributorLabel ?? '',
                ].map(notificationTemplateDefaultText),
              ]
                .join(' ')
                .toLowerCase()
                .includes(query.search.toLowerCase())),
        );
      const summaries = await Promise.all(
        matched.map((item) => kinds().templateSummary(item.id)),
      );
      const data = matched.map((item, index) => ({
        ...item,
        ...(summaries[index] !== undefined && {
          templateSummary: summaries[index],
        }),
        sentLast7Days: sent.get(item.id) ?? 0,
      }));
      return context.json({ data, meta: { total: data.length } });
    },
  );
  return new Hono().route('/', router);
});
export default route;
