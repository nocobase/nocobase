import { type HookDataOptions } from '../code/hook-data.js';
import type { AuthorizationContext } from '@nocobase/app-plugin-authorization';
import { type ApplicationNoticeTemplates } from '../../shared/notifications/templates.js';
import { scopeLookup } from '../engine/assignees.js';
import { type UsesScope } from '../../shared/user-scope.js';
import type { DatabaseConnection } from '@nocobase/db';
import { type ApprovalProblem } from '../../shared/definition/problems.js';
import type { StoredEnv } from '../compiler/model.js';
import { type ApprovalUserRef } from '../documents/users.js';
import type {
  ApprovalCollectionField,
  ApprovalDesignerOptions,
  ApprovalDiff,
  ApprovalRoleOption,
  ApprovalVersionFile,
  ApprovalVersionEditor,
  ApprovalEnvView,
  ApprovalFlowListItem,
  ApprovalFlowOverview,
  ApprovalSettingsView,
  ApprovalSimulation,
  ApprovalVersionDetail,
  ApprovalVersionView,
  EnvPatch,
} from '../../shared/management-views.js';
import { type ApprovalTestSummary } from '../../shared/management-views.js';
import { type ApprovalPackage } from './check.js';
import { type FileMeta } from './version-files.js';
import { listDeliveries } from './deliveries.js';
import { type FlowRow, type VersionRow } from './service.js';
import {
  type ManagementContext,
  type ManagementActor,
  type ManagementOptions,
  type StoredVersion,
} from './management/shared.js';
import * as overviewOps from './management/overview.js';
import * as editorOps from './management/editor.js';
import * as versionsOps from './management/versions.js';
import * as settingsOps from './management/settings.js';
import * as rowsOps from './management/rows.js';

export type {
  ApprovalCollectionField,
  ApprovalDesignerOptions,
  ApprovalDiff,
  ApprovalVersionFile,
  ApprovalVersionEditor,
  ApprovalEnvView,
  ApprovalFlowListItem,
  ApprovalFlowOverview,
  ApprovalSettingsView,
  ApprovalSimulation,
  ApprovalVersionDetail,
  ApprovalVersionView,
  EnvPatch,
};

export type {
  ManagementOptions,
  ManagementActor,
  ApprovalUiCodeLike,
  StoredVersion,
} from './management/shared.js';
export {
  notFound,
  invalidPath,
  assertVersionPath,
} from './management/shared.js';

export class ApprovalManagement {
  protected readonly usesScope: UsesScope;
  protected readonly clock: () => Date;
  private readonly context: ManagementContext;

  public constructor(protected readonly options: ManagementOptions) {
    this.usesScope = scopeLookup(options.extensions?.checks());
    this.clock = options.clock ?? (() => new Date());

    // Resolve hooks on the instance at call time so designer overrides stay active.
    this.context = {
      options: this.options,
      usesScope: this.usesScope,
      clock: () => this.clock(),
      db: () => this.db(),
      editable: () => this.editable,
      selectedVersion: (...args) => this.selectedVersion(...args),
      flowRow: (...args) => this.flowRow(...args),
      versionRow: (...args) => this.versionRow(...args),
      editorView: (...args) => this.editorView(...args),
      saveVersion: (...args) => this.saveVersion(...args),
      applyEnvPatch: (...args) => this.applyEnvPatch(...args),
      writtenFiles: (...args) => this.writtenFiles(...args),
      review: (...args) => this.review(...args),
      activated: (...args) => this.activated?.(...args),
      settings: (...args) => this.settings(...args),
      version: (...args) => this.version(...args),
    };
  }

  protected db(): DatabaseConnection {
    return this.options.database.connection();
  }

  /**
   * Whether definitions can change online. The community plugin has no editor for them, so they change by import only;
   * the commercial designer, which extends this class, edits them, and permissions decide who may.
   */
  protected get editable(): boolean {
    return false;
  }

  /** Approval management's list (ui.md 5.1), filtered by category and by a search over the key and the name. */
  public list(
    locale: string | undefined,
    query: { readonly category?: string; readonly q?: string } = {},
  ): Promise<ApprovalFlowListItem[]> {
    return overviewOps.list(this.context, locale, query);
  }

  /** The fields of an approval's collection (from its draft), for field pickers, the title and the summary. */
  public fields(key: string, no?: number): Promise<ApprovalCollectionField[]> {
    return overviewOps.fields(this.context, key, no);
  }

  /** What the designer offers to pick from: the connections with their collections, and the roles. */
  public designerOptions(
    includeCollections = false,
    authorization?: AuthorizationContext,
  ): Promise<ApprovalDesignerOptions> {
    return overviewOps.designerOptions(
      this.context,
      includeCollections,
      authorization,
    );
  }

  public dataOptions(): Promise<HookDataOptions> {
    return overviewOps.dataOptions(this.context);
  }

  /** The roles a flow may name, with their titles, so read-only pages can show a role by its title. */
  public roles(): Promise<ApprovalRoleOption[]> {
    return overviewOps.roles(this.context);
  }

  /**
   * The application's templates of the built-in events, as notifications use them when no version or step sets its
   * own, so read-only pages show the text that is actually sent.
   */
  public noticeTemplates(): Promise<ApplicationNoticeTemplates> {
    return overviewOps.noticeTemplates(this.context);
  }

  public overview(key: string, locale?: string): Promise<ApprovalFlowOverview> {
    return overviewOps.overview(this.context, key, locale);
  }

  protected editorView(version: VersionRow): Promise<ApprovalVersionEditor> {
    return editorOps.editorView(this.context, version);
  }

