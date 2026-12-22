import {
  defineVerificationConfig,
  type VerificationConfig,
} from '@nocobase/app-plugin-verification/server';
import type { AppConfigFactory } from '@nocobase/app-server/config';

// Set code lifetimes, limits and delivery channels in config.yml (verification).
const verification: AppConfigFactory<VerificationConfig> =
  defineVerificationConfig();

export default verification;
