/**
 * Controlled Server Provider Interface (SPI) exposed by `@nocobase/app-plugin-approvals`
 * for extension plugins such as the commercial extension.
 *
 * Extension plugins register into these registries during `ServiceProvider.register()`,
 * and the community plugin converges them during `boot()`.
 */
import type { DatabaseConnection } from '@nocobase/db';

export interface ApprovalAccessActionSpec {
  readonly action: string;
  readonly title: { readonly key: string; readonly ns: string };
  readonly description?: { readonly key: string; readonly ns: string };
  readonly requires?: readonly string[];
  readonly humanOnly?: { readonly key: string; readonly ns: string };
  readonly risk?: 'sensitive' | 'high';
  readonly agentDefault?: boolean;
}

/**
 * Collects RBAC actions contributed by the community plugin and any installed extension plugins
 * so `authz.resources.define()` is called exactly once per business resource during `boot()`.
 */
export class ApprovalAccessRegistry {
  public readonly agentDefaults: Set<string> = new Set();
  private readonly contributions = new Map<
    string,
    Map<string, ApprovalAccessActionSpec>
  >();

  public contribute(
    business: string,
    actions: readonly ApprovalAccessActionSpec[],
  ): void {
    let map = this.contributions.get(business);
    if (!map) {
      map = new Map();
      this.contributions.set(business, map);
    }
    for (const spec of actions) {
      map.set(spec.action, spec);
    }
  }

  public getActions(
    business: string,
  ): ReadonlyMap<string, ApprovalAccessActionSpec> {
    return this.contributions.get(business) ?? new Map();
  }
}

/**
 * Extension passed explicitly to `defineApprovalsConfig({ extensions })` so `nocobase config check`
 * and server startup deterministically validate edition-gated configuration keys without relying
 * on runtime plugin load order.
 */
export interface ApprovalsConfigExtension {
  readonly fields: Readonly<
    Record<string, import('@nocobase/app-server/config').AppConfigField>
  >;
  readonly env?: Readonly<
    Record<string, import('@nocobase/app-server/config').EnvironmentMapping>
  >;
  resolve(context: {
    input: import('./settings/config.js').ApprovalsConfigInput;
    env: Readonly<Record<string, string | undefined>>;
    development: boolean;
    rootDir: string;
    problems: import('./settings/config.js').ApprovalsConfigProblem[];
    invalid: (field: string, expected: string) => void;
    pick: (name: string, raw: unknown) => { value: unknown; set: boolean };
    bool: (
      field: string,
      picked: { value: unknown; set: boolean },
      fallback: boolean,
    ) => boolean;
    blank: (name: string) => boolean;
  }): Partial<import('./settings/config.js').ApprovalsConfig>;
}

/**
 * Extension passed explicitly to `checkApprovalPackageFully()` (and loaded offline by CLI commands
 * from the host application's registered CLI plugins).
 */
export interface ApprovalCheckExtension {
  readonly createTestOutbox?: (
    database: import('@nocobase/db').DatabaseManager,
    dispatch: (id: string) => Promise<void>,
  ) => import('./code/hook-runtime.js').HookConnectionAdapter;
  readonly runtime: ApprovalExtensionRegistry;
  readonly checkPages?: (
    pkg: import('./definitions/check.js').ApprovalPackage,
    rootDir: string,
  ) => Promise<
    readonly import('../shared/definition/problems.js').ApprovalProblem[]
  >;
}

import { corePolicies, type NodeCompletionPolicy } from './engine/policies.js';
export type {
  Seat,
  SeatState,
  Verdict,
  NodeCompletionPolicy,
} from './engine/policies.js';
// Kept off the task table. The extension owns the rest of the payload.
export interface SeatMetadata {
  readonly ownerId: string;
}

declare const inputFields: unique symbol;
/** The fields an extension's task actions add to `TaskActionInput`; the extension augments this interface. */
export interface TaskActionInputFields {
  readonly [inputFields]?: never;
}

/**
 * Optional seat resolution and enrichment.
 */
