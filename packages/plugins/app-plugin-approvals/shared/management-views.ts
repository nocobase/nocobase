import type { UserScopeCondition } from './user-scope.js';
/**
 * The views approval management answers with (`docs/approval/spec/api.md` section 6), shared by the server, which
 * produces them, and the designer pages, which read them.
 */
import type {
  DocumentFieldModel,
  SnapshotColumn,
} from './definition/field-model.js';
import type { FieldFacts } from './field-display.js';
import type { HookManifest } from './hook-manifest.js';
import type { ApprovalProblem } from './definition/problems.js';
import type { ApprovalPathStepView, ApprovalUserRef } from './views.js';

export type VersionSource =
  'design' | 'copy' | 'publish' | 'import' | 'rollback' | 'package' | 'env';
export type VersionState = 'ready' | 'pendingActivation';

/** The latest online run for the exact files under review (test.publish). */
export interface ApprovalTestSummary {
  readonly runId: string | null;
  readonly status:
    'notRun' | 'stale' | 'running' | 'finished' | 'cancelled' | 'error';
  readonly revision: number;
  /** Absent on summaries archived before runs tracked revisions. */
  readonly testedRevision?: number;
  readonly notRun?: number;
  readonly passed: number;
  readonly failed: number;
  readonly incomplete: boolean;
}

export function testReviewKey(test: ApprovalTestSummary): string {
  return [
    test.runId,
    test.status,
    test.passed,
    test.failed,
    test.incomplete,
  ].join('/');
}

export interface ApprovalVersionView {
  readonly publishTest?: ApprovalTestSummary | null;
  readonly revision: number;
  readonly firstUsedAt: string | null;
  readonly frozen: boolean;
  readonly referenced: boolean;
  readonly id: string;
  readonly no: number;
  readonly hash: string;
  readonly source: VersionSource;
  readonly state: VersionState;
  readonly current: boolean;
  readonly author: ApprovalUserRef | null;
  readonly viaAgent: boolean;
  readonly message: string | null;
  /** Where an imported version came from: the build's commit, or the package's file. */
  readonly origin: Readonly<Record<string, unknown>> | null;
  readonly createdAt: string;
  /** Running and returned documents locked to this version. */
  readonly inFlight: number;
  /** The version this copy was made from, while both have the same definition: only the people can differ. */
  readonly sameDefinitionAs?: number;
}

export interface ApprovalVersionDetail extends ApprovalVersionView {
  readonly filePaths: readonly string[];
  readonly dataAccess: readonly import('./definition/access.js').HookAccess[];
  /** The events this version defines, as its hook files declare them. */
  readonly hookManifest?: HookManifest;
  readonly latestTest: ApprovalTestSummary;
  readonly files: Readonly<Record<string, string>>;
  readonly env: ApprovalEnvView;
  /** Required people the version still misses, which keep it from being activated. */
  readonly missing: readonly { nodeKey: string; field: string }[];
  /**
   * `start` and the keys of the nodes whose people were carried over from the previous definition while flow.json
   * changed their defaults since: worth a look, because this environment still replaces them.
   */
  readonly defaultsUpdated: readonly string[];
  /**
   * `start` and the keys of the nodes whose people name something this environment does not have, such as a department,
   * which keeps the version from being activated. Empty for a version whose people can no longer change.
   */
  readonly unavailablePeople: readonly string[];
}

/**
 * The people of the start or of a node in this environment. `initiators`, `assignee` and `to` are the conditions that
 * replace the defaults of flow.json; every other field, such as `users`, is a list of people.
 */
export interface ApprovalEnvFieldsView {
  readonly users?: readonly ApprovalUserRef[];
  readonly initiators?: readonly UserScopeCondition[];
  readonly assignee?: readonly UserScopeCondition[];
  readonly to?: readonly UserScopeCondition[];
  readonly [list: string]:
    readonly ApprovalUserRef[] | readonly UserScopeCondition[] | undefined;
}

