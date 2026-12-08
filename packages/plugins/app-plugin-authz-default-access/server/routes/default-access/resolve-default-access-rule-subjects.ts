import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { AppApiRouteContribution } from '@nocobase/app-server/router';
import {
  getRules,
  translateDefaultAccessError,
  DEFAULT_ACCESS_SETTINGS,
} from '@nocobase/app-plugin-authz-default-access/server/route-kit';
import { z } from 'zod';
import {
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
  requireAuthorization,
  settingsGuard,
  settingsRouteError,
  subjectDirectory,
} from '@nocobase/app-plugin-authorization/server/route-kit';
import { Hono } from 'hono';

const authorizationResolveDefaultAccessRuleSubjects: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    if (!container.has(authorizationToken)) return new Hono();
    const host = container.resolve(authorizationToken);
    const api = getRules(host);
    if (!api) return new Hono();

    return new Hono()
      .onError(settingsRouteError(translateDefaultAccessError))
      .post(
        '/authorization/defaultAccess/subjects/:type/resolve',
        requireAuthorization(container),

        settingsGuard(DEFAULT_ACCESS_SETTINGS, 'read'),
        describeRoute({
          tags,
          summary: `Resolve subjects by id for default access rule settings`,
          operationId: 'authorizationResolveDefaultAccessRuleSubjects',
          description: `The titles of up to 100 subjects of \`type\`, for displaying stored assignments or rules. An id that names no subject is left out. Requires \`settings:authorization.default-access\` \`read\`.`,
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

export default authorizationResolveDefaultAccessRuleSubjects;