export interface SeatInterceptor extends SeatOperations {
  readonly enrich?: (
    db: DatabaseConnection,
    people: readonly import('./documents/views.js').ApprovalPerson[],
  ) => Promise<import('./documents/views.js').ApprovalPerson[]>;
  readonly exits?: (
    db: DatabaseConnection,
    tasks: readonly import('./engine/rows.js').TaskRow[],
    viewerId: string,
  ) => Promise<Set<string>>;
  readonly rules?: (
    db: DatabaseConnection,
    owners: readonly string[],
    now: Date,
  ) => Promise<ReadonlyMap<string, unknown>>;
  readonly taskFields?: (
    task: Task,
    owner: import('../shared/views.js').ApprovalUserRef | null,
  ) => object;
  readonly probes?: (
    node:
      | import('../shared/definition/types.js').ApproveNode
      | import('../shared/definition/types.js').HandleNode,
    actor: { id: string },
    other: { id: string },
  ) => readonly {
    action: string;
    target: { user: { id: string } };
    holder: { id: string };
    owner: { id: string };
  }[];
  readonly hookFields?: (
    owner: import('../shared/hooks.js').UserRef | null,
  ) => object;
}
export interface TaskQueryContext {
  readonly tasks: import('@nocobase/db').SelectQuery;
}
export interface DocumentAccessProvider {
  participates(
    userId: string,
  ): (
    eb: import('@nocobase/db').ExpressionBuilder,
  ) => import('@nocobase/db').Expression<boolean>;
}
export interface TaskBoxProvider {
  readonly box: string;
  readonly description?: string;
  readonly managing?: boolean;
  page(
    ctx: TaskQueryContext,
    viewer: { id: string; canManage?: boolean },
    query: {
      cursor?: string;
      pageSize: number;
      approvalKey?: string;
      /** The tab the viewer chose (`CenterBoxTab.value`); absent on "All". */
      status?: string;
    },
  ): Promise<{ taskIds: string[]; nextCursor?: string }>;
  badges?(
    ctx: TaskQueryContext,
    viewer: { id: string; canManage?: boolean },
  ): Promise<Record<string, number>>;
  /**
   * The box's approvals in the center's sidebar, by approval key: `count` its active items and `alert` those needing the
   * viewer first. Without it the sidebar lists no approvals under the box.
   */
  groups?(
    ctx: TaskQueryContext,
    viewer: { id: string; canManage?: boolean },
  ): Promise<
    Readonly<
      Record<string, { readonly count: number; readonly alert?: number }>
    >
  >;
}
/**
 * Hook for commercial external database connections and async HookOutbox delivery.
 */
export type { HookConnectionAdapter } from './code/hook-runtime.js';
export { dataName } from '../shared/definition/access.js';
/**
 * Hook for commercial flow-level and node-level notification overrides.
 */
export type NoticeResolver =
  import('../shared/notifications/templates.js').NoticeResolver;
/**
 * Hook for commercial custom step UI code compilation (`steps/*.tsx`).
 */
export interface ApprovalUiCodeExtension {
  readonly service?: () => import('./definitions/management.js').ApprovalUiCodeLike &
    import('./documents/views.js').ApprovalUiCodeAssetsLike;
  readonly problems?: (
    key: string,
    files: Record<string, string>,
  ) => Promise<import('../shared/definition/problems.js').ApprovalProblem[]>;
}

export type {
  ApprovalDefinitionHooks,
  ApprovalFilesChange,
} from './definitions/hooks.js';

export type VersionExtensionData = Readonly<Record<string, unknown>>;
export interface ApprovalVersionMetaStore {
  ensureBinding(
    db: DatabaseConnection,
    versionId: string,
    bindingId: string,
  ): Promise<string>;
  readonly read: (
    db: DatabaseConnection,
    versionIds: readonly string[],
  ) => Promise<ReadonlyMap<string, VersionExtensionData>>;
  readonly write: (
    db: DatabaseConnection,
    versionId: string,
    patch: VersionExtensionData,
  ) => Promise<void>;
}

type Task = import('./engine/rows.js').TaskRow;
export interface ApprovalSeatStore {
  hydrate<T extends Pick<Task, 'id'>>(
    db: DatabaseConnection,
    tasks: readonly T[],
  ): Promise<(T & Pick<Task, 'seat'>)[]>;
  persist(
    db: DatabaseConnection,
    task: Task,
    values: Partial<Task>,
    now: Date,
  ): Promise<void>;
  eventData(
    task: Task,
    actorId: string | null,
    action: string,
  ): Record<string, string | null> | undefined;
}

