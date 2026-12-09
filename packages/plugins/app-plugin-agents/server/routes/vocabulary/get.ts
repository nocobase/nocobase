import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { Hono } from 'hono';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponses,
  cliRoute,
  dataResponse,
  describeRoute,
} from '@nocobase/app-server/router';

import {
  errorHandler,
  adminRoutes,
  agentsGuards,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
type AgentsVocabulary = adminRoutes.AgentsVocabulary;
const { WORKDIR_TITLE, tags, VocabularySchema } = adminRoutes;

/** GET /api/agents/vocabulary. */
const agentsGetVocabulary: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    return new Hono().onError(errorHandler).get(
      '/agents/vocabulary',
      agentsGuards(container).person,
      describeRoute({
        tags,
        summary: 'Get the agents vocabulary',
        operationId: 'agentsGetVocabulary',
        // UI-only: the labels the run panels show.
        ...cliRoute(false),
        description:
          'What the application calls the subjects runs work on, the scopes of variables and skills, and the places conversations start from. Labels only: anyone signed in reads it.',
        responses: {
          200: dataResponse(VocabularySchema),
          ...apiErrorResponses,
        },
      }),
      (context) => {
        const registered = services.scopes.list();
        const vocabulary: AgentsVocabulary = {
          subjects: services.subjects.list().map((binding) => ({
            kind: binding.kind,
            title: binding.title ?? null,
            groupTitle: binding.groupTitle ?? null,
            path: binding.path ?? null,
            groupPath: binding.groupPath ?? null,
            triggers: binding.triggers ?? {},
            preview: binding.preview !== undefined,
          })),
          sources: services.conversations.sources
            .list()
            .map((source) => ({ key: source.key, title: source.title })),
          scopes: [
            ...registered.map((kind) => ({
              key: kind.key,
              title: kind.title,
              description: kind.description ?? null,
            })),
            ...(registered.some((kind) => kind.key === 'workdir')
              ? []
              : [{ key: 'workdir', title: WORKDIR_TITLE, description: null }]),
          ],
        };
        return context.json({ data: vocabulary });
      },
    );
  });

export default agentsGetVocabulary;