  protected selectedVersion(
    db: DatabaseConnection,
    key: string,
    no?: number,
  ): Promise<VersionRow> {
    return rowsOps.selectedVersion(this.context, db, key, no);
  }

  public check(key: string, no?: number): Promise<readonly ApprovalProblem[]> {
    return editorOps.check(this.context, key, no);
  }

  /** Check local edits with the same personnel as a directory diff, without importing them. */
  public checkDirectory(
    pkg: ApprovalPackage,
    no?: number,
  ): Promise<ApprovalProblem[]> {
    return editorOps.checkDirectory(this.context, pkg, no);
  }

  public patchEnv(
    actor: ManagementActor,
    key: string,
    input: EnvPatch & { readonly revision: number },
    no: number,
  ): Promise<ApprovalVersionEditor> {
    return editorOps.patchEnv(this.context, actor, key, input, no);
  }

  protected saveVersion(
    actor: ManagementActor,
    version: VersionRow,
    revision: number,
    files: Record<string, string>,
    env: StoredEnv,
    resolveConflicts = false,
  ): Promise<VersionRow> {
    return editorOps.saveVersion(
      this.context,
      actor,
      version,
      revision,
      files,
      env,
      resolveConflicts,
    );
  }

  protected writtenFiles(
    actor: ManagementActor,
    _before: Readonly<Record<string, string>>,
    _files: Readonly<Record<string, string>>,
    previous: FileMeta | null,
    paths: readonly string[],
    now: Date,
  ): FileMeta {
    return { ...previous, ...this.meta(actor, paths, now) };
  }
  private meta(
    actor: ManagementActor,
    paths: readonly string[],
    now: Date,
  ): Record<string, FileMeta[string]> {
    return Object.fromEntries(
      paths.map((path) => [
        path,
        {
          updatedById: actor.id,
          ...(actor.source ? { source: actor.source } : {}),
          viaAgent: actor.viaAgent ?? false,
          at: now.toISOString(),
        },
      ]),
    );
  }

  /**
   * People's ids over `env`: each field must be an environment field its node type declares (`x-env`) for a node of
   * `files`' flow, and each id a person here (`INVALID_ARGUMENT` with `fieldViolations` otherwise).
   */
  protected applyEnvPatch(
    db: DatabaseConnection,
    files: Readonly<Record<string, string>>,
    env: StoredEnv,
    patch: EnvPatch,
  ): Promise<StoredEnv> {
    return editorOps.applyEnvPatch(this.context, db, files, env, patch);
  }

  /** Deletes an approval no document was ever submitted on (`HAS_DOCUMENTS` otherwise). */
  public remove(key: string): Promise<void> {
    return versionsOps.remove(this.context, key);
  }

  public deleteVersion(key: string, no: number): Promise<void> {
    return versionsOps.deleteVersion(this.context, key, no);
  }

  public deliveries(
    key: string,
    page: number,
    pageSize: number,
  ): ReturnType<typeof listDeliveries> {
    return versionsOps.deliveries(this.context, key, page, pageSize);
  }

  public versions(
    key: string,
    page: number,
    pageSize: number,
  ): Promise<{
    data: ApprovalVersionView[];
    meta: { total: number; page: number; pageSize: number; enabled: boolean };
  }> {
    return versionsOps.versions(this.context, key, page, pageSize);
  }

  public version(key: string, no: number): Promise<ApprovalVersionView> {
    return versionsOps.version(this.context, key, no);
  }

  protected async review(
    _db: DatabaseConnection,
    _version: VersionRow,
  ): Promise<ApprovalTestSummary | undefined> {
    return undefined;
  }

  public versionDetail(
    key: string,
    no: number,
  ): Promise<ApprovalVersionDetail> {
    return versionsOps.versionDetail(this.context, key, no);
  }

  protected activated?(
    key: string,
    files: Readonly<Record<string, string>>,
    id: string | number,
  ): void;
  /** Activates a version after validating its people and revision. */
  public activate(
    actor: ManagementActor,
    key: string,
    no: number,
    expectedRevision: number,
    enableFlow = true,
    reviewedTest?: string,
  ): Promise<ApprovalVersionView> {
    return versionsOps.activate(
      this.context,
      actor,
      key,
      no,
      expectedRevision,
      enableFlow,
      reviewedTest,
    );
  }

  // Settings and initiators.

  public settings(key: string): Promise<ApprovalSettingsView> {
    return settingsOps.settings(this.context, key);
  }

  /** Enables or disables an approval at `revision`; enabling validates the current version. */
  public patchSettings(
    actor: ManagementActor,
    key: string,
    input: {
      readonly revision: number;
      readonly enabled: boolean;
      readonly currentVersionId?: string | undefined;
    },
  ): Promise<ApprovalSettingsView> {
    return settingsOps.patchSettings(this.context, actor, key, input);
  }

  /**
   * Who can start the approval now by its current version, or by the draft: the members of its initiator roles and
   * its specific initiators, active people only, ordered by id.
   */
  public initiators(
    key: string,
    from: 'current' | number,
    page: number,
    pageSize: number,
  ): Promise<{
    data: ApprovalUserRef[];
    meta: { total: number; page: number; pageSize: number };
  }> {
    return settingsOps.initiators(this.context, key, from, page, pageSize);
  }

  protected flowRow(db: DatabaseConnection, key: string): Promise<FlowRow> {
    return rowsOps.flowRow(db, key);
  }

  protected versionRow(
    db: DatabaseConnection,
    key: string,
    no: number,
  ): Promise<StoredVersion> {
    return rowsOps.versionRow(db, key, no);
  }
}
