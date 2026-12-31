import { handleError } from './errors.js';
import {
  authenticationToken,
  type AuthEnv,
} from '@nocobase/app-plugin-authentication';
import {
  authorizationToken,
  type AuthorizationEnv,
} from '@nocobase/app-plugin-authorization';
import { actionAccess } from '@nocobase/authorization/core/access';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  apiErrorResponses,
  apiErrorResponse,
  apiValidator,
  cliRoute,
  describeRoute,
  defineApiRoutes,
  dataResponse,
  emptyResponse,
  listResponse,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { getRequestLocale } from '@nocobase/i18n/server';
import { auditRecordKey, describeAudit } from '@nocobase/audit';
import { Hono, type MiddlewareHandler } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { z } from 'zod';
import { actions } from './actions.js';
import { fail } from './storage.js';
import {
  params,
  input,
  output,
  pageMeta,
  jobTitleMeta,
  type Operation,
  type Input,
} from './routes/schemas.js';
type Env = { Variables: AuthEnv['Variables'] & AuthorizationEnv['Variables'] };
type Route = AppApiRouteContribution<AppPluginApplication>;
export function managementRoute<K extends Operation>(
  name: K,
  method: 'get' | 'post' | 'patch' | 'delete',
  path: string,
  summary: string,
): Route {
  return defineApiRoutes(({ container }) => {
    const read = method === 'get',
      action = read ? 'read' : 'manage';
    const param = path.match(/:(\w+)/)?.[1];
    const response = output[name];
    const status = !response ? 204 : name.startsWith('Create') ? 201 : 200;
    const authz = container.resolve(authorizationToken);
    const collection = name.endsWith('JobTitle')
      ? 'departmentJobTitles'
      : param === 'userId'
        ? 'user'
        : 'departments';
    const pass: MiddlewareHandler<Env> = async (_, next) => next();
    const limit: MiddlewareHandler<Env> =
      name === 'RemoveDepartment'
        ? bodyLimit({
            maxSize: 4 * 1024 * 1024,
            onError: () => fail('BODY_TOO_LARGE'),
          })
        : pass;
    const api = new Hono<Env>().onError(handleError);
    api[method](
      '/departments' + path,
      container.resolve(authenticationToken).required({ scopedKeys: true }),
      authz.middleware(),
      authz.guard(actionAccess('department', action)),
      read
        ? pass
        : describeAudit({
            operationName: summary,
            action: 'manage',
            resource: 'resource:department',
            target: (ctx) => ({
              collection,
              key: param ? ctx.req.param(param) : undefined,
            }),
            resolveTargets: ({ response }, ctx) => ({
              targets: [
                {
                  collection,
                  key: param
                    ? ctx.req.param(param)
                    : auditRecordKey(response, 'data', 'id'),
                },
              ],
            }),
          }),
      describeRoute({
        tags: ['Department'],
        operationId: 'department' + name,
        summary,
        description: 'Requires department.' + action + '.',
        security: [{ cookieAuth: [] }, { apiKeyAuth: [] }, { runToken: [] }],
        ...cliRoute(
          name === 'ListPeople'
            ? { hidden: true, action: 'department/read' }
            : {
                action: 'department/' + action,
                ...(name === 'SyncPrimaryDepartments'
                  ? { command: 'department users sync-primary' }
                  : {}),
              },
        ),
        responses: {
          [status]: !response
            ? emptyResponse()
            : name.startsWith('List')
              ? listResponse(
                  response,
                  name === 'ListJobTitles' ? jobTitleMeta : pageMeta,
                )
              : dataResponse(response),
          ...apiErrorResponses,
          404: apiErrorResponse(404),
          ...(read
            ? {}
            : { 400: apiErrorResponse(400), 409: apiErrorResponse(409) }),
          ...(name === 'RemoveDepartment'
            ? { 413: apiErrorResponse(413) }
            : {}),
        },
      }),
      limit,
      apiValidator('param', z.object(param ? { [param]: params[param] } : {})),
      apiValidator(read || method === 'delete' ? 'query' : 'json', input[name]),
      async (ctx) => {
        const values = ctx.req.valid(
          read || method === 'delete' ? 'query' : 'json',
        ) as Input<K>;
        const id = param ? (ctx.req.param(param) ?? '') : '';
        const result = await actions[name](
          container,
          ctx.get('auth')!.user.id,
          id,
          values,
          getRequestLocale(ctx),
        );
        return status === 204
          ? ctx.body(null, 204)
          : ctx.json(result as object, status);
      },
    );
    return new Hono().route('/', api);
  });
}