/** Environment values with the people's names: `start` and each node key to its fields. */
export interface ApprovalEnvView {
  /** The people the conditions name by id. */
  readonly scopePeople?: readonly ApprovalUserRef[];
  readonly start?: ApprovalEnvFieldsView;
  readonly nodes: Readonly<Record<string, ApprovalEnvFieldsView>>;
}

export interface ApprovalFlowOverview {
  /** Revision for settings updates, independent of the selected version's revision. */
  readonly settingsRevision: number;
  readonly key: string;
  readonly name: string;
  /** Whether applicants may start new documents on the current version. */
  readonly enabled: boolean;
  /** The last selected version, initially V1. Disabling preserves it. */
  readonly currentVersion: ApprovalVersionView;
  /** All other versions, newest first. */
  readonly otherVersions: readonly ApprovalVersionView[];
  /** A version waiting for activation still misses required people, so it cannot be activated until they are set. */
  readonly missingPeople: boolean;
  readonly missingPeopleVersion?: number | undefined;
  readonly uiBroken: unknown;
  /** Running and returned documents of every version. */
  readonly inFlight: number;
  /** The zone the dates in document numbers are worked out in (`approvals.timeZone`). */
  readonly timeZone?: string;
  /** Whether the collection can still change: no version was activated yet. */
}

/** A row of approval management's list (ui.md 5.1): the overview with its card and who can start it. */
export interface ApprovalFlowListItem extends ApprovalFlowOverview {
  readonly icon: string;
  readonly category: string;
  readonly description?: string;
  /** Who can start it, by the current version (the draft before the first one): roles and people. */
  readonly initiators: {
    readonly allUsers?: boolean;
    readonly conditionTypes?: readonly string[];
    readonly roles: readonly string[];
    readonly users: readonly ApprovalUserRef[];
  };
}

/** A business collection whose structure can be copied into an approval. */
export interface CollectionSource {
  readonly connection?: string | undefined;
  readonly collection: string;
  readonly title?: string | undefined;
}

export interface ApprovalFunctionView {
  readonly delivery?: 'sync' | 'async' | 'both';
  readonly timeoutMs?: number;
  readonly name: string;
  readonly title: string;
  readonly readOnly: boolean;
  readonly deprecated?: boolean;
  readonly args: Readonly<Record<string, unknown>>;
  readonly result: Readonly<Record<string, unknown>>;
}

export const IMPORT_NOTICE_CODES = [
  'unavailableTarget',
  'unsupportedKey',
  'systemColumn',
  'chooseKey',
  'confirmSnapshot',
  'optionLabels',
  'nameInferred',
  'useFile',
  'unsupportedType',
  'nativeReadOnly',
  'renamed',
  'defaultOmitted',
] as const;

export interface ImportNotice {
  readonly column: string;
  readonly field: string;
  readonly code: (typeof IMPORT_NOTICE_CODES)[number];
  readonly nativeType?: string;
  readonly storageType?: string;
}

export interface ImportTarget {
  readonly keys: readonly string[];
  readonly columns: readonly SnapshotColumn[];
}

export interface ImportedFields extends ImportTarget {
  readonly model: DocumentFieldModel;
  readonly targetKey?: string;
  readonly compositeKey: boolean;
  readonly notices: readonly ImportNotice[];
  readonly sourceOrder?: readonly string[];
  readonly sourceFields?:
    | Readonly<
        Record<
          string,
          {
            readonly name: string;
            readonly type: string;
            readonly basis: 'schema' | 'name' | 'type' | 'foreignKey';
          }
        >
      >
    | undefined;
  readonly targets: readonly (ImportTarget & { readonly collection: string })[];
  readonly locale: string;
  readonly messages: Readonly<Record<string, string>>;
}

export interface CreateFlowInput {
  readonly key: string;
  readonly name: string;
  readonly icon?: string | undefined;
  readonly category?: string | undefined;
  readonly description?: string | undefined;
  readonly fromCollection?: CollectionSource | undefined;
}

