import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { AppApiRouteContribution } from '@nocobase/app-server/router';

import i18nListLocales from './locales/list.js';
import i18nSetSessionLocale from './locale/set.js';

const routes: readonly AppApiRouteContribution<AppPluginApplication>[] = [
  i18nListLocales,
  i18nSetSessionLocale,
];
export default routes;
