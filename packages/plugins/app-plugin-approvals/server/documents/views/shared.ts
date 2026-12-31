import type { DatabaseConnection, DatabaseManager } from '@nocobase/db';
import type { ApprovalPersonFields } from '../../../shared/definition.js';
import type {
  ApprovalPageAssets,
  RevisionCause,
} from '../../../shared/views.js';
import type { FlowModel } from '../../compiler/index.js';
import type { FlowRow } from '../../definitions/service.js';
import type { ApprovalEngine } from '../../engine/engine.js';
import type { RunRow, TaskRow } from '../../engine/rows.js';
import { ApprovalFlowsError } from '../../errors.js';
import type { DocumentFields, DocumentState } from '../lifecycle.js';
import type { ApprovalUserRef } from '../users.js';

export interface ApprovalUiCodeAssetsLike {
  readonly available: boolean;
  page(
    key: string,
    files: ReadonlyMap<string, string>,
    node: string,
  ): Promise<ApprovalPageAssets | null>;
}

export type Id = string | number;
export type Row = Record<string, unknown>;
export type ListDocument = Pick<DocumentFields, 'id' | 'refKey'> & {
  values: Row;
};
export type ListDraft = Pick<
  DocumentFields,
  | 'id'
  | 'refKey'
  | 'documentNo'
  | 'approvalKey'
  | 'title'
  | 'localizedTitles'
  | 'applicantId'
  | 'status'
  | 'runId'
  | 'pluginSource'
>;

export const LIST_RUN_FIELDS = [
  'id',
  'approvalKey',
  'versionId',
  'documentId',
  'latest',
  'initiatorId',
  'status',
  'revisionCause',
  'currentNodeKey',
  'documentNo',
  'title',
  'localizedTitles',
  'startedAt',
  'endedAt',
] as const;
export type ListRun = Pick<RunRow, (typeof LIST_RUN_FIELDS)[number]>;

/** Who is looking, with the business actions the route found they hold. */
export interface Viewer {
  readonly authorization?:
    | import('@nocobase/app-plugin-authorization').AuthorizationContext
    | undefined;
  readonly id: string;
  /** A scoped key may only use business actions, never the holder’s participation. */
  readonly scopedKey?: boolean;
  /** `approvalFlows.documents/view`. */
  readonly canView?: boolean;
  /** `approvalFlows.documents/manage`. */
  readonly canManage?: boolean;
  /** Whether the caller signed in themselves; read only for a running document's personal actions. */
  readonly personalSession?: () => Promise<boolean>;
  /** Whether an agent acts for this person, which the history of the document records. */
  readonly viaAgent?: boolean;
  readonly locale?: string;
  readonly timeZone?: string | undefined;
}

export const ACTED: readonly string[] = [
  'approved',
  'rejected',
  'returned',
  'done',
  'transferred',
];

/** Choose the applicant grant before unioning independent task and administrator grants (api.md 2.4). */
export function applicantColumns(
  model: FlowModel,
  status: DocumentState,
): string[] {
  if (status === 'returned') return ['resubmit'];
  if (status === 'draft') return ['start'];
  const columns = ['start'];
  for (const place of model.places.values())
    if (place.node.type === 'cc') columns.push(place.node.key);
  return columns;
}

/** A run in flight: someone still has to act on it. */
export const LIVE_RUN_STATUSES: ReadonlySet<string> = new Set([
  'running',
  'returned',
]);
export const LIVE_RUN_STATUS_LIST: readonly string[] = ['running', 'returned'];

/** Why a returned run is back with its applicant, for its views; a run returned before this was recorded is a return. */
export function revisionCauseOf(
  run: Pick<RunRow, 'status' | 'revisionCause'> | undefined,
): { revisionCause?: RevisionCause } {
  return run?.status === 'returned'
    ? { revisionCause: run.revisionCause ?? 'return' }
    : {};
}
const MAX_BIGINT = 9223372036854775807n;

type UserDisplayField = 'nickname' | 'name' | 'username';

export type InitiatorSearch =
  | { readonly mode: 'none' }
  | { readonly mode: 'ids'; readonly ids: readonly string[] }
  | { readonly mode: 'subquery'; readonly fields: readonly UserDisplayField[] };