/** The configured provider for a notification family and its display label, when declared. */
export interface NoticeChannelDisplay {
  readonly type: string;
  readonly label?:
    import('./notifications/templates.js').NoticeLabel | undefined;
}

/** A role a flow may name, with its title. */
export interface ApprovalRoleOption {
  readonly key: string;
  readonly title?: string | { key: string; ns: string };
}

/** The roles, notification settings and optional import sources a designer can use. */
export interface ApprovalDesignerOptions {
  /** Whether agents may create approvals and write drafts here (`approvals.agent`); the pages offer no such entry otherwise. */
  readonly agent?: boolean;
  readonly noticeChannelDisplays?:
    Readonly<Record<string, NoticeChannelDisplay>> | undefined;
  readonly actionExtensions?: readonly import('./actions.js').ActionOption[];
  readonly noticeExtensions?:
    | readonly import('./notifications/templates.js').NoticeExtension[]
    | undefined;
  readonly noticeDocumentUrl?: string | undefined;
  readonly noticeTemplates?:
    | import('./notifications/templates.js').ApplicationNoticeTemplates
    | undefined;
  readonly collections?: readonly CollectionSource[];
  readonly roles: readonly {
    key: string;
    title?: string | { key: string; ns: string };
    /** Its active members now: how many, and the first few by id (ui.md 5.5, 5.10). */
    members?: { total: number; people: readonly ApprovalUserRef[] };
  }[];
}

/** One of an approval’s form fields, for the designer. */
export interface ApprovalCollectionField {
  readonly name: string;
  readonly title: string;
  readonly type: string;
  /** Structured values are excluded from scalar conditions and title variables. */
  readonly relation: boolean;
  /** Bookkeeping and form fields no new draft lists. */
  readonly system: boolean;
  /** What the field display infers from (ui.md 5.7): the schema's fallback title and help, enum values and scale. */
  readonly facts?: FieldFacts;
}

export interface ApprovalVersionFile {
  readonly path: string;
  readonly hash: string;
  readonly updatedBy: ApprovalUserRef | null;
  readonly viaAgent: boolean;
  readonly at: string | null;
}

export interface ApprovalNodeAuthor {
  readonly updatedById: string;
  readonly viaAgent: boolean;
  readonly at: string;
  readonly kind: 'added' | 'modified';
}

export interface ApprovalNodeWrite extends ApprovalNodeAuthor {
  /** The most recent write through the other source, retained across subsequent edits. */
  readonly previousSource?: ApprovalNodeAuthor;
}

export interface ApprovalEnvironment {
  readonly mode: 'development' | 'online' | 'mixed';
  readonly agent: boolean;
}

export interface ApprovalVersionEditor extends ApprovalEnvironment {
  readonly hookManifest?: HookManifest;
  readonly key: string;
  readonly version: { readonly id: string; readonly no: number };
  readonly revision: number;
  /** The content hash of the draft's files (package.md 6.3). */
  readonly hash: string;
  readonly files: Readonly<Record<string, string>>;
  readonly nodeWrites?: Readonly<Record<string, ApprovalNodeWrite>>;
  readonly fileList: readonly ApprovalVersionFile[];
  readonly env: ApprovalEnvView;
  readonly envUpdatedBy: ApprovalUserRef | null;
  readonly problems: readonly ApprovalProblem[];
  readonly editable: boolean;
  /** What a step page may import on this application (package.md 6.3); empty where it cannot compile pages. */
  readonly imports?: readonly string[];
}

export interface HookDeclarationChange {
  readonly id: string;
  readonly title: string;
  readonly before: string | null;
  readonly after: string | null;
}

export interface ApprovalDelivery {
  readonly id: string;
  readonly channel: 'startup' | 'directory' | 'zip' | 'push';
  readonly reference: string | null;
  readonly outcome:
    | 'created'
    | 'activated'
    | 'matchingCandidate'
    | 'sameAsCurrent'
    | 'unchangedDelivery'
    | 'invalid';
  readonly versionNo: number | null;
  readonly createdAt: string;
}

