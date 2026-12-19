import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { AppApiRouteContribution } from '@nocobase/app-server/router';
import authenticationCapabilities from './authentication/capabilities.js';
import authenticationSettings from './authentication/settings.js';
import authenticationProviders from './authentication/providers.js';
import authenticationUpdateSettings from './authentication/update-settings.js';

const routes: readonly AppApiRouteContribution<AppPluginApplication>[] = [
  authenticationCapabilities,
  authenticationSettings,
  authenticationUpdateSettings,
  authenticationProviders,
];

export default routes;
