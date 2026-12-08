// @vitest-environment node
import { testEjectableRoutes } from '@nocobase/app-testing/server';
import packageMetadata from '../package.json' with { type: 'json' };
import plugin from '../server/plugin.js';
import { i18nToken } from '@nocobase/app-server/i18n';
testEjectableRoutes({
  units: packageMetadata.nocobase.ejectable.server,
  load: (file) => import(/* @vite-ignore */ `../${file}`),
  mounted: plugin.routes,
  fixtures: new Map([
    [
      i18nToken,
      {
        getDefaultLocale: () => 'en-US',
        getLocaleDefinitions: () => [],
      },
    ],
  ]),
  publicStatuses: { i18nListLocales: 200, i18nSetSessionLocale: 400 },
  hidden: ['i18nSetSessionLocale'],
});
