import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { AppApiRouteContribution } from '@nocobase/app-server/router';
import authenticationCapabilities from './authentication/capabilities.js';
import authenticationSettings from './authentication/settings.js';
import authenticationProviders from './authentication/providers.js';
import authenticationUpdateSettings from './authentication/update-settings.js';
import authenticationListAuthenticators from './authentication/list-authenticators.js';
import authenticationCreateAuthenticator from './authentication/create-authenticator.js';
import authenticationUpdateAuthenticator from './authentication/update-authenticator.js';
import authenticationDeleteAuthenticator from './authentication/delete-authenticator.js';
import authenticationTestAuthenticator from './authentication/test-authenticator.js';
import authenticationListSignIn from './authentication/list-sign-in.js';

const routes: readonly AppApiRouteContribution<AppPluginApplication>[] = [
  authenticationCapabilities,
  authenticationSettings,
  authenticationUpdateSettings,
  authenticationProviders,
  authenticationListAuthenticators,
  authenticationCreateAuthenticator,
  authenticationUpdateAuthenticator,
  authenticationDeleteAuthenticator,
  authenticationTestAuthenticator,
  authenticationListSignIn,
];

export default routes;
