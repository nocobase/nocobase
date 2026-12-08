import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponses,
  cliRoute,
  describeRoute,
  emptyResponse,
} from '@nocobase/app-server/router';
import type { Hono, Context, MiddlewareHandler } from 'hono';

import {
  adminRoutes,
  agentsGuards,
} from '@nocobase/app-plugin-agents/server/route-kit';
import {
  agentsToken,
  skillPolicyToken,
  usagePolicyToken,
} from '@nocobase/app-plugin-agents/server/tokens';
type Agents = adminRoutes.Agents;
type SkillPolicy = adminRoutes.SkillPolicy;
type UsagePolicy = adminRoutes.UsagePolicy;
const { domainRouter, tags, caller } = adminRoutes;

type AdminEnv = adminRoutes.AdminEnv;

type ScopedEnv = adminRoutes.ScopedEnv;
export function createRoute(
  services: Agents,
  guard: MiddlewareHandler<AdminEnv>,
  skillPolicy: () => SkillPolicy | undefined = () => undefined,
  usagePolicy: () => UsagePolicy | undefined = () => undefined,
): Hono<AdminEnv> {
  const router = domainRouter<AdminEnv>();

  const { scopeOf, variableParam, scopeAccess, noScope } =
    adminRoutes.adminRequestHelpers(services, skillPolicy, usagePolicy);

  return (router as unknown as Hono<ScopedEnv>).delete(
    '/agents/variables/:scopeKind/:scopeId/:variableName',
    guard as unknown as MiddlewareHandler<ScopedEnv>,
    scopeOf(true, true),
    describeRoute({
      tags,
      summary: 'Delete a variable',
      operationId: 'agentsDeleteVariable',
      ...cliRoute({
        command: 'variable delete',
        flags: {
          scopeKind: {
            name: 'kind',
            description:
              'The scope kind: `agent`, `workdir`, or one the application registers.',
          },
          scopeId: {
            name: 'scope',
            description:
              'The scope: an agent id, a working directory id, or the id the application gives.',
          },
          variableName: { name: 'name' },
        },
        confirm: 'Delete this variable?',
      }),
      description: `Needs the right to change the scope. ${scopeAccess}`,
      responses: {
        204: emptyResponse(),
        404: noScope,
        ...apiErrorResponses,
      },
    }),
    variableParam,
    async (context) => {
      await services.variables.remove(
        context.get('target'),
        context.req.valid('param').variableName,
        caller(context as unknown as Context<AdminEnv>).userId,
      );
      return context.body(null, 204);
    },
  ) as unknown as Hono<AdminEnv>;
}
/** DELETE /api/agents/variables/:scopeKind/:scopeId/:variableName. */
const agentsDeleteVariable: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(
    ({ container }) =>
      createRoute(
        container.resolve(agentsToken),
        agentsGuards(container).person,
        () =>
          container.has(skillPolicyToken)
            ? container.resolve(skillPolicyToken)
            : undefined,
        () =>
          container.has(usagePolicyToken)
            ? container.resolve(usagePolicyToken)
            : undefined,
      ) as unknown as Hono,
  );
export default agentsDeleteVariable;
