import type { Application } from '@nocobase/app-server/application';
import {
  defineRootRoutes,
  type AppRouteContribution,
} from '@nocobase/app-server/router';
import { pushManifest } from '@nocobase/app-plugin-notification-web-push/server';
import { Hono } from 'hono';

/**
 * The installation metadata `index.html` links, so the application can be added to a phone's home screen, which iOS
 * requires before a site may use browser push. It names the application after `client.app.title`, read on each
 * request so a configuration change applies on the next load.
 */
const manifest = defineRootRoutes<Application>((app) => {
  const router = new Hono();
  router.get('/manifest.webmanifest', (context) => {
    const title =
      app.config.get<string>('client.app.title')?.trim() || 'NocoBase';
    context.header('Content-Type', 'application/manifest+json; charset=utf-8');
    context.header('Cache-Control', 'no-cache');
    return context.body(
      JSON.stringify(
        pushManifest(app.publicBasePath, {
          name: title,
          shortName: title,
          themeColor: '#002ad1',
          icons: [
            {
              src: 'assets/favicon.svg',
              sizes: 'any',
              type: 'image/svg+xml',
            },
          ],
        }),
      ),
    );
  });
  return router;
});

const routes: readonly AppRouteContribution<Application>[] = [manifest];

export default routes;
