import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponses,
  apiValidator,
  cliRoute,
  dataResponse,
  describeRoute,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';

import {
  personOrRunSecurity,
  errorHandler,
  adminRoutes,
  agentsGuards,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
const { tags, VariableSchema, VariableValueInput } = adminRoutes;

/** PUT /api/settings/agents/variables/:scopeKind/:scopeId/:variableName. */
const agentsSetVariable: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { scopeOf, variableParam, scopeAccess, noScope } =
      adminRoutes.adminRequestHelpers(services, container);

    return new Hono().onError(errorHandler).put(
      '/settings/agents/variables/:scopeKind/:scopeId/:variableName',
      agentsGuards(container).settings('agents.agents', 'manage'),
      scopeOf(true, true),
      describeRoute({
        security: personOrRunSecurity,
        tags,
        summary: 'Set a variable',
        operationId: 'agentsSetVariable',
        ...cliRoute({
          action: 'agents.agents/manage',
          command: 'variable set',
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
            value: {
              prompt: true,
              contentFile: true,
              description:
                'The value; stored encrypted and never shown again. Asked for when left out.',
            },
            teamRunnersOnly: {
              description:
                'Only shared runners receive it; personal runners leave a run that gets it.',
            },
            fromRunner: {
              description:
                'Take it from the runner: no value here; the runner that takes the run provides it (`nocobase-runner env set NAME`).',
            },
          },
          examples: [
            'variable set agent <agent> NPM_TOKEN --value-file token.txt',
            'variable set agent <agent> DEPLOY_KEY --value-file key.txt --team-runners-only',
            'variable set agent <agent> OPENAI_API_KEY --from-runner',
          ],
        }),
        description: `Creates or replaces the variable; the value is encrypted at rest and never answered. A run's variables go to the runner that takes it, a personal runner of anyone who may use the agent included, unless one is marked \`teamRunnersOnly\`: then only a shared runner takes the run. Leave \`value\` out to change only \`teamRunnersOnly\` of an existing variable. With \`fromRunner\` the variable is a name only: the runner that takes the run provides its value from its own configuration (\`nocobase-runner env set NAME\` or \`--pass-env NAME\`), and a runner that does not fails the run before the agent starts. Needs the right to change the scope. ${scopeAccess}`,
        responses: {
          200: dataResponse(VariableSchema.nullable()),
          404: noScope,
          ...apiErrorResponses,
        },
      }),
      variableParam,
      apiValidator('json', VariableValueInput),
      async (context) => {
        const target = context.get('target');
        const { variableName } = context.req.valid('param');
        const body = context.req.valid('json');
        await services.variables.set(
          target,
          variableName,
          body.value,
          context.get('caller').userId,
          {
            ...(body.teamRunnersOnly === undefined
              ? {}
              : { teamRunnersOnly: body.teamRunnersOnly }),
            ...(body.fromRunner === undefined
              ? {}
              : { fromRunner: body.fromRunner }),
          },
        );
        const variable = (await services.variables.list(target)).find(
          (item) => item.name === variableName,
        );
        return context.json({ data: variable ?? null });
      },
    );
  });

export default agentsSetVariable;