export interface ApprovalEventPresentation {
  readonly managersOnly?: boolean;
  readonly parties?: boolean;
  readonly signature?: boolean;
  readonly present?: (
    db: DatabaseConnection,
    documentId: string,
    canManage: boolean,
    page: Record<string, unknown>[],
  ) => Promise<void>;
}
import { applicant } from './engine/assignees.js';
import type { DefinitionFields } from '../shared/schemas/flow.js';
import type { FlowSettings, ApproveNode } from '../shared/definition/types.js';
import type { Flow } from '../shared/definition/types.js';
export type { ApprovalSelection } from './engine/assignees.js';
export type { ApprovalEnvList } from '../shared/user-scope.js';
import type { ApprovalProblemCode } from '../shared/definition/problems.js';
export type { DefinitionFields } from '../shared/schemas/flow.js';
export {
  notificationSchemaFor,
  noticeOverrideSchema,
  eventOverridesSchema,
} from '../shared/schemas/notifications.js';

interface DecisionRegistration {
  readonly run: AutoDecisionProvider;
  readonly fields: DefinitionFields;
  readonly check?: (
    settings: FlowSettings | undefined,
    node: ApproveNode,
  ) =>
    { code: ApprovalProblemCode; message: string; field: string } | undefined;
}

export interface ApprovalFileHandler {
  readonly matches: (file: string) => boolean;
  readonly schema?: import('../shared/schemas/types.js').JsonSchema;
  readonly stepKey?: (file: string) => string | undefined;
}

export interface ApprovalViewSchemas {
  readonly person?: import('zod').ZodRawShape;
  readonly task?: import('zod').ZodRawShape;
  readonly actions?: import('zod').ZodRawShape;
  readonly counts?: import('zod').ZodRawShape;
  readonly groups?: import('zod').ZodRawShape;
  readonly allowed?: readonly string[];
}

export { registerTypeScript } from './code/typescript.js';

import { ApprovalNodeTypes } from './node-types.js';
export * from './node-types.js';
export interface ApprovalDocumentEvent {
  documentId: string;
  actorId: string;
  status: 'approved' | 'rejected' | 'withdrawn' | 'terminated' | 'deleted';
}
export class ApprovalExtensionRegistry {
  /** What the extension adds to approval definitions: online editing, file records, trial runs and cleanup. */
  public definitionHooks:
    import('./definitions/hooks.js').ApprovalDefinitionHooks | undefined;
  /**
   * Delete extension-owned data inside the flow deletion transaction.
   *
   * @deprecated Use `definitionHooks.removing`, which is called at the same point.
   */
  public removeFlow:
    ((tx: DatabaseConnection, key: string) => Promise<void>) | undefined;
  public readonly onDocumentEnd: Set<
    (event: ApprovalDocumentEvent) => Promise<void>
  > = new Set();
  public readonly beforeDeleteFlow: Set<
    (db: DatabaseConnection, key: string) => Promise<void>
  > = new Set();
  public readonly nodeTypes: ApprovalNodeTypes = new ApprovalNodeTypes();
  public readonly reservedHookCollections: Set<string> = new Set();
  constructor() {
    // Preserve direct assignment during provider registration, including slots with built-in defaults.
    const slots = [
      'management',
      'definitionHooks',
      'removeFlow',
      'viewSchemas',
      'defaultEmpty',
      'simulation',
      'canCode',
      'actionViews',
      'taskGuard',
      'seatResolver',
      'hookAdapter',
      'noticeResolver',
      'seatNotice',
      'noticeFields',
      'uiCode',
      'versionMeta',
      'seats',
      'routeMetadata',
      'requestGate',
      'requestScope',
    ] as const satisfies readonly (keyof ApprovalExtensionRegistry)[];
    for (const key of slots) {
      let value: unknown = this[key];
      let registered = false;
      Object.defineProperty(this, key, {
        enumerable: true,
        get: () => value,
        set(next: unknown) {
          if (registered)
            throw new Error('Duplicate approval extension: ' + key);
          registered = true;
          value = next;
        },
      });
    }
  }

