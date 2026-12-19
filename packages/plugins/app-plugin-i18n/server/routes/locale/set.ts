import { getContextSession, LOCALE_SESSION_KEY } from '@nocobase/i18n/server';
import { i18nToken } from '@nocobase/app-server/i18n';
import {
  apiErrorHandler,
  apiValidator,
  describeRoute,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';
import { BASE_LOCALE } from '@nocobase/i18n';
import {
  type ServerLocaleResult,
  SetSessionLocaleInput,
} from '@nocobase/app-plugin-i18n/server/route-kit';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
/** `PUT /api/i18n/locale`. */
const route: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes<AppPluginApplication>((app) => {
    const { container } = app;
    const router = new Hono();

    const runtime = container.resolve(i18nToken);
    return router
      .onError(apiErrorHandler)
      .put(
        '/i18n/locale',
        describeRoute({ hide: true, operationId: 'i18nSetSessionLocale' }),
        apiValidator('json', SetSessionLocaleInput),
        async (context) => {
          const { locale: requested } = context.req.valid('json');

          // Client and server locale lists are independent. A client-only language must not prevent a browser switch, so
          // an unsupported language is a successful fallback to English rather than an error.
          const supported = runtime
            .getLocales()
            .find((locale) => locale === requested);
          const locale = supported ?? BASE_LOCALE;

          const session = getContextSession(context);
          if (session) await session.set(LOCALE_SESSION_KEY, locale);

          return context.json({
            data: {
              locale,
              requestedLocale: requested,
              fallback: supported === undefined,
            } satisfies ServerLocaleResult,
          });
        },
      );
  });

export default route;
