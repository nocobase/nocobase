import type { NotificationProviderApplicationConfig } from '@nocobase/app-plugin-notification/server';
import {
  apiErrorResponse,
  apiErrorResponses,
  apiValidator,
  dataResponse,
  describeRoute,
} from '@nocobase/app-server/router';
import { Hono, type Context } from 'hono';
import { describeAudit } from '@nocobase/audit';
import { z } from 'zod';
import { authenticationToken } from '@nocobase/app-plugin-authentication';
import { authorizationToken } from '@nocobase/app-plugin-authorization';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  notificationApiError,
  notificationErrorHandler,
  notificationTemplateRegistryToken,
  type SettingsEnv,
  tags,
  manageAccess,
  kindParams,
  access,
  templateUpdateInput,
} from '@nocobase/app-plugin-notification/server/route-kit/settings';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
/** Where the handler leaves what it saved, for the audit record. */
const TEMPLATE_AUDIT_KEY = 'notificationTemplateAudit';

/** `PUT /api/notifications/kinds/:kindId/template`. */
const route: AppApiRouteContribution<
  AppPluginApplication<NotificationProviderApplicationConfig>
> = defineApiRoutes<
  AppPluginApplication<NotificationProviderApplicationConfig>
>(({ container }) => {
  const router = new Hono<SettingsEnv>();

  const kinds = () => container.resolve(notificationTemplateRegistryToken);
  const kindNotFound = (context: Context): never => {
    throw notificationApiError(context, {
      status: 'NOT_FOUND',
      reason: 'NOTIFICATION_KIND_NOT_FOUND',
      key: 'errors.kindNotFound',
    });
  };
  router.onError(notificationErrorHandler).put(
    '/notifications/kinds/:kindId/template',
    container.resolve(authenticationToken).required({ scopedKeys: true }),
    container.resolve(authorizationToken).middleware(),
    // Every save, refusal and conflict is audited with the signed-in user, the kind, the language and the revision it
    // replaced; the text itself is not recorded.
    describeAudit({
      operationName: {
        ns: '@nocobase/app-plugin-notification',
        key: 'audit.updateKindTemplate',
        defaultValue: 'Update the text of a notification kind',
      },
      action: 'update',
      resource: 'settings:notification',
      // The title and body stay out of the record even when an application turns `audit.captureBody` on.
      captureBody: false,
      target: (context) => ({
        collection: 'notificationKinds',
        key: { kind: context.req.param('kindId') },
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
      tags,
      summary:
        'Update application defaults for a notification kind and language',
      operationId: 'notificationsUpdateKindTemplate',
      description: `Saves the application's title and body for one language and optionally one declared channel type. The signed-in user is passed to the kind's owner as who saved them. ${manageAccess}`,
      responses: {
        200: dataResponse(z.literal(true)),
        409: apiErrorResponse(409, 'The default changed since it was read.'),
        ...apiErrorResponses,
      },
    }),
    apiValidator('param', kindParams),
    apiValidator('json', templateUpdateInput),
    async (context) => {
      const { locale, revision, overrides, channelType } =
        context.req.valid('json');
      const kind = context.req.valid('param').kindId;
      context.set(
        TEMPLATE_AUDIT_KEY as never,
        {
          kind,
          locale,
          revision,
          ...(channelType !== undefined && { channelType }),
        } as never,
      );
      const result = await kinds().saveTemplate(
        kind,
        locale,
        overrides,
        revision,
        { userId: context.get('auth')!.user.id },
        channelType,
      );
      if (result === 'unavailable') return kindNotFound(context as Context);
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
export default route;