  /**
   * A subclass that replaces the management service.
   *
   * @deprecated Set `definitionHooks`, and call the service through `approvalManagementToken`.
   */
  public management?: typeof import('./definitions/management.js').ApprovalManagement;
  public readonly configExtensions: ApprovalsConfigExtension[] = [];
  public viewSchemas: ApprovalViewSchemas = {};
  public readonly fields: DefinitionFields[] = [];
  public readonly envLists: import('../shared/user-scope.js').ApprovalEnvList[] =
    [];
  public readonly selectionCollectors: ((
    flow: Flow,
  ) => Iterable<import('./engine/assignees.js').ApprovalSelection>)[] = [];
  public readonly flowChecks: ((
    flow: Flow,
    context: import('./definitions/check.js').ApprovalCheckContext,
  ) => readonly import('../shared/definition/problems.js').ApprovalProblem[])[] =
    [];
  /**
   * Declarations added to the hook check's type environment, augmenting `@nocobase/app-plugin-approvals/hooks`
   * with what the extension's actions and seats report.
   */
  public readonly hookTypes: string[] = [];
  public readonly files: ApprovalFileHandler[] = [];
  public defaultEmpty?: string;
  public readonly processingEvents: Set<string> = new Set();
  public readonly events: Map<string, ApprovalEventPresentation> = new Map();

  /** Simulation runs with fixture users and its own database, without application stores or live effects. */
  public simulation: ApprovalCheckExtension | undefined;
  public checks(): ApprovalCheckExtension[] {
    return [{ runtime: this }];
  }
  public readonly taskActions: Map<TaskAction, TaskActionHandler> = new Map();
  /**
   * Task actions a holder of `approvalFlows.documents/manage` takes on anyone's open task, such as transferring it for
   * its assignee. Empty without an extension: the community plugin's administrator action is terminating a document.
   */
  public readonly adminTaskActions: Set<TaskAction> = new Set();
  /**
   * The business actions that allow the detailed people lookup (account names, masked emails, roles) besides
   * `documents/manage` and `flows/configure`, and the ones that allow listing disabled people
   * (`?disabled=true`). Without the latter the lookup refuses disabled people.
   */
  public readonly peopleLookup: {
    readonly detailed: string[];
    readonly disabled: string[];
  } = { detailed: [], disabled: [] };
  /**
   * Whether the management actor may write interface code. Without an extension nobody may: the community plugin
   * has no editor for it.
   */
  public canCode:
    | ((holds: (...keys: string[]) => Promise<boolean>) => Promise<boolean>)
    | undefined;
  public readonly commands: Map<
    string,
    (kernel: ApprovalKernel, input: unknown) => Promise<unknown>
  > = new Map();
  public registerCommand<I, O>(
    name: string,
    handler: (kernel: ApprovalKernel, input: I) => Promise<O>,
  ): void {
    if (this.commands.has(name))
      throw new Error('Duplicate approval command ' + name);
    this.commands.set(name, (kernel, input) => handler(kernel, input as I));
  }
  public actionViews: ActionViews = {};
  public taskGuard:
    ((task: Task, action: TaskAction, actor: EngineActor) => void) | undefined;
  public readonly empty: Map<string, EmptyAssigneePolicy> = new Map();
  /** Scope types whose field parameter must reference a top-level user relation. */
  public readonly userRelationScopes: Set<string> = new Set();
  public readonly assignees: Map<string, AssigneeResolver> = new Map([
    [applicant.key, applicant],
  ]);
  public readonly decisions: Map<string, DecisionRegistration> = new Map();
  public readonly policies: Map<string, NodeCompletionPolicy> = new Map(
    corePolicies.map((p) => [p.name, p]),
  );
  public seatResolver: SeatInterceptor | undefined;
  public readonly boxes: Map<string, TaskBoxProvider> = new Map();
  /** Badges of lists that hold no tasks, such as an administrator's queue of documents. Declare them in `viewSchemas.counts`. */
  public readonly counts: Set<
    (
      db: DatabaseConnection,
      viewer: { id: string; canManage?: boolean },
    ) => Promise<Record<string, number>>
  > = new Set();
  public readonly access: DocumentAccessProvider[] = [];
  public hookAdapter:
    (() => import('./code/hook-runtime.js').HookConnectionAdapter) | undefined;
  public readonly notices: import('../shared/notifications/templates.js').NoticeExtension[] =
    [];
  public noticeResolver: NoticeResolver | undefined;
  public seatNotice:
    | ((
        event: string,
        owner?: string,
      ) => Pick<
        import('./engine/engine.js').ApprovalNotice,
        'variables' | 'bodySuffix'
      >)
    | undefined;
  public noticeFields: ((event: string) => readonly string[]) | undefined;
  public uiCode: ApprovalUiCodeExtension | undefined;
  public versionMeta: ApprovalVersionMetaStore | undefined;
  public seats: ApprovalSeatStore | undefined;

