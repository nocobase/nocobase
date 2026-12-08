import { i18nToken } from '@nocobase/app-server/i18n';
import {
  apiErrorHandler,
  apiErrorResponse,
  dataResponse,
  describeRoute,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';
import {
  type ServerLocaleList,
  ServerLocaleListSchema,
} from '@nocobase/app-plugin-i18n/server/route-kit';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
/** `GET /api/i18n/locales`. */
const route: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes<AppPluginApplication>((app) => {
    const { container } = app;
    const router = new Hono();

    const runtime = container.resolve(i18nToken);
    return router.onError(apiErrorHandler).get(
      '/i18n/locales',
      describeRoute({
        tags: ['I18n'],
        summary: 'List the languages the server answers in',
        operationId: 'i18nListLocales',
        // The sign-in page reads it before anyone is signed in.
        security: [],
        description:
          'The server’s default language and every language it offers. Needs no session or API key.',
        responses: {
          200: dataResponse(ServerLocaleListSchema),
          500: apiErrorResponse(500),
        },
      }),
      (context) =>
        context.json({
          data: {
            defaultLocale: runtime.getDefaultLocale(),
            locales: runtime.getLocaleDefinitions(),
          } satisfies ServerLocaleList,
        }),
    );
  });

export default route;
