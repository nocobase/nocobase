import { credentialRouteSecurity } from '@nocobase/app-plugin-authentication/server';
import { actionAccess } from '@nocobase/authorization/core';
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
  cliRoute,
  apiErrorResponse,
  apiErrorResponses,
  apiValidator,
  describeRoute,
  emptyResponse,
  defineApiRoutes,
} from '@nocobase/app-server/router';
import {
  AUTHORIZATION_API_TAGS as tags,
  submitSettingsMutation,
  RuleParams,
} from '@nocobase/app-plugin-authorization/server/extension';
import { Hono } from 'hono';
import {
  authorizationToken,
  requireRuleAccess,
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
        requireRuleAccess(container, DEFAULT_ACCESS_SETTINGS, 'delete'),
        settingsSubmission(container),
        describeAudit({
          operationName: auditOperationName('deleteRule'),
          action: 'delete',
          resource: `resource:${DEFAULT_ACCESS_SETTINGS}`,
          target: (context) => ({
            collection: auditCollection,
            key: context.req.param('key'),
          }),
        }),
        describeRoute({
          security: credentialRouteSecurity,
          ...cliRoute({ action: `${DEFAULT_ACCESS_SETTINGS}/delete` }),
          tags,
          summary: 'Delete a default-access rule',
          operationId: 'authorizationDeleteDefaultAccessRule',
          description:
            'Requires `resource:authorization.defaultAccess` `delete`.',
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
              context.var.authz.require(
                actionAccess(DEFAULT_ACCESS_SETTINGS, 'view'),
              ),
          );
          return context.body(null, 204);
        },
      );
  });

export default authorizationDeleteDefaultAccessRule;
