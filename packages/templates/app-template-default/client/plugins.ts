import { appEdition } from '#lib/edition';
import agents from '@nocobase/app-plugin-agents/client';
import foundation from '@nocobase/app-plugin-foundation/client';
import defaultAccess from '@nocobase/app-plugin-authz-default-access/client';
import sharingRules from '@nocobase/app-plugin-authz-sharing-rules/client';
import restrictionRules from '@nocobase/app-plugin-authz-restriction-rules/client';
import {
  defineClientPlugin,
  defineClientPlugins,
  type AppClientPlugins,
} from '@nocobase/app-client/plugins';
import auditLocales from '@nocobase/audit/locales';
import apiKeys from '@nocobase/app-plugin-api-keys/client';
import authentication from '@nocobase/app-plugin-authentication/client';
import authorization from '@nocobase/app-plugin-authorization/client';
import { pagePermissionTitles } from './pages/settings/page-permission-titles.js';
import { permissionPageCatalog } from './pages/settings/permission-catalog.js';
import databaseExplorer from '@nocobase/app-plugin-database-explorer/client';
import users from '@nocobase/app-plugin-users/client';
import department from '@nocobase/app-plugin-department/client';
import notificationInApp from '@nocobase/app-plugin-notification-in-app/client';
import i18n from '@nocobase/app-plugin-i18n/client';
import notification from '@nocobase/app-plugin-notification/client';
import webPush, {
  setAppBadge,
} from '@nocobase/app-plugin-notification-web-push/client';
import scheduler from '@nocobase/app-plugin-scheduler/client';
import file from '@nocobase/app-plugin-file/client';
import config from '@nocobase/app-plugin-config/client';

const auditLabels = defineClientPlugin({
  packageName: '@nocobase/audit',
  locales: auditLocales,
});

// Array order is contribution order. A plugin is enabled by appearing in this
// list; removing its entry and its import disables it.
const clientPlugins: AppClientPlugins = defineClientPlugins([
  // client/pages/auth/login.tsx shows every authenticator in use, so nothing is declared here. Once the page renders
  // fixed entries instead, name them with `signInButtons` and `signInMethods` for System settings › Authentication.
  authentication(),
  // The Roles and permissions pages list this application's pages and business objects.
  authorization({
    pageCatalog: permissionPageCatalog,
    pageTitles: pagePermissionTitles,
  }),
  defaultAccess(),
  sharingRules(),
  restrictionRules(),
  databaseExplorer(),
  users(),
  department(),
  apiKeys(),
  i18n(),
  auditLabels(),
  // The unread count also shows on the installed app's icon; without a revision it applies at once.
  notificationInApp({ appBadge: (count) => void setAppBadge('/', count) }),
  notification(),
  // Browser push devices under Personal settings › Notifications; push stays off until VAPID keys are set.
  webPush(),
  file(),
  // System settings › Appearance.
  config(),
  scheduler(),
  // The Agent panel and ✦ in the header, the conversation page, System settings › AI and Personal settings › Agent.
  agents(),
  // System settings › Plugins, and in Community applications, Edition and support.
  foundation({ edition: appEdition }),
]);

export default clientPlugins;
