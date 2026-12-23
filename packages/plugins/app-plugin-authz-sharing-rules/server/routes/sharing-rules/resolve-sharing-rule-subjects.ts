import { credentialRouteSecurity } from '@nocobase/app-plugin-authentication/server';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { AppApiRouteContribution } from '@nocobase/app-server/router';
import {
  getRules,
  SHARING_RULES_SETTINGS,
} from '@nocobase/app-plugin-authz-sharing-rules/server/route-kit';
import {
  cliRoute,
  apiErrorResponse,
  apiErrorResponses,
  apiValidator,
  dataResponse,
  describeRoute,
  defineApiRoutes,
} from '@nocobase/app-server/router';
import { AUTHORIZATION_API_TAGS as tags } from '@nocobase/app-plugin-authorization/server/extension';
import {
  ResolveSubjectsBody,
  SubjectOptionSchema,
  SubjectTypeParams,
  authorizationToken,
  requireRuleAccess,
  settingsRouteError,
  subjectDirectory,
} from '@nocobase/app-plugin-authorization/server/route-kit';
import { z } from 'zod';
import { Hono } from 'hono';

const authorizationResolveSharingRuleSubjects: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    if (!container.has(authorizationToken)) return new Hono();
    const host = container.resolve(authorizationToken);
    const api = getRules(host);
    if (!api) return new Hono();

    return new Hono().onError(settingsRouteError()).post(
      '/authorization/sharingRules/subjects/:type/resolve',
      requireRuleAccess(container, SHARING_RULES_SETTINGS, 'view'),
      describeRoute({
        security: credentialRouteSecurity,
        ...cliRoute({ action: `${SHARING_RULES_SETTINGS}/view` }),
        tags,
        summary: `Resolve subjects by id for sharing rule settings`,
        operationId: 'authorizationResolveSharingRuleSubjects',
        description: `The titles of up to 100 subjects of \`type\`, for displaying stored assignments or rules. An id that names no subject is left out. Requires \`resource:authorization.sharingRules\` \`view\`.`,
        responses: {
          200: dataResponse(z.array(SubjectOptionSchema)),
          ...apiErrorResponses,
          404: apiErrorResponse(
            404,
            'No subject directory is registered for this subject type (`UNKNOWN_SUBJECT_TYPE`).',
          ),
        },
      }),
      apiValidator('param', SubjectTypeParams),
      apiValidator('json', ResolveSubjectsBody),
      async (context) => {
        const selection = subjectDirectory(
          host,
          context.req.valid('param').type,
        );
        return context.json({
          data: await selection.resolve(context.req.valid('json').ids, {
            authz: context.var.authz,
          }),
        });
      },
    );
  });

export default authorizationResolveSharingRuleSubjects;
