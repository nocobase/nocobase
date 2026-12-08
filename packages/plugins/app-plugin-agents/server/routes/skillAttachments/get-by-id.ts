import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponses,
  cliRoute,
  dataResponse,
  describeRoute,
} from '@nocobase/app-server/router';
import type { Hono, MiddlewareHandler } from 'hono';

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
const { domainRouter, tags, SkillAttachmentsSchema } = adminRoutes;

type AdminEnv = adminRoutes.AdminEnv;
type ScopedEnv = adminRoutes.ScopedEnv;
export function createRoute(
  services: Agents,
  guard: MiddlewareHandler<AdminEnv>,
  skillPolicy: () => SkillPolicy | undefined = () => undefined,
  usagePolicy: () => UsagePolicy | undefined = () => undefined,
): Hono<AdminEnv> {
  const router = domainRouter<AdminEnv>();

  const { scopeOf, scopeParam, noScope } = adminRoutes.adminRequestHelpers(
    services,
    skillPolicy,
    usagePolicy,
  );

  return (router as unknown as Hono<ScopedEnv>).get(
    '/agents/skillAttachments/:scopeKind/:scopeId',
    guard as unknown as MiddlewareHandler<ScopedEnv>,
    scopeOf(false, false),
    describeRoute({
      tags,
      summary: "Get a scope's default skills",
      operationId: 'agentsGetSkillAttachments',
      ...cliRoute({
        command: 'skill attachment get',
        flags: {
          scopeKind: {
            name: 'kind',
            description:
              'The scope kind: `global`, `workdir`, or one the application registers.',
          },
          scopeId: {
            name: 'scope',
            description:
              'The scope: `default` for global, a working directory id, or the id the application gives.',
          },
        },
      }),
      description:
        'The skills every run gets: global default, then application scopes, then working directories; later scopes override the same slug. Global reads require agents.skills read or manage.',
      responses: {
        200: dataResponse(SkillAttachmentsSchema),
        404: noScope,
        ...apiErrorResponses,
      },
    }),
    scopeParam,
    async (context) =>
      context.json({
        data: {
          skillIds: await services.skills.attached(context.get('target')),
        },
      }),
  ) as unknown as Hono<AdminEnv>;
}
/** GET /api/agents/skillAttachments/:scopeKind/:scopeId. */
const agentsGetSkillAttachments: AppApiRouteContribution<AppPluginApplication> =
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
export default agentsGetSkillAttachments;
