import app from './app.js';
import api from './api.js';
import { defaultAppConfigs, type AppConfigFactory } from '@nocobase/app-client';
import type { AuthConfig } from '@nocobase/app-plugin-authentication/client';
import auth from './auth.js';
import { layout, systemSettings } from './shell.js';

const defaultConfigs: AppConfigFactory<{
  auth: AuthConfig;
  app: ReturnType<typeof app>;
  api: ReturnType<typeof api>;
  systemSettings: ReturnType<typeof systemSettings>;
  layout: ReturnType<typeof layout>;
}> = defaultAppConfigs({
  auth,
  app,
  api,
  systemSettings,
  layout,
});

export default defaultConfigs;
