import {
  createServiceToken,
  type ServiceToken,
} from '@nocobase/service-provider';

import type { RuntimeModuleCompiler } from './compiler.js';

export const runtimeModulesToken: ServiceToken<RuntimeModuleCompiler> =
  createServiceToken<RuntimeModuleCompiler>(
    '@nocobase/app-server/runtime-modules',
  );
