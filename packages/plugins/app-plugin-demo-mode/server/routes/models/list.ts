import {
  apiErrorHandler,
  apiErrorResponse,
  defineApiRoutes,
  describeRoute,
  resolver,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';
import {
  DEMO_CHAT_MODEL,
  tags,
  security,
  ModelList,
  requireModelKey,
} from '@nocobase/app-plugin-demo-mode/server/route-kit/models';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { type AppApiRouteContribution } from '@nocobase/app-server/router';
/** `GET /api/demoMode/models/v1/models`. */
const route: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes<AppPluginApplication>((app) => {
    const { container } = app;
    const router = new Hono();

    return router.onError(apiErrorHandler).get(
      '/demoMode/models/v1/models',
      requireModelKey(container),
      describeRoute({
        tags,
        summary: 'List the simulated models',
        operationId: 'demoModeListModels',
        description:
          'The OpenAI-compatible model list of the simulated model service. Needs the key the service was given, as a bearer token.',
        security,
        responses: {
          // OpenAI protocol responses have no additional application data envelope.
          200: {
            description: 'An OpenAI model list.',
            content: { 'application/json': { schema: resolver(ModelList) } },
          },
          401: apiErrorResponse(
            401,
            'The key is missing or wrong (`DEMO_MODEL_KEY_REQUIRED`).',
          ),
        },
      }),
      (context) =>
        context.json({
          object: 'list',
          data: [
            {
              id: DEMO_CHAT_MODEL,
              object: 'model',
              created: 0,
              owned_by: 'nocobase-demo',
            },
          ],
        }),
    );
  });
export default route;
