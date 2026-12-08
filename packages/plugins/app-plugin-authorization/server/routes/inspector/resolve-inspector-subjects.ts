import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { AppApiRouteContribution } from '@nocobase/app-server/router';
import {
  apiErrorResponses,
  apiValidator,
  dataResponse,
  describeRoute,
  apiErrorResponse,
  defineApiRoutes,
} from '@nocobase/app-server/router';
import { z } from 'zod';
import {
  AUTHORIZATION_API_TAGS as tags,
  ResolveSubjectsBody,
  SubjectOptionSchema,
  SubjectTypeParams,
  authorizationToken,
  requireAuthorization,
  inspectorGuard,
  settingsRouteError,
  subjectDirectory,
} from '@nocobase/app-plugin-authorization/server/route-kit';
import { Hono } from 'hono';

const authorizationResolveInspectorSubjects: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const host = container.resolve(authorizationToken);

    return new Hono().onError(settingsRouteError()).post(
      '/authorization/inspector/subjects/:type/resolve',
      requireAuthorization(container),

      inspectorGuard,
      describeRoute({
        tags,
        summary: `Resolve subjects by id for inspector settings`,
        operationId: 'authorizationResolveInspectorSubjects',
        description: `The titles of up to 100 subjects of \`type\`, for displaying stored assignments or rules. An id that names no subject is left out. Requires an unrestricted role.`,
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

export default authorizationResolveInspectorSubjects;
