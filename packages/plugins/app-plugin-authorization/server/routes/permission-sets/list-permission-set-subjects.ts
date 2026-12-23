import { credentialRouteSecurity } from '@nocobase/app-plugin-authentication/server';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { AppApiRouteContribution } from '@nocobase/app-server/router';
import {
  AUTHORIZATION_API_TAGS as tags,
  PageMetaSchema,
  SubjectListQuery,
  SubjectOptionSchema,
  SubjectTypeParams,
  authorizationToken,
  requireRoleAuthorization,
  roleGuard,
  settingsRouteError,
  subjectDirectory,
} from '@nocobase/app-plugin-authorization/server/route-kit';
import {
  cliRoute,
  apiErrorResponse,
  apiErrorResponses,
  apiValidator,
  describeRoute,
  listResponse,
  defineApiRoutes,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';

const authorizationListPermissionSetSubjects: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const host = container.resolve(authorizationToken);

    return new Hono().onError(settingsRouteError()).get(
      '/authorization/permissionSets/subjects/:type',
      requireRoleAuthorization(container),

      roleGuard('view'),
      describeRoute({
        security: credentialRouteSecurity,
        ...cliRoute({ action: 'authorization.roles/view' }),
        tags,
        summary: `List the subjects of one type for permission set settings`,
        operationId: 'authorizationListPermissionSetSubjects',
        description: `A page of the subjects of \`type\` an administrator can pick, such as users. \`q\` searches them. Requires \`resource:authorization.roles\` \`view\`.`,
        responses: {
          200: listResponse(SubjectOptionSchema, PageMetaSchema),
          ...apiErrorResponses,
          404: apiErrorResponse(
            404,
            'No subject directory is registered for this subject type (`UNKNOWN_SUBJECT_TYPE`).',
          ),
        },
      }),
      apiValidator('param', SubjectTypeParams),
      apiValidator('query', SubjectListQuery),
      async (context) => {
        const selection = subjectDirectory(
          host,
          context.req.valid('param').type,
        );
        const { q, page, pageSize } = context.req.valid('query');
        const result = await selection.list(
          { ...(q === undefined ? {} : { search: q }), page, pageSize },
          { authz: context.var.authz },
        );
        return context.json({
          data: result.items,
          meta: { page, pageSize, total: result.total },
        });
      },
    );
  });

export default authorizationListPermissionSetSubjects;
