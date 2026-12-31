import { userNames } from '../recipient-names.js';
import { notificationServiceToken } from '@nocobase/notification';
import { type NotificationProviderApplicationConfig } from '@nocobase/app-plugin-notification/server';
import {
  apiErrorResponse,
  apiErrorResponses,
  apiValidator,
  dataResponse,
  defineApiRoutes,
  describeRoute,
  listResponse,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { Hono, type Context } from 'hono';
import { authenticationToken } from '@nocobase/app-plugin-authentication';
import { authorizationToken } from '@nocobase/app-plugin-authorization';
import { type AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  NotificationTemplateInvalidError,
  access,
  kindChannelQuery,
  kindParams,
  kindSchema,
  manageAccess,
  notificationApiError,
  notificationErrorHandler,
  notificationRateLimit,
  notificationRuntimeToken,
  notificationTemplateDefaultText,
  previewInput,
  previewSchema,
  rateLimitedResponse,
  readAccess,
  tags,
  templateQuery,
  templateSchema,
  templateUpdateInput,
  type SettingsEnv,
} from '@nocobase/app-plugin-notification/server/route-kit/settings';
import { describeAudit } from '@nocobase/audit';
import { z } from 'zod';
import { templateParams } from '../routes/template-schemas.js';
import { successor } from './successor.js';
type Route = AppApiRouteContribution<
  AppPluginApplication<NotificationProviderApplicationConfig>
>;
const TEMPLATE_AUDIT_KEY = 'notificationTemplateAudit';
const kindNotFound = (context: Context): never => {
  throw notificationApiError(context, {
    status: 'NOT_FOUND',
    reason: 'NOTIFICATION_KIND_NOT_FOUND',
    key: 'errors.kindNotFound',
  });
};
export function createListTemplatesRoute(legacy = false): Route {
  return defineApiRoutes<
    AppPluginApplication<NotificationProviderApplicationConfig>
  >(({ container, publicBasePath }) => {
    const router = new Hono<SettingsEnv>();

    const runtime = () => container.resolve(notificationRuntimeToken);
    const templates = () =>
      container.resolve(notificationServiceToken).templates;
    router.onError(notificationErrorHandler).get(
      legacy ? '/notifications/kinds' : '/notifications/templates',
      successor(legacy, publicBasePath),
      container.resolve(authenticationToken).required({ scopedKeys: true }),
      container.resolve(authorizationToken).middleware(),
      access('read'),
      describeRoute({
        ...(legacy && { deprecated: true }),
        tags,
        summary: 'List notification kinds',
        operationId: legacy
          ? 'notificationsListKinds'
          : 'notificationsListTemplates',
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
        const matched = templates()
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
        const summaries = await templates().templateSummaries(
          matched.map((item) => item.id),
        );
        const data = matched.map((item) => ({
          ...item,
          ...(summaries.has(item.id) && {
            templateSummary: summaries.get(item.id),
          }),
          sentLast7Days: sent.get(item.id) ?? 0,
        }));
        return context.json({ data, meta: { total: data.length } });
      },
    );
    return new Hono().route('/', router);
  });
}
export function createGetTemplateRoute(legacy = false): Route {
  return defineApiRoutes<
    AppPluginApplication<NotificationProviderApplicationConfig>
  >(({ container, publicBasePath }) => {
    const router = new Hono<SettingsEnv>();

    const templates = () =>
      container.resolve(notificationServiceToken).templates;

    router.onError(notificationErrorHandler).get(
      legacy
        ? '/notifications/kinds/:kindId'
        : '/notifications/templates/:templateId',
      successor(legacy, publicBasePath),
      container.resolve(authenticationToken).required({ scopedKeys: true }),
      container.resolve(authorizationToken).middleware(),
      access('read'),
      describeRoute({
        ...(legacy && { deprecated: true }),
        tags,
        summary: 'Get a notification kind',
        operationId: legacy
          ? 'notificationsGetKind'
          : 'notificationsGetTemplate',
        description:
          'Optionally restricts policies and configured channels to a declared channel type. ' +
          readAccess,
        responses: {
          200: dataResponse(templateSchema),
          404: apiErrorResponse(
            404,
            'No kind has this id (`NOTIFICATION_KIND_NOT_FOUND`).',
          ),
          ...apiErrorResponses,
        },
      }),
      apiValidator('param', legacy ? kindParams : templateParams),
      apiValidator('query', kindChannelQuery),
      async (context) => {
        const id = context.req.param(legacy ? 'kindId' : 'templateId');
        const view = templates().get(
          id,
          context.req.valid('query').channelType,
        );
        if (!view) return kindNotFound(context as Context);
        const templateSummary = await templates().templateSummary(id);
        return context.json({
          data: {
            ...view,
            ...(templateSummary !== undefined && { templateSummary }),
          },
        });
      },
    );
    return new Hono().route('/', router);
  });
}
export function createPreviewTemplateRoute(legacy = false): Route {
  return defineApiRoutes<
    AppPluginApplication<NotificationProviderApplicationConfig>
  >(({ container, config, publicBasePath }) => {
    const router = new Hono<SettingsEnv>();

    const templates = () =>
      container.resolve(notificationServiceToken).templates;

    router.onError(notificationErrorHandler).post(
      legacy
        ? '/notifications/kinds/:kindId/preview'
        : '/notifications/templates/:templateId/preview',
      successor(legacy, publicBasePath),
      container.resolve(authenticationToken).required({ scopedKeys: true }),
      container.resolve(authorizationToken).middleware(),
      describeAudit({
        operationName: {
          ns: '@nocobase/app-plugin-notification',
          key: 'audit.previewTemplate',
          defaultValue: 'Preview a notification template',
        },
        action: 'read',
        resource: 'settings:notification',
        captureBody: false,
      }),
      access('read'),
      notificationRateLimit('kindPreview', config),
      describeRoute({
        ...(legacy && { deprecated: true }),
        tags,
        summary: 'Preview a notification kind',
        operationId: legacy
          ? 'notificationsPreviewKind'
          : 'notificationsPreviewTemplate',
        description: `Renders the kind with its registered sample data only, never a business record. An unsupported locale uses the kind's first locale. \`draft\` renders unsaved application defaults instead of the saved ones. Never sends a message or changes anything. ${readAccess}`,
        responses: {
          200: dataResponse(previewSchema),
          400: apiErrorResponse(
            400,
            'The draft does not render, such as one naming an unknown variable (`INVALID_TEMPLATE`).',
          ),
          404: apiErrorResponse(
            404,
            'No kind has this id (`NOTIFICATION_KIND_NOT_FOUND`).',
          ),
          429: rateLimitedResponse,
          ...apiErrorResponses,
        },
      }),
      apiValidator('param', legacy ? kindParams : templateParams),
      apiValidator('json', previewInput),
      async (context) => {
        const { locale, draft, channelType, previewChannelType } =
          context.req.valid('json');
        try {
          const data =
            (await templates().preview({
              template: context.req.param(legacy ? 'kindId' : 'templateId'),
              locale,
              ...(draft && { draft }),
              ...(channelType && { channelType }),
              ...(previewChannelType && { previewChannelType }),
            })) ?? kindNotFound(context as Context);
          const id = data.edition?.updatedById;
          const updatedByName =
            id && (await userNames(container, [id])).get(id);
          return context.json({
            data: updatedByName
              ? { ...data, edition: { ...data.edition, updatedByName } }
              : data,
          });
        } catch (error) {
          if (!(error instanceof NotificationTemplateInvalidError)) throw error;
          throw notificationApiError(context as Context, {
            status: 'INVALID_ARGUMENT',
            reason: 'INVALID_TEMPLATE',
            key: 'errors.invalidTemplate',
            cause: error,
          });
        }
      },
    );
    return new Hono().route('/', router);
  });
}
export function createUpdateTemplateRoute(
  legacy = false,
  reset = false,
): Route {
  return defineApiRoutes<
    AppPluginApplication<NotificationProviderApplicationConfig>
  >(({ container, publicBasePath }) => {
    const router = new Hono<SettingsEnv>();

    const templates = () =>
      container.resolve(notificationServiceToken).templates;

    router.onError(notificationErrorHandler).on(
      reset ? 'DELETE' : 'PUT',
      legacy
        ? '/notifications/kinds/:kindId/template'
        : '/notifications/templates/:templateId',
      successor(legacy, publicBasePath),
      container.resolve(authenticationToken).required({ scopedKeys: true }),
      container.resolve(authorizationToken).middleware(),
      // Every save, refusal and conflict is audited with the signed-in user, the kind, the language and the revision it
      // replaced; the text itself is not recorded.
      describeAudit({
        operationName: {
          ns: '@nocobase/app-plugin-notification',
          key: reset ? 'audit.resetTemplate' : 'audit.updateKindTemplate',
          defaultValue: reset
            ? 'Reset a notification template'
            : 'Update the text of a notification kind',
        },
        action: 'update',
        resource: 'settings:notification',
        // The title and body stay out of the record even when an application turns `audit.captureBody` on.
        captureBody: false,
        target: (context) => ({
          collection: 'notificationKinds',
          key: { kind: context.req.param(legacy ? 'kindId' : 'templateId') },
        }),
        resolveTargets: (_result, context) => {
          const saved = context.get(TEMPLATE_AUDIT_KEY as never) as
            | {
                kind: string;
                locale: string;
                revision: number;
                channelType?: string;
              }
            | undefined;
          return saved
            ? { targets: [{ collection: 'notificationKinds', key: saved }] }
            : undefined;
        },
      }),
      access('manage'),
      describeRoute({
        ...(legacy && { deprecated: true }),
        tags,
        summary: reset
          ? 'Reset notification template text'
          : 'Update application defaults for a notification kind and language',
        operationId: reset
          ? 'notificationsResetTemplate'
          : legacy
            ? 'notificationsUpdateKindTemplate'
            : 'notificationsUpdateTemplate',
        description: reset
          ? manageAccess
          : `Saves the application's title and body for one language and optionally one declared channel type. The signed-in user is passed to the kind's owner as who saved them. ${manageAccess}`,
        responses: {
          200: dataResponse(z.literal(true)),
          409: apiErrorResponse(409, 'The default changed since it was read.'),
          ...apiErrorResponses,
        },
      }),
      apiValidator('param', legacy ? kindParams : templateParams),
      apiValidator(
        'json',
        reset
          ? templateUpdateInput
              .omit({ overrides: true })
              .transform((value) => ({ ...value, overrides: {} }))
          : templateUpdateInput,
      ),
      async (context) => {
        const { locale, revision, channelType, overrides } =
          context.req.valid('json');
        const kind = context.req.param(legacy ? 'kindId' : 'templateId');
        context.set(
          TEMPLATE_AUDIT_KEY as never,
          {
            kind,
            locale,
            revision,
            ...(channelType !== undefined && { channelType }),
          } as never,
        );
        const registry = templates();
        if (!registry.editable(kind)) return kindNotFound(context as Context);
        const result = await registry
          .save({
            template: kind,
            locale,
            expectedRevision: revision,
            title: 'title' in overrides ? (overrides.title ?? null) : null,
            body: 'body' in overrides ? (overrides.body ?? null) : null,
            updatedBy: context.get('auth')!.user.id,
            ...(channelType && { channelType }),
          })
          .then(
            (response) => response.status,
            (error: unknown) => {
              if (error instanceof NotificationTemplateInvalidError)
                return 'invalid';
              throw error;
            },
          );
        if (result !== 'saved')
          throw notificationApiError(
            context as Context,
            result === 'conflict'
              ? {
                  status: 'ABORTED',
                  reason: 'TEMPLATE_CHANGED',
                  key: 'errors.templateChanged',
                }
              : {
                  status: 'INVALID_ARGUMENT',
                  reason: 'INVALID_TEMPLATE',
                  key: 'errors.invalidTemplate',
                },
          );
        return context.json({ data: true });
      },
    );
    return new Hono().route('/', router);
  });
}
