import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponses,
  cliRoute,
  dataResponse,
  describeRoute,
} from '@nocobase/app-server/router';
import type { Hono, Context, MiddlewareHandler } from 'hono';

import { z } from 'zod';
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
const { domainRouter, tags, VariableValueSchema, caller } = adminRoutes;

type AdminEnv = adminRoutes.AdminEnv;

type ScopedEnv = adminRoutes.ScopedEnv;
export function createRoute(
  services: Agents,
  guard: MiddlewareHandler<AdminEnv>,
  skillPolicy: () => SkillPolicy | undefined = () => undefined,
  usagePolicy: () => UsagePolicy | undefined = () => undefined,
): Hono<AdminEnv> {
  const router = domainRouter<AdminEnv>();

  const { scopeOf, scopeParam, scopeAccess, noScope } =
    adminRoutes.adminRequestHelpers(services, skillPolicy, usagePolicy);

  return (router as unknown as Hono<ScopedEnv>).post(
    '/agents/variables/:scopeKind/:scopeId/reveal',
    guard as unknown as MiddlewareHandler<ScopedEnv>,
    scopeOf(true, true),
    describeRoute({
      tags,
      summary: "Reveal a scope's variable values",
      operationId: 'agentsRevealVariables',
      ...cliRoute({
        command: 'variable reveal',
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
        },
        confirm:
          'Show every value of this scope? The reveal is recorded in its audit.',
      }),
      description: `Every value of the scope, recorded in its audit as revealed by the caller. Needs the right to change the scope. ${scopeAccess}`,
      responses: {
        200: dataResponse(z.array(VariableValueSchema)),
        404: noScope,
        ...apiErrorResponses,
      },
    }),
    scopeParam,
    async (context) =>
      context.json({
        data: await services.variables.reveal(
          context.get('target'),
          caller(context as unknown as Context<AdminEnv>).userId,
        ),
      }),
  ) as unknown as Hono<AdminEnv>;
}
/** POST /api/agents/variables/:scopeKind/:scopeId/reveal. */
const agentsRevealVariables: AppApiRouteContribution<AppPluginApplication> =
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
export default agentsRevealVariables;