  public routeMetadata?: (operationId: string) => {
    security: Record<string, string[]>[];
    'x-cli': import('@nocobase/app-server/router').CliRouteOptions | false;
  };
  public requestGate?: import('hono').MiddlewareHandler<
    import('./routes/http.js').ApprovalFlowsEnv
  >;
  /** Additional scope for requests authenticated by an extension. */
  public requestScope:
    ((auth: unknown) => Promise<ReadonlySet<string> | undefined>) | undefined;
  /** Optional periodic sweep tasks executed by the lifecycle job sweeper. */
  public readonly sweepTasks: Array<() => Promise<void>> = [];
}

import type {
  TaskActionHandler,
  TaskAction,
  ApprovalKernel,
  ActionViews,
  SeatOperations,
  EngineActor,
  EmptyAssigneePolicy,
  AutoDecisionProvider,
  AssigneeResolver,
} from './engine/engine.js';
export {
  type TaskExecutor,
  type EngineActor,
  type EngineResult,
  type ActionViews,
  type SeatOperations,
  type TaskActionHandler,
  type ApprovalKernel,
  type AssigneeResolver,
  type AutoDecisionProvider,
  type EmptyAssigneePolicy,
  fail,
  jsonValue,
  modelText,
  visibleTitle,
  requestDigest,
} from './engine/engine.js';
export type { FlowModel } from './compiler/index.js';
export { resolveApprovalScope } from './engine/people.js';
export { nodeAfter } from './engine/flow.js';

export * from './extension-queries.js';
export { chunked } from './batches.js';

export type { LockRunner } from './lock.js';
export { userRefs } from './documents/users.js';

export { activePersonFilter, activeUserIds } from './engine/people.js';
export { OPEN_TASK_STATUSES, sameId } from './engine/rows.js';
export type { ApprovalLifecycleTypes } from './documents/lifecycle.js';
export {
  HOOK_RECEIPTS,
  HookDataError,
  hookRestriction,
  externalConnection,
  hookDataReason,
  writeMethods,
  readMethods,
  requireHookReceipts,
  repositoryPolicy,
  runRepository,
  validateRepositoryWrite,
} from './code/hook-data.js';
export {
  DEFAULT_UI_PACKAGES,
  findPackage,
  isDevelopment,
  resolveApprovalsConfig,
  approvalVariable,
  type ApprovalsConfig,
  type ApprovalsConfigInput,
} from './settings/config.js';
export { contentHash, TEST_FILE, versionFiles } from './definitions/env.js';
export {
  type FileMeta,
  fileChanges,
  fileHash,
} from './definitions/version-files.js';
export {
  assertVersionPath,
  ApprovalManagement,
} from './definitions/management.js';

export {
  runPackageTests,
  type TestReport,
  type RunTestsOptions,
} from './package-tests/runner.js';

export { administrators, documentPath } from './notifications/index.js';
export {
  configuredNoticeChannels,
  loadNotificationPlatform,
} from './notifications/register.js';

export { USER_COLLECTION, lifecycleDefinitionName } from '../shared/names.js';
export { approvalNoticeKind } from '../shared/notifications/templates.js';

export type {
  ApprovalFunctions,
  ApprovalDeliveryHandler,
} from './code/functions.js';
export type { ApprovalActions } from './engine/actions.js';
export type { ApprovalEngine } from './engine/engine.js';
export type { ApprovalDefinitionsService } from './definitions/service.js';
export type { ApprovalViews } from './documents/views.js';
export {
  findApprovalDirectories,
  readApprovalPackage,
} from './definitions/directory.js';

export { checkApprovalPackageFully } from './code/check.js';
export type { ApprovalPackage } from './definitions/check.js';

export { ApprovalFlowsError } from './errors.js';
export type { ApprovalProblem } from '../shared/definition/problems.js';

export { invalidPath } from './definitions/management.js';
export { notFound } from './definitions/management.js';

