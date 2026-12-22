import { defineAppConfig, type AppConfigFactory } from '@nocobase/app-client';
import type { AuthConfig } from '@nocobase/app-plugin-authentication/client';

// The registered plugins add what their authenticators need in the browser. Edit this file only to change the options of
// Better Auth's client, to set an authenticator's browser-side options under `authenticators`, or to add `plugins`.
const auth: AppConfigFactory<AuthConfig> = defineAppConfig((_runtime) => ({}));

export default auth;