export interface ImportChanges {
  readonly nodeNames?: Readonly<Record<string, string>>;
  readonly flowSettings?: ApprovalDiff['settings'];
  readonly reverted?: readonly string[];
  readonly currentNo: number;
  readonly files: readonly {
    path: string;
    kind: 'added' | 'modified' | 'deleted';
  }[];
  readonly settings: readonly {
    field: string;
    before: string;
    after: string;
  }[];
}

export interface ApprovalDiff {
  readonly reverted?: readonly string[];
  /** Every node's name in the older (`before`) and newer (`after`) version, in the requested locale. */
  readonly nodeNames?: {
    readonly before: Readonly<Record<string, string>>;
    readonly after: Readonly<Record<string, string>>;
  };
  readonly hookChanges: readonly HookDeclarationChange[];
  readonly settings: readonly {
    field: string;
    before: unknown;
    after: unknown;
  }[];
  readonly notifications: readonly {
    event: string;
    nodeKey?: string;
    before: readonly string[] | null;
    after: readonly string[] | null;
  }[];
  readonly fields: readonly { name: string; kind: 'added' | 'deleted' }[];
  readonly from: number | null;
  readonly to: number;
  readonly files: readonly {
    readonly path: string;
    readonly kind: 'added' | 'deleted' | 'modified';
    /** The text of an interface code file on each side. */
    readonly before?: string;
    readonly after?: string;
  }[];
  readonly nodes: readonly {
    readonly key: string;
    readonly kind: 'added' | 'deleted' | 'modified';
    readonly type: string;
    readonly name: string;
  }[];
  readonly permissions: readonly {
    readonly field: string;
    readonly column: string;
    readonly before: string;
    readonly after: string;
  }[];
  readonly texts: readonly {
    readonly locale: string;
    readonly key: string;
    readonly before: string | null;
    readonly after: string | null;
  }[];
  readonly env: readonly {
    readonly nodeKey: string;
    readonly field: string;
    readonly before: readonly ApprovalUserRef[];
    readonly after: readonly ApprovalUserRef[];
  }[];
}

export interface ApprovalSettingsView extends ApprovalEnvironment {
  readonly key: string;
  readonly enabled: boolean;
  readonly revision: number;
  readonly updatedBy: ApprovalUserRef | null;
  readonly updatedAt: string | null;
}

/** Conditions for `initiators`, `assignee` and `to`; people's ids for every other field. */
export interface EnvFieldsPatch {
  readonly users?: readonly string[] | null;
  readonly initiators?: readonly UserScopeCondition[] | null;
  readonly assignee?: readonly UserScopeCondition[] | null;
  readonly to?: readonly UserScopeCondition[] | null;
  readonly [list: string]:
    readonly string[] | readonly UserScopeCondition[] | null | undefined;
}

/**
 * The people of this environment, as the version editor and `PATCH …/versions/{no}/env` take them. Fields left out stay
 * as they are; `null` or an empty list goes back to the defaults of flow.json.
 */
export interface EnvPatch {
  readonly start?: EnvFieldsPatch;
  readonly nodes?: Readonly<Record<string, EnvFieldsPatch>>;
  /** `start` and node keys whose current people stay although flow.json changed their defaults (`defaultsUpdated`). */
  readonly keep?: readonly string[];
}

/** A simulated submission of the draft (ui.md 5.14): the path, and whether the applicant could start it. */
export interface ApprovalSimulation {
  readonly execution?: import('./test-report.js').TestReport;
  readonly events?: readonly {
    readonly id: string;
    readonly moment: string;
    readonly nodeKey?: string;
    readonly title: string;
    readonly conditions: readonly string[];
  }[];
  readonly applicant: ApprovalUserRef | null;
  /** The draft's initiators include the applicant; when not, the approval would not be offered to them. */
  readonly initiator: boolean;
  readonly steps: readonly ApprovalPathStepView[];
}
