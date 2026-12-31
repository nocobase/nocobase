import type { DatabaseConnection } from '@nocobase/db';
import type { ApprovalTestSummary } from '../../shared/management-views.js';
import type { ManagementActor } from './management/shared.js';
import type { VersionRow } from './service.js';
import type { FileMeta } from './version-files.js';

/** One write of a version's files, before it is stored. */
export interface ApprovalFilesChange {
  readonly actor: ManagementActor;
  /** The files before the write; empty for a new version. */
  readonly before: Readonly<Record<string, string>>;
  readonly files: Readonly<Record<string, string>>;
  /** The records the version already has; `null` for a new version. */
  readonly previous: FileMeta | null;
  /** The changed files, plus `env` when the people changed. */
  readonly paths: readonly string[];
  readonly now: Date;
}

/**
 * What an extension adds to approval definitions, assigned once to `ApprovalExtensionRegistry.definitionHooks`. Each
 * hook is read when it is needed, and the community behaviour applies to the ones left out.
 */
export interface ApprovalDefinitionHooks {
  /** Whether definitions can change online. Without it they change by import only. */
  readonly editable?: boolean;
  /**
   * Completes the records of who wrote each file. `meta` holds the community records; the result is stored. Called
   * after the permission and executable checks and before the saving transaction starts, so it cannot be asynchronous.
   */
  writtenFiles?(change: ApprovalFilesChange, meta: FileMeta): FileMeta;
  /**
   * The latest trial run of a version. Called for the version's detail and, during activation, after the executable
   * check and before anything is written, under the approval's lock and outside a transaction. A version counts as not
   * tried without it or when it returns nothing.
   */
  review?(
    db: DatabaseConnection,
    version: VersionRow,
  ): Promise<ApprovalTestSummary | undefined>;
  /**
   * Called once the activation has committed, before the version is returned and still under the approval's lock. It
   * is not awaited: an extension that starts work here handles its own errors.
   */
  activated?(
    key: string,
    files: Readonly<Record<string, string>>,
    versionId: string | number,
  ): void;
  /**
   * Deletes the extension's data of an approval. Awaited inside the deletion transaction, after its drafts are removed
   * and before the approval and its versions are; use `tx` for every write. Throwing rolls the whole deletion back.
   */
  removing?(tx: DatabaseConnection, key: string): Promise<void>;
}
