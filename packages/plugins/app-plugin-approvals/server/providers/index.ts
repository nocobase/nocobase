import type { AppPluginProviderConstructor } from '@nocobase/app-server/plugins';

import { ApprovalFlowsProvider } from './approval-flows.js';
import { ApprovalFlowsAuthorizationProvider } from './authorization.js';
import { ApprovalFlowsRuntimeProvider } from './runtime.js';

export const serviceProviders: readonly AppPluginProviderConstructor[] = [
  ApprovalFlowsProvider,
  ApprovalFlowsAuthorizationProvider,
  ApprovalFlowsRuntimeProvider,
];

export default serviceProviders;
