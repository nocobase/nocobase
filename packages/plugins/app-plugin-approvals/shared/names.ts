/**
 * Every global name the plugin owns starts with `approvalFlow` / `approvalFlows`, so it never meets the deprecated
 * `@nocobase/app-plugin-approval` and `@nocobase/app-plugin-task-center` installed in the same application
 * (`docs/approval/spec/data-model.md` section 9).
 */

/** The package name; also the namespace of the plugin's wording. */
export const PACKAGE_NAME = '@nocobase/app-plugin-approvals' as const;

/** The plugin's collections (`docs/approval/spec/data-model.md` section 2). */
export const COLLECTIONS = {
  flows: 'approvalFlows',
  deliveries: 'approvalFlowDeliveries',
  versions: 'approvalFlowVersions',
  settings: 'approvalFlowSettings',
  noticeTemplates: 'approvalFlowNoticeTemplates',
  documents: 'approvalFlowDocuments',
  attachments: 'approvalFlowAttachments',
  runs: 'approvalFlowRuns',
  nodeRuns: 'approvalFlowNodeRuns',
  tasks: 'approvalFlowTasks',
  events: 'approvalFlowEvents',
  requests: 'approvalFlowRequests',
  transitions: 'approvalFlowTransitions',
  effectRuns: 'approvalFlowEffectRuns',
  numberCounters: 'approvalFlowNumberCounters',
} as const;

/** The one lifecycle every document runs on (`docs/approval/spec/architecture.md` section 3.1). */
export const DOCUMENT_LIFECYCLE = 'approvalFlows:document' as const;

/** The lock publishing, importing and activating one approval take (`versioning.md` section 9). */
export function flowLockName(key: string): string {
  return `approvalFlows:${key}`;
}

export const VERSION_TOPIC = 'approval-flows:versions';
export interface VersionChange {
  readonly kind: 'created' | 'updated' | 'activated' | 'frozen' | 'deleted';
  readonly key: string;
  readonly id: string;
  readonly no: number;
  readonly revision: number;
  readonly paths: readonly string[];
}

/** The page grant that opens approval management under System settings. */
export const SETTINGS_APPROVALS_PAGE_ID = 'settings.approvals' as const;

/** The check that opens it, such as for a route's `authz`; its resource and action make the grant a seed gives. */
export const SETTINGS_APPROVALS_PAGE: {
  readonly resource: {
    readonly type: 'page';
    readonly id: typeof SETTINGS_APPROVALS_PAGE_ID;
  };
  readonly action: 'access';
} = {
  resource: { type: 'page', id: SETTINGS_APPROVALS_PAGE_ID },
  action: 'access',
};

/** The pages a role is granted. The todo center has none: it needs only sign-in. */
export const PAGES: readonly [typeof SETTINGS_APPROVALS_PAGE_ID] = [
  SETTINGS_APPROVALS_PAGE_ID,
];

export type Page = (typeof PAGES)[number];

/** The permission set the authorization plugin gives every person. */
export const MEMBER_SET = 'member';

/** The header action that opens the todo center (`ui.md` section 2). */
export const HEADER_ACTION = 'approval-flows-todo';

/** An approval key: the directory name of an approval (`package.md` section 2). */
export const APPROVAL_KEY_PATTERN: RegExp = /^[a-z][a-z0-9_-]{0,63}$/;

/** The version of the document lifecycle definition this release registers. */
export const LIFECYCLE_VERSION = 1;

/** The name of one version of the document lifecycle, written to `lifecycle` on each document. */
export function lifecycleDefinitionName(
  version: number = LIFECYCLE_VERSION,
): string {
  return `${DOCUMENT_LIFECYCLE}:v${version}`;
}

/** The users collection of `@nocobase/app-plugin-authentication`: applicants, assignees and environment people. */
export const USER_COLLECTION = 'user';

/**
 * The attribute of the element an approval's own page renders in. Its compiled styles are scoped to it
 * (`[data-approval-page]`), so a utility a page merely mentions never styles the rest of the application.
 */
export const APPROVAL_PAGE_ATTRIBUTE = 'data-approval-page' as const;