export interface RunQueryScope {
  readonly viewerId: string;
  readonly mine: boolean;
  readonly approvalKey?: string;
  readonly versionNo?: number;
  readonly versionIds?: readonly Id[];
  readonly versionSubquery: boolean;
  readonly hiddenTitles: readonly Id[];
  readonly trimmedQ: string;
  readonly documentIdSearch?: string;
  readonly initiatorSearch: InitiatorSearch;
}

/** A document's number as it is typed, or copied with the `#` the pages show before it. */
export function parseDocumentIdSearch(value: string): string | undefined {
  const digits = /^#?(\d{1,19})$/.exec(value)?.[1];
  if (!digits) return undefined;
  try {
    const parsed = BigInt(digits);
    return parsed > 0n && parsed <= MAX_BIGINT ? digits : undefined;
  } catch {
    return undefined;
  }
}

export function bigIntParam(id: Id): number | string {
  if (typeof id === 'number') return id;
  const numeric = Number(id);
  return Number.isSafeInteger(numeric) && String(numeric) === id ? numeric : id;
}

export const iso = (value: Date | string | null | undefined): string | null =>
  value === null || value === undefined ? null : new Date(value).toISOString();

export const idOf = (value: Id | null | undefined): string | undefined =>
  value === null || value === undefined ? undefined : String(value);

export function fail(
  code: ConstructorParameters<typeof ApprovalFlowsError>[0],
  message: string,
  details: Record<string, unknown> = {},
): never {
  throw new ApprovalFlowsError(code, message, details);
}

export function encodeToken(id: string): string {
  return Buffer.from(JSON.stringify({ id }), 'utf8').toString('base64url');
}

export function decodeToken(token: string | undefined): string | undefined {
  if (!token) return undefined;
  try {
    const value = JSON.parse(
      Buffer.from(token, 'base64url').toString('utf8'),
    ) as { id?: unknown };
    if (typeof value.id === 'string' && /^\d+$/.test(value.id)) return value.id;
  } catch {
    // Reported below.
  }
  fail('INVALID_ARGUMENT', 'The page token is not valid.', {
    fieldViolations: [{ field: 'pageToken', description: 'Not a page token.' }],
  });
}

export interface ApprovalViewsOptions {
  readonly defaultLocale?: string;
  readonly database: DatabaseManager;
  readonly engine: ApprovalEngine;
  readonly definitions: {
    models(ids: readonly Id[]): Promise<Map<string, FlowModel>>;
    hiddenTitleVersions(key?: string): Promise<Id[]>;
    model(versionId: Id, connection?: DatabaseConnection): Promise<FlowModel>;
    versionFor(key: string, initiator?: string): Promise<FlowModel | undefined>;
    flow(key: string): Promise<FlowRow | undefined>;
  };
  /** The versions' interface code; without it every node uses the default form. */
  readonly uiCode?: ApprovalUiCodeAssetsLike;
  /** The roles (permission set keys) each person holds besides the built-in member set. */
  readonly rolesOf?: (
    ids: readonly string[],
  ) => Promise<ReadonlyMap<string, readonly string[]>>;
  readonly extensions?: import('../../spi.js').ApprovalExtensionRegistry;
}

/** A person found by a people lookup. */
export interface ApprovalPerson extends ApprovalUserRef, ApprovalPersonFields {
  readonly username?: string;
  readonly email?: string;
  readonly roles?: readonly string[];
  readonly ambiguous?: true;
  readonly disabled?: true;
}

/** `wang.wei@example.com` becomes `w***@example.com`: enough to tell two people apart, not to write to them. */
export function maskEmail(email: string): string {
  const at = email.lastIndexOf('@');
  if (at < 1) return '***';
  return `${email[0]}***${email.slice(at)}`;
}

/** What one person is to one document. */
export interface Identity {
  readonly applicant: boolean;
  readonly tasks: readonly TaskRow[];
  readonly admin: boolean;
}

/** ESCAPE '!' leaves backslashes literal. SQL Server also recognizes bracket patterns. */
export function containsPattern(db: DatabaseConnection, text: string): string {
  return (
    '%' +
    text.replace(db.dialect === 'mssql' ? /[!%_[]/gu : /[!%_]/gu, '!$&') +
    '%'
  );
}
