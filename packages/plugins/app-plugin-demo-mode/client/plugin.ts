import {
  defineClientPlugin,
  type AppClientPluginFactory,
} from '@nocobase/app-client/plugins';

import { VisitorUserMenu } from './components/visitor-user-menu.js';
import locales from './locales/index.js';
import reactProviders from './react-providers/index.js';
import routes from './routes.js';

const demoMode: AppClientPluginFactory = defineClientPlugin({
  packageName: '@nocobase/app-plugin-demo-mode',
  locales,
  reactProviders,
  routes,
  layoutExtensions: [{ name: 'demo-mode', provider: VisitorUserMenu }],
});

export default demoMode;
