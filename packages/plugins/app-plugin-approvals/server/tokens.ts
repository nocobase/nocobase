import {
  createServiceToken,
  type ServiceToken,
} from '@nocobase/service-provider';

import type { ApprovalActions } from './engine/actions.js';
import type { ApprovalNoticeExtensions } from './notifications/extensions.js';
import type { ApprovalFunctions } from './code/functions.js';
import type { ApprovalManagement } from './definitions/management.js';
import type { ApprovalPackages } from './definitions/packages.js';
import type { ApprovalDefinitionsService } from './definitions/service.js';
import type { ApprovalDocuments } from './documents/service.js';
import type { ApprovalViews } from './documents/views.js';
import type { ApprovalEngine } from './engine/engine.js';
import type { LockRunner } from './lock.js';
import type { ApprovalLifecycles } from './providers/runtime.js';
import type { ApprovalsConfig } from './settings/config.js';
import type {
  ApprovalAccessRegistry,
  ApprovalExtensionRegistry,
} from './spi.js';

export const approvalExtensionsToken: ServiceToken<ApprovalExtensionRegistry> =
  createServiceToken<ApprovalExtensionRegistry>(
    '@nocobase/app-plugin-approvals/extensions',
  );

export const approvalAccessRegistryToken: ServiceToken<ApprovalAccessRegistry> =
  createServiceToken<ApprovalAccessRegistry>(
    '@nocobase/app-plugin-approvals/access-registry',
  );

export const approvalActionsToken: ServiceToken<ApprovalActions> =
  createServiceToken<ApprovalActions>('@nocobase/app-plugin-approvals/actions');

/** The resolved `approvals` configuration (`server/settings/config.ts`), checked at boot. */
export const approvalsConfigToken: ServiceToken<ApprovalsConfig> =
  createServiceToken<ApprovalsConfig>('@nocobase/app-plugin-approvals/config');

/** A local push loads the same runtime capabilities as the server, without importing its working directory. */
export const approvalLocalSyncToken: ServiceToken<boolean> =
  createServiceToken<boolean>('@nocobase/app-plugin-approvals/local-sync');

/** The lifecycle runtime of the documents, and the engine's hooks into it. */
export const approvalLifecycleRuntimeToken: ServiceToken<ApprovalLifecycles> =
  createServiceToken<ApprovalLifecycles>(
    '@nocobase/app-plugin-approvals/lifecycles',
  );

/** Versions, activation and `versionFor`. */
export const approvalDefinitionsServiceToken: ServiceToken<ApprovalDefinitionsService> =
  createServiceToken<ApprovalDefinitionsService>(
    '@nocobase/app-plugin-approvals/definitions',
  );

/** The engine: document and task operations, and the hooks it installs into every approval lifecycle. */
export const approvalEngineToken: ServiceToken<ApprovalEngine> =
  createServiceToken<ApprovalEngine>('@nocobase/app-plugin-approvals/engine');

/** The approval center's read model: lists, counts, a document's detail, the timeline and the expected path. */
export const approvalViewsToken: ServiceToken<ApprovalViews> =
  createServiceToken<ApprovalViews>('@nocobase/app-plugin-approvals/views');

/** The approval center's writes, each answering with the document as the caller sees it. */
export const approvalDocumentsToken: ServiceToken<ApprovalDocuments> =
  createServiceToken<ApprovalDocuments>(
    '@nocobase/app-plugin-approvals/documents',
  );

/** Approval management: versions, activation, environment people, settings and initiators. */
export const approvalManagementToken: ServiceToken<ApprovalManagement> =
  createServiceToken<ApprovalManagement>(
    '@nocobase/app-plugin-approvals/management',
  );

/** Approval packages: startup import and package delivery tracking. */
export const approvalPackagesToken: ServiceToken<ApprovalPackages> =
  createServiceToken<ApprovalPackages>(
    '@nocobase/app-plugin-approvals/packages',
  );

export const approvalFunctionsToken: ServiceToken<ApprovalFunctions> =
  createServiceToken<ApprovalFunctions>(
    '@nocobase/app-plugin-approvals/functions',
  );

export const approvalNoticeExtensionsToken: ServiceToken<ApprovalNoticeExtensions> =
  createServiceToken<ApprovalNoticeExtensions>(
    '@nocobase/app-plugin-approvals/notification-events',
  );

/** Shared distributed lock runner backed by the concurrency plugin when installed. */
export const approvalLockRunnerToken: ServiceToken<LockRunner> =
  createServiceToken<LockRunner>('@nocobase/app-plugin-approvals/lock');
