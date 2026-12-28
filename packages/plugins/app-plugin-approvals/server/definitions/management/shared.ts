import type { AuthorizationContext } from '@nocobase/app-plugin-authorization';
import { type UsesScope } from '../../../shared/user-scope.js';
import type { DatabaseManager } from '@nocobase/db';
import type { LockRunner } from '../../lock.js';
import { type ApprovalEngine } from '../../engine/engine.js';
import type { ApprovalPeopleDirectory } from '../../engine/people.js';
import type {
  ApprovalDesignerOptions,
  ApprovalEnvironment,
} from '../../../shared/management-views.js';
import { ApprovalFlowsError } from '../../errors.js';
import { type ApprovalCheckContext } from '../check.js';
import { ENV_FILE } from '../env.js';
import {
  type ApprovalDefinitionsService,
  type VersionRow,
  type VersionSource,
  type VersionState,
} from '../service.js';
import type { ApprovalManagement } from '../management.js';

export interface ApprovalUiCodeLike {
  readonly available: boolean;
  build(
    key: string,
    files: Readonly<Record<string, string>>,
  ): Promise<{
    readonly hash: string;
    readonly pages: Record<string, string>;
    readonly css?: string;
  }>;
  page(
    key: string,
    files: Readonly<Record<string, string>>,
    node: string,
  ): Promise<import('../../../shared/views.js').ApprovalPageAssets | null>;
  problems(
    key: string,
    files: Readonly<Record<string, string>>,
  ): Promise<
    readonly import('../../../shared/definition/problems.js').ApprovalProblem[]
  >;
  imports(): readonly string[] | Promise<readonly string[]>;
  uiHash?(files: Readonly<Record<string, string>>): string | null;
  compileProblems?(error: unknown): readonly {
    readonly file?: string;
    readonly line?: number;
    readonly message: string;
  }[];
  explainPageProblem?(message: string): { readonly message: string };
}

/** Who changes something, with what they may do beyond the route's own action. */
export interface ManagementActor {
  readonly authorization?: AuthorizationContext | undefined;
  readonly canConfigure?: boolean;
  readonly id: string;
  /** May write interface code, as an extension decides (`ApprovalExtensionRegistry.canCode`). */
  readonly canCode: boolean;
  readonly canActivate?: boolean;
  readonly source?: 'cli';
  /** Acts through an agent's credential (agent.md section 6.1), decided by the credential. */
  readonly viaAgent?: boolean;
  readonly locale?: string;
}

/** A text file of an approval package: relative, `/`-separated, no dot segments. */
const FILE_PATH =
  /^(?:[A-Za-z0-9_][A-Za-z0-9._-]*\/)*[A-Za-z0-9_][A-Za-z0-9._-]*\.(?:json|ts|tsx|css|md)$/;
const FILE_PATH_MAX = 200;

/** How many members of a role the designer options name; the rest are counted. */
export const ROLE_MEMBERS_SHOWN = 5;

export const IN_FLIGHT = ['running', 'returned'] as const;

export interface ManagementOptions extends Pick<
  import('../../engine/types.js').EngineOptions,
  'deleteAttachment' | 'logger'
> {
  readonly noticeDocumentUrl?: () => string | undefined;
  readonly noticeChannelDisplays?: () => ApprovalDesignerOptions['noticeChannelDisplays'];
  readonly functions?: import('../../code/functions.js').ApprovalFunctions;
  readonly actions?: import('../../engine/actions.js').ApprovalActions;
  readonly noticeExtensions?: () => ApprovalDesignerOptions['noticeExtensions'];
  readonly database: DatabaseManager;
  readonly definitions: ApprovalDefinitionsService;
  readonly lock: LockRunner;
  readonly people: ApprovalPeopleDirectory;
  readonly checkContext: () => Promise<ApprovalCheckContext>;
  readonly config: ApprovalEnvironment & {
    readonly connections?: readonly string[];
    readonly defaultLocale?: string;
  };
  /** The roles (permission sets) a flow may name; none when the application has no authorization. */
  readonly roleMembers?: () => Promise<ReadonlyMap<string, readonly string[]>>;
  readonly roles?: () => Promise<ApprovalDesignerOptions['roles']>;
  /** Runs a draft's path for the designer's simulation (ui.md 5.14). */
  readonly engine?: () => ApprovalEngine;
  /** Compiles interface code: checked with the draft, built ahead when a version becomes current. */
  readonly uiCode?: () => ApprovalUiCodeLike;
  readonly clock?: () => Date;
  readonly extensions?: import('../../spi.js').ApprovalExtensionRegistry;
}

export const VERSION_SUMMARY_FIELDS = [
  'id',
  'key',
  'no',
  'hash',
  'source',
  'state',
  'authorId',
  'message',
  'origin',
  'createdAt',
  'parentId',
  'revision',
  'firstUsedAt',
  'needsPeople',
] as const;

export interface StoredVersion {
  readonly publishTest?: VersionRow['publishTest'];
  readonly needsPeople: boolean;
  readonly revision: number;
  readonly firstUsedAt: Date | string | null;
  readonly id: string | number;
  readonly key: string;
  readonly no: number;
  readonly hash: string;
  readonly source: VersionSource;
  readonly state: VersionState;
  readonly authorId: string | null;
  readonly viaAgent?: boolean;
  readonly message: string | null;
  readonly origin?: Record<string, unknown> | null;
  readonly createdAt: Date | string;
  readonly parentId: string | number | null;
}

export const iso = (value: Date | string | null | undefined): string | null =>
  value === null || value === undefined ? null : new Date(value).toISOString();

export function notFound(key: string): ApprovalFlowsError {
  return new ApprovalFlowsError(
    'APPROVAL_FLOW_NOT_FOUND',
    `There is no approval "${key}".`,
    { key },
  );
}

export function draftChanged(
  key: string,
  revision: number,
): ApprovalFlowsError {
  return new ApprovalFlowsError(
    'DRAFT_CHANGED',
    `The draft of approval "${key}" changed meanwhile: reload it.`,
    { key, revision },
  );
}

export function invalidPath(path: string, reason: string): ApprovalFlowsError {
  return new ApprovalFlowsError('INVALID_ARGUMENT', reason, {
    fieldViolations: [{ field: `files.${path}`, description: reason }],
  });
}

/** Refuses a path a draft cannot hold as a file. */
export function assertVersionPath(path: string): void {
  if (path.length > FILE_PATH_MAX || !FILE_PATH.test(path))
    throw invalidPath(
      path,
      `"${path}" is not a text file path of an approval package.`,
    );
  if (ENV_FILE.test(path))
    throw invalidPath(
      path,
      'The people of this environment are not a file here: change them with PATCH …/draft/env.',
    );
}

export interface ManagementContext {
  readonly options: ManagementOptions;
  readonly usesScope: UsesScope;
  readonly clock: () => Date;
  readonly db: ApprovalManagement['db'];
  readonly editable: () => ApprovalManagement['editable'];
  readonly selectedVersion: ApprovalManagement['selectedVersion'];
  readonly flowRow: ApprovalManagement['flowRow'];
  readonly versionRow: ApprovalManagement['versionRow'];
  readonly editorView: ApprovalManagement['editorView'];
  readonly saveVersion: ApprovalManagement['saveVersion'];
  readonly applyEnvPatch: ApprovalManagement['applyEnvPatch'];
  readonly writtenFiles: ApprovalManagement['writtenFiles'];
  readonly review: ApprovalManagement['review'];
  readonly activated: ApprovalManagement['activated'];
  readonly settings: ApprovalManagement['settings'];
  readonly version: ApprovalManagement['version'];
}
