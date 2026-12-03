import {
  defineClientPlugin,
  type AppClientPluginFactory,
} from '@nocobase/app-client/plugins';

import locales from './locales/index.js';

const tableViews: AppClientPluginFactory = defineClientPlugin({
  packageName: '@nocobase/app-plugin-table-views',
  locales,
});

export default tableViews;
