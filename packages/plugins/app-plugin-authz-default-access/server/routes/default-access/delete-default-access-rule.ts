import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { AppApiRouteContribution } from '@nocobase/app-server/router';
import {
  auditOperationName,
  requireExisting,
  getRules,
  translateDefaultAccessError,
  DEFAULT_ACCESS_SETTINGS,
  auditCollection,
} from '@nocobase/app-plugin-authz-default-access/server/route-kit';
import { describeAudit } from '@nocobase/audit';
import { z } from 'zod';
import {
  apiErrorResponse,
  apiErrorResponses,
  apiValidator,
  describeRoute,
  emptyResponse,
  defineApiRoutes,
} from '@nocobase/app-server/router';
import {
  AUTHORIZATION_API_TAGS as tags,
  requireSettings,
  submitSettingsMutation,
  RuleParams,
} from '@nocobase/app-plugin-authorization/server/extension';
import { Hono } from 'hono';
import {
  authorizationToken,
  requireAuthorization,
  settingsGuard,
  settingsRouteError,
  settingsSubmission,
} from '@nocobase/app-plugin-authorization/server/route-kit';

const authorizationDeleteDefaultAccessRule: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    if (!container.has(authorizationToken)) return new Hono();
    const host = container.resolve(authorizationToken);
    const api = getRules(host);
    if (!api) return new Hono();

    return new Hono()
      .onError(settingsRouteError(translateDefaultAccessError))
      .delete(
        '/authorization/defaultAccess/:key',
        requireAuthorization(container),
        settingsSubmission(container),
        describeAudit({
          operationName: auditOperationName('deleteRule'),
          action: 'delete',
          resource: `settings:${DEFAULT_ACCESS_SETTINGS}`,
          target: (context) => ({
            collection: auditCollection,
            key: context.req.param('key'),
          }),
        }),
        settingsGuard(DEFAULT_ACCESS_SETTINGS, 'delete'),
        describeRoute({
          tags,
          summary: 'Delete a default-access rule',
          operationId: 'authorizationDeleteDefaultAccessRule',
          description:
            'Requires `settings:authorization.default-access` `delete`.',
          responses: {
            204: emptyResponse('The rule was deleted.'),
            ...apiErrorResponses,
            404: apiErrorResponse(
              404,
              'The rule does not exist (`RULE_NOT_FOUND`).',
            ),
          },
        }),
        apiValidator('param', RuleParams),
        apiValidator(
          'header',
          z.object({ 'idempotency-key': z.string().optional() }),
        ),
        async (context) => {
          const { key } = context.req.valid('param');
          await submitSettingsMutation(
            { key },
            async (transaction) => {
              const bound = transaction
                ? api.withTransaction(transaction)
                : api;
              await requireExisting(bound, key);
              await bound.delete(key);
              return null;
            },
            () =>
              requireSettings(
                context.var.authz,
                DEFAULT_ACCESS_SETTINGS,
                'read',
              ),
          );
          return context.body(null, 204);
        },
      );
  });

export default authorizationDeleteDefaultAccessRule;
