import notificationsListDispatches from './dispatches/list.js';
import notificationsGetDispatch from './dispatches/get.js';
import notificationsUpdateTemplate from './templates/update.js';
import notificationsResetTemplate from './templates/reset.js';
import notificationsPreviewTemplate from './templates/preview.js';
import notificationsGetTemplate from './templates/get.js';
import notificationsListTemplates from './templates/list.js';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { AppApiRouteContribution } from '@nocobase/app-server/router';

import type { NotificationProviderApplicationConfig } from '../providers/notification.js';
import notificationsListLogs from './logs/list.js';
import notificationsGetLog from './logs/get.js';
import notificationsListChannels from './settings/channels/list.js';
import notificationsTestChannel from './settings/channels/test.js';
import notificationsCreateChannel from './settings/channels/create.js';
import notificationsUpdateChannel from './settings/channels/update.js';
import notificationsDeleteChannel from './settings/channels/delete.js';
import notificationsGetRuntimeSettings from './settings/runtime-settings/get.js';
import notificationsUpdateRuntimeSettings from './settings/runtime-settings/update.js';
import notificationsListKinds from './settings/kinds/list.js';
import notificationsGetKind from './settings/kinds/get.js';
import notificationsUpdateKindTemplate from './settings/kinds/update-template.js';
import notificationsPreviewKind from './settings/kinds/preview.js';
import notificationsListDeliveries from './settings/deliveries/list.js';
import notificationsGetDelivery from './settings/deliveries/get.js';
import notificationsRetryDelivery from './settings/deliveries/retry.js';
import notificationsGetPreferences from './preferences/get.js';
import notificationsUpdatePreferences from './preferences/update.js';

const routes: readonly AppApiRouteContribution<
  AppPluginApplication<NotificationProviderApplicationConfig>
>[] = [
  notificationsListTemplates,
  notificationsGetTemplate,
  notificationsPreviewTemplate,
  notificationsResetTemplate,
  notificationsUpdateTemplate,
  notificationsGetDispatch,
  notificationsListDispatches,
  notificationsListLogs,
  notificationsGetLog,
  notificationsListChannels,
  notificationsTestChannel,
  notificationsCreateChannel,
  notificationsUpdateChannel,
  notificationsDeleteChannel,
  notificationsGetRuntimeSettings,
  notificationsUpdateRuntimeSettings,
  notificationsListKinds,
  notificationsGetKind,
  notificationsUpdateKindTemplate,
  notificationsPreviewKind,
  notificationsListDeliveries,
  notificationsGetDelivery,
  notificationsRetryDelivery,
  notificationsGetPreferences,
  notificationsUpdatePreferences,
];
export default routes;
