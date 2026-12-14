import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { Hono } from 'hono';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponses,
  apiValidator,
  cliRoute,
  describeRoute,
  listResponse,
} from '@nocobase/app-server/router';

import { z } from 'zod';
import {
  errorHandler,
  personOrRunSecurity,
  adminRoutes,
  agentsGuards,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
const {
  decodePageToken,
  encodePageToken,
  tags,
  RunEventItemSchema,
  SeqPageMetaSchema,
  RunEventsQuery,
} = adminRoutes;

/** GET /api/settings/agents/runs/:runId/events. */
const agentsListRunEvents: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { runParam, noRun, runVisibility, runAccess } =
      adminRoutes.adminRequestHelpers(services, container);

    return new Hono().onError(errorHandler).get(
      '/settings/agents/runs/:runId/events',
      agentsGuards(container).settings('agents.agents', 'read'),
      runAccess('read'),
      describeRoute({
        security: personOrRunSecurity,
        tags,
        summary: "List a run's events",
        operationId: 'agentsListRunEvents',
        ...cliRoute({
          action: 'agents.agents/read',
          command: 'run events',
          args: ['runId'],
          flags: { runId: { name: 'run' }, pageSize: { name: 'limit' } },
          columns: ['seq', 'at', 'type', 'tool'],
        }),
        description: `The run's transcript as JSON pages, in order: a page holds the events after \`after\` (a \`seq\`), up to \`pageSize\`. Repeat \`type\` to filter raw event types before paging; omit it for all events. Keep the same types while paging. Not a stream: to follow a run, ask again with \`after\` set to \`meta.lastSeq\`, when the run's realtime topic announces a change. ${runVisibility}`,
        responses: {
          200: listResponse(RunEventItemSchema, SeqPageMetaSchema),
          404: noRun,
          ...apiErrorResponses,
        },
      }),
      runParam,
      apiValidator('query', RunEventsQuery),
      async (context) => {
        const { after, pageSize, pageToken, type } = context.req.valid('query');
        const from =
          pageToken === undefined
            ? (after ?? 0)
            : decodePageToken(pageToken, z.number().int().min(0));
        const page = await services.runs.events(
          context.req.valid('param').runId,
          from,
          pageSize,
          type,
        );
        return context.json({
          data: page.events,
          meta: {
            lastSeq: page.lastSeq,
            ...(page.events.length === pageSize
              ? { nextPageToken: encodePageToken(page.lastSeq) }
              : {}),
          },
        });
      },
    );
  });

export default agentsListRunEvents;
