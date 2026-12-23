import {
  defineDemoModeConfig,
  type DemoModeConfig,
} from '@nocobase/app-plugin-demo-mode/config';
import type { AppConfigFactory } from '@nocobase/app-server/config';

// Off until NOCOBASE_DEMO_MODE or config.yml (demoMode.enabled) switches it on.
const demoMode: AppConfigFactory<DemoModeConfig> = defineDemoModeConfig();

export default demoMode;