export { type StoredVersion } from './definitions/management.js';
export { type ManagementActor } from './definitions/management.js';
export type { Viewer } from './documents/views.js';
export type { RunRow, TaskRow } from './engine/rows.js';
export { isHookFile, hookManifest, isHooksLibFile } from './code/hooks.js';
export { extensionHookActions } from './code/hook-metadata.js';
export type { HookProbe } from './code/hook-probe.js';
export { type ExtensionHookActions } from '../shared/hook-manifest.js';

export { importCollectionFields } from './definitions/import-fields.js';

export { COLLECTIONS, flowLockName } from '../shared/names.js';
export {
  flowNodes,
  nodeNames,
  parse,
  textOf,
} from './definitions/version-labels.js';
export { compileVersion, FlowCompileError } from './compiler/compile.js';
export { type StoredEnv } from './compiler/model.js';
export { localizedNodeName } from './engine/engine.js';

export { approvalKeyError } from './definitions/check.js';
export { normalizeEnv, envDifferences } from './definitions/version-files.js';
export { definitionHash, versionEnv } from './definitions/env.js';
export { appliedDelivery, revertedPaths } from './definitions/deliveries.js';
export {
  lockFlow,
  type FlowRow,
  type VersionRow,
} from './definitions/service.js';

export type { ApprovalDocuments } from './documents/service.js';

export { readZip, writeZip, type ZipEntry } from './definitions/zip.js';

