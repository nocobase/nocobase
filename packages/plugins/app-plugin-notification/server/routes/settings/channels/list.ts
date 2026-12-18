import type { NotificationProviderApplicationConfig } from '@nocobase/app-plugin-notification/server';
import {
  apiErrorResponses,
  describeRoute,
  listResponse,
} from '@nocobase/app-server/router';
import { Hono, type Context } from 'hono';
import { z } from 'zod';
import { notificationI18nText } from '@nocobase/app-plugin-notification/server';
import { authenticationToken } from '@nocobase/app-plugin-authentication';
import { authorizationToken } from '@nocobase/app-plugin-authorization';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  notificationErrorHandler,
  notificationRuntimeToken,
  channelSchema,
  channelTypeSchema,
  deliverySettingsSchema,
  type SettingsEnv,
  tags,
  readAccess,
  access,
  resolveRequestText,
  addableChannelTypes,
  canConfigure,
  channelConfigViews,
  configuredChannels,
  fieldView,
  notificationText,
  settingsConfiguration,
  settingsConfigurationSchema,
  unattachedEntries,
} from '@nocobase/app-plugin-notification/server/route-kit/settings';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
const notificationI18n = (key: string) =>
  notificationI18nText(
    key,
    {
      'channelIssues.restartToStart':
        'Saved. The channel starts once the application restarts.',
      'channelIssues.restartToApply':
        'Saved changes take effect once the application restarts.',
      'channelIssues.restartToRemove':
        'Deleted. The channel goes away once the application restarts.',
    }[key] ?? key,
  );

/** `GET /api/notifications/channels`. */
const route: AppApiRouteContribution<
  AppPluginApplication<NotificationProviderApplicationConfig>
> = defineApiRoutes<
  AppPluginApplication<NotificationProviderApplicationConfig>
>(({ container, config }) => {
  const router = new Hono<SettingsEnv>();

  const runtime = () => container.resolve(notificationRuntimeToken);
  router.onError(notificationErrorHandler).get(
    '/notifications/channels',
    container.resolve(authenticationToken).required({ scopedKeys: true }),
    container.resolve(authorizationToken).middleware(),
    access('read'),
    describeRoute({
      tags,
      summary: 'List notification channels',
      operationId: 'notificationsListChannels',
      description: `Every channel in \`notification.channels\` with its type, a summary of its configuration that tells only whether each secret is set, the problems found in its configuration, and its deliveries in the last 24 hours. A channel saved here but not yet in use until the application restarts is listed too, with that as its problem. \`config\` tells how each channel can be changed here and what its fields hold, secrets only as set or not. Type names, field labels, summary labels and problems are in the request's language. \`meta\` carries the retry and jobs settings deliveries use, the channel types with the fields to fill in for each, and \`configuration\`, the revision a change is saved over. A bounded configuration list, not paginated. ${readAccess}`,
      responses: {
        200: listResponse(
          channelSchema,
          z.object({
            total: z.number().int().min(0),
            delivery: deliverySettingsSchema,
            configuration: settingsConfigurationSchema.optional().meta({
              description:
                'Whether channels can be changed here; absent when the application cannot change its configuration.',
            }),
            channelTypes: z.array(channelTypeSchema).meta({
              description:
                'The channel types the installed plugins provide, which `notification.channels` may use.',
            }),
          }),
        ),
        ...apiErrorResponses,
      },
    }),
    async (context) => {
      const text = (value: Parameters<typeof resolveRequestText>[1]) =>
        resolveRequestText(context as Context, value);
      const types = runtime().channelTypes?.() ?? [];
      const configurable = await canConfigure(context);
      const views = channelConfigViews(
        config,
        types,
        configurable,
        text,
        (name) =>
          notificationText(context as Context, 'settings.usedByChannel', {
            name,
          }),
      );
      const active = await runtime().channels();
      const typeOf = (type: string | undefined) =>
        types.find((item) => item.type === type);
      // Saved here, but the application starts it only once it restarts.
      const pending = configuredChannels(config)
        .filter((entry) => !active.some((item) => item.name === entry.name))
        .map((entry) => ({
          name: entry.name,
          type: entry.type ?? 'unknown',
          channelType: typeOf(entry.type)?.channelType ?? 'unknown',
          ...(typeOf(entry.type)?.typeLabel === undefined
            ? {}
            : { typeLabel: typeOf(entry.type)!.typeLabel }),
          enabled: entry.enabled,
          summary: [],
          issues: [
            {
              message: notificationI18n('channelIssues.restartToStart'),
              blocksTest: true,
            },
          ],
          testable: false,
          reachesUsers: false,
          last24h: { accepted: 0, failed: 0, pending: 0, unknown: 0 },
        }));
      // Senders no channel uses, such as a mailer config.yml defines for password reset; saving one adds its channel.
      const entryRows = unattachedEntries(config, types, configurable).map(
        ({ name, type, view }) => ({
          name,
          type: type.type,
          channelType: typeOf(type.type)?.channelType ?? type.type,
          ...(typeOf(type.type)?.typeLabel === undefined
            ? {}
            : { typeLabel: typeOf(type.type)!.typeLabel }),
          enabled: view.values.enabled !== false,
          summary: [],
          issues: [],
          testable: false,
          reachesUsers: false,
          last24h: { accepted: 0, failed: 0, pending: 0, unknown: 0 },
          config: view,
        }),
      );
      const data = [...active, ...pending, ...entryRows].map((channel) => {
        const view = views.get(channel.name);
        const issues = [
          ...channel.issues,
          ...(view?.pendingRemoval
            ? [
                {
                  message: notificationI18n('channelIssues.restartToRemove'),
                  blocksTest: false,
                },
              ]
            : view?.pendingRestart && active.includes(channel)
              ? [
                  {
                    message: notificationI18n('channelIssues.restartToApply'),
                    blocksTest: false,
                  },
                ]
              : []),
        ];
        return {
          ...channel,
          ...(channel.typeLabel === undefined
            ? {}
            : { typeLabel: text(channel.typeLabel) }),
          summary: channel.summary.map((item) => ({
            ...item,
            label: text(item.label),
          })),
          issues: issues.map((issue) => ({
            ...issue,
            message: text(issue.message),
            ...('link' in issue && issue.link
              ? { link: { ...issue.link, text: text(issue.link.text) } }
              : {}),
          })),
          ...(view ? { config: view } : {}),
        };
      });
      const addable = addableChannelTypes(config, types);
      const channelTypes = types.map(
        ({ fields, settingsEntry: _entry, legacy: _legacy, ...item }) => ({
          ...item,
          ...(item.typeLabel === undefined
            ? {}
            : { typeLabel: text(item.typeLabel) }),
          ...(fields
            ? {
                fields: fields.map((field) =>
                  fieldView(context as Context, config, field),
                ),
              }
            : {}),
          addable: addable.has(item.type),
        }),
      );
      const configuration = settingsConfiguration(config, configurable);
      return context.json({
        data,
        meta: {
          total: data.length,
          delivery: runtime().deliverySettings(),
          channelTypes,
          ...(configuration ? { configuration } : {}),
        },
      });
    },
  );
  return new Hono().route('/', router);
});
export default route;
