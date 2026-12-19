import {
  defineApiKeysConfig,
  type ApiKeysConfig,
} from '@nocobase/app-plugin-api-keys/config';
import type { AppConfigFactory } from '@nocobase/app-server/config';

// The key rules on System settings › API keys › Key rules are saved here at runtime; config.yml (apiKeys), the
// API_KEYS_* environment variables and config.locked set or lock them for the deployment.
const apiKeys: AppConfigFactory<ApiKeysConfig> = defineApiKeysConfig();

export default apiKeys;