// Deprecated: kept until extensions have moved to the exports named below, then removed together.
export {
  /** @deprecated Import it from `@nocobase/app-plugin-approvals/definition`. */
  APPROVAL_KEY_PATTERN,
  /** @deprecated Import it from `@nocobase/app-plugin-approvals/definition`. */
  APPROVAL_PAGE_ATTRIBUTE,
  /** @deprecated Import it from `@nocobase/app-plugin-approvals/definition`. */
  PACKAGE_NAME,
} from '../shared/names.js';
export {
  /** @deprecated Import it from `@nocobase/app-plugin-approvals/definition`. */
  type TestRunStatus,
  /** @deprecated Import it from `@nocobase/app-plugin-approvals/definition`. */
  type TestRunView,
} from '../shared/test-report.js';
export {
  /** @deprecated Import it from `@nocobase/app-plugin-approvals/definition`. */
  canonical,
} from '../shared/definition/canonical.js';
export {
  /** @deprecated Import it from `@nocobase/app-plugin-approvals/definition`. */
  type ApprovalTestSummary,
  /** @deprecated Import it from `@nocobase/app-plugin-approvals/definition`. */
  type CollectionSource,
  /** @deprecated Import it from `@nocobase/app-plugin-approvals/definition`. */
  type CreateFlowInput,
  /** @deprecated Import it from `@nocobase/app-plugin-approvals/definition`. */
  type ImportedFields,
  /** @deprecated Import it from `@nocobase/app-plugin-approvals/definition`. */
  type ApprovalDesignerOptions,
  /** @deprecated Import it from `@nocobase/app-plugin-approvals/definition`. */
  type ApprovalDiff,
  /** @deprecated Import it from `@nocobase/app-plugin-approvals/definition`. */
  type ApprovalVersionEditor,
  /** @deprecated Import it from `@nocobase/app-plugin-approvals/definition`. */
  type ApprovalFlowOverview,
  /** @deprecated Import it from `@nocobase/app-plugin-approvals/definition`. */
  type ApprovalSimulation,
  /** @deprecated Import it from `@nocobase/app-plugin-approvals/definition`. */
  type ApprovalVersionView,
  /** @deprecated Import it from `@nocobase/app-plugin-approvals/definition`. */
  type EnvPatch,
} from '../shared/management-views.js';
export {
  /** @deprecated Import it from `@nocobase/app-plugin-approvals/definition`. */
  type ApprovalUserRef,
} from '../shared/views.js';
export {
  /** @deprecated Import it from `@nocobase/app-plugin-approvals/definition`. */
  appliesToNode,
  /** @deprecated Import it from `@nocobase/app-plugin-approvals/definition`. */
  START_HOOK_PHASES,
  /** @deprecated Import it from `@nocobase/app-plugin-approvals/definition`. */
  NODE_HOOK_PHASES,
  /** @deprecated Import it from `@nocobase/app-plugin-approvals/definition`. */
  CC_HOOK_PHASES,
  /** @deprecated Import it from `@nocobase/app-plugin-approvals/definition`. */
  type HookManifestItem,
} from '../shared/hook-manifest.js';
export {
  /** @deprecated Import it from `@nocobase/app-plugin-approvals/definition`. */
  isCodeFile,
} from '../shared/definition/code-files.js';
export {
  /** @deprecated Import it from `@nocobase/app-plugin-approvals/definition`. */
  readNoticeConfig,
} from '../shared/notifications/config-files.js';
export {
  /** @deprecated Import it from `@nocobase/app-plugin-approvals/definition`. */
  availableEvents,
  /** @deprecated Import it from `@nocobase/app-plugin-approvals/definition`. */
  NOTIFICATIONS_FILE,
  /** @deprecated Import it from `@nocobase/app-plugin-approvals/definition`. */
  type EventOverrides,
} from '../shared/notifications/templates.js';
export {
  /** @deprecated Import it from `@nocobase/app-plugin-approvals/definition`. */
  nodeKeyChanges,
  /** @deprecated Import it from `@nocobase/app-plugin-approvals/definition`. */
  renamePermissionColumns,
} from '../shared/definition/node-key-changes.js';
export {
  /** @deprecated Import it from `@nocobase/app-plugin-approvals/definition`. */
  scopeValues,
} from '../shared/user-scope.js';
export {
  /** @deprecated Import it from `@nocobase/app-plugin-approvals/definition`. */
  MODEL_FILE,
  /** @deprecated Import it from `@nocobase/app-plugin-approvals/definition`. */
  parseDocumentModel,
  /** @deprecated Import it from `@nocobase/app-plugin-approvals/definition`. */
  modelFields,
  /** @deprecated Import it from `@nocobase/app-plugin-approvals/definition`. */
  newFieldPermissions,
} from '../shared/definition/model.js';
export {
  /** @deprecated Import it from `@nocobase/app-plugin-approvals/definition`. */
  type FieldPermissions,
  /** @deprecated Import it from `@nocobase/app-plugin-approvals/definition`. */
  type Flow,
  /** @deprecated Import it from `@nocobase/app-plugin-approvals/definition`. */
  type FlowNode,
} from '../shared/definition/types.js';
export {
  /** @deprecated Import it from `@nocobase/app-plugin-approvals/server/route-kit`. */
  DiffQuery,
  /** @deprecated Import it from `@nocobase/app-plugin-approvals/server/route-kit`. */
  PageQuery,
  /** @deprecated Import it from `@nocobase/app-plugin-approvals/server/route-kit`. */
  PatchEnvBody,
  /** @deprecated Import it from `@nocobase/app-plugin-approvals/server/route-kit`. */
  SimulateBody,
  /** @deprecated Import it from `@nocobase/app-plugin-approvals/server/route-kit`. */
  VersionParams,
} from './routes/management-schemas.js';
export {
  /** @deprecated Import it from `@nocobase/app-plugin-approvals/server/route-kit`. */
  KeyParams,
  /** @deprecated Import it from `@nocobase/app-plugin-approvals/server/route-kit`. */
  PeopleQuery,
} from './routes/schemas.js';
export {
  /** @deprecated Nothing outside this package uses it; it will be removed. */
  modelDisplay,
} from './documents/display.js';
export {
  /** @deprecated Nothing outside this package uses it; it will be removed. */
  approvalCollections,
  /** @deprecated Nothing outside this package uses it; it will be removed. */
  hookDataOptions,
  /** @deprecated Nothing outside this package uses it; it will be removed. */
  type HookDataOptions,
} from './code/hook-data.js';
export {
  /** @deprecated Nothing outside this package uses it; it will be removed. */
  packageHash,
} from './definitions/manifest.js';
export {
  /** @deprecated Nothing outside this package uses it; it will be removed. */
  applicationTemplates,
} from './notifications/application-templates.js';
export {
  /** @deprecated Nothing outside this package uses it; it will be removed. */
  listImportCollections,
} from './definitions/import-fields.js';
export {
  /** @deprecated Nothing outside this package uses it; it will be removed. */
  envHash,
} from './definitions/env.js';
export {
  /** @deprecated Nothing outside this package uses it; it will be removed. */
  ZipError,
} from './definitions/zip.js';
