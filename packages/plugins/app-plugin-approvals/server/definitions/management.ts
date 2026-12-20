import {
  hookRestriction,
  hookDataOptions,
  type HookDataOptions,
} from '../code/hook-data.js';
import { listImportCollections } from './import-fields.js';
import type { AuthorizationContext } from '@nocobase/app-plugin-authorization';
import { applicationTemplates } from '../notifications/application-templates.js';
import {
  availableEvents,
  noticeEvents,
  type ApplicationNoticeTemplates,
} from '../../shared/notifications/templates.js';
import { hookDataAccess, hookManifest } from '../code/hooks.js';
import { isCodeFile } from '../../shared/definition/code-files.js';
import { envFileName } from '../settings/config.js';
import { UserScopeError } from '@nocobase/app-plugin-users/server/tokens';
import { scopeLookup } from '../engine/assignees.js';
import {
  scopeValues,
  userConditions,
  type UsesScope,
} from '../../shared/user-scope.js';
import { activePersonFilter, resolveApprovalScope } from '../engine/people.js';
import {
  MODEL_FILE,
  parseDocumentModel,
  modelFields,
} from '../../shared/definition/model.js';
import type { DatabaseConnection, DatabaseManager } from '@nocobase/db';

import {
  envFields,
  nodeType,
  START_CONFIG_SCHEMA,
} from '../../shared/definition/node-types.js';
import {
  isTestProblem,
  type ApprovalProblem,
} from '../../shared/definition/problems.js';
import type { ApprovalInfo, Flow } from '../../shared/definition/types.js';
import {
  COLLECTIONS,
  flowLockName,
  USER_COLLECTION,
} from '../../shared/names.js';
import { flowNodes, parse, textOf } from './version-labels.js';
import type { LockRunner } from '../lock.js';
import type { StoredEnv } from '../compiler/model.js';
import { userRefs, type ApprovalUserRef } from '../documents/users.js';
import { type ApprovalEngine } from '../engine/engine.js';
import type { ApprovalPeopleDirectory } from '../engine/people.js';
import type {
  ApprovalCollectionField,
  ApprovalDesignerOptions,
  ApprovalDiff,
  ApprovalRoleOption,
  ApprovalEnvironment,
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
import {
  testReviewKey,
  type ApprovalTestSummary,
} from '../../shared/management-views.js';
import { ApprovalFlowsError } from '../errors.js';
import { checkApprovalPackageFully } from '../code/check.js';
import { type ApprovalCheckContext, type ApprovalPackage } from './check.js';
import {
  normalizeEnv,
  fileChanges,
  fileHash,
  type FileMeta,
} from './version-files.js';
import {
  definitionHash,
  versionEnv,
  ENV_FILE,
  envHash,
  needsPeople,
  missingEnv,
  withStoredPeople,
  scopeProblems,
} from './env.js';
import { listDeliveries } from './deliveries.js';
import {
  type SettingsRow,
  lockFlow,
  type ApprovalDefinitionsService,
  type FlowRow,
  type VersionRow,
  type VersionSource,
  type VersionState,
} from './service.js';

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
  ): Promise<import('../../shared/views.js').ApprovalPageAssets | null>;
  problems(
    key: string,
    files: Readonly<Record<string, string>>,
  ): Promise<
    readonly import('../../shared/definition/problems.js').ApprovalProblem[]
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
const ROLE_MEMBERS_SHOWN = 5;

const IN_FLIGHT = ['running', 'returned'] as const;

export interface ManagementOptions {
  readonly noticeDocumentUrl?: () => string | undefined;
  readonly noticeChannelDisplays?: () => ApprovalDesignerOptions['noticeChannelDisplays'];
  readonly functions?: import('../code/functions.js').ApprovalFunctions;
  readonly actions?: import('../engine/actions.js').ApprovalActions;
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
  readonly roles?: () => Promise<ApprovalDesignerOptions['roles']>;
  /** Runs a draft's path for the designer's simulation (ui.md 5.14). */
  readonly engine?: () => ApprovalEngine;
  /** Compiles interface code: checked with the draft, built ahead when a version becomes current. */
  readonly uiCode?: () => ApprovalUiCodeLike;
  readonly clock?: () => Date;
  readonly extensions?: import('../spi.js').ApprovalExtensionRegistry;
}

const VERSION_SUMMARY_FIELDS = [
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

const iso = (value: Date | string | null | undefined): string | null =>
  value === null || value === undefined ? null : new Date(value).toISOString();

export function notFound(key: string): ApprovalFlowsError {
  return new ApprovalFlowsError(
    'APPROVAL_FLOW_NOT_FOUND',
    `There is no approval "${key}".`,
    { key },
  );
}

function draftChanged(key: string, revision: number): ApprovalFlowsError {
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

export class ApprovalManagement {
  protected readonly usesScope: UsesScope;
  protected readonly clock: () => Date;
  public constructor(protected readonly options: ManagementOptions) {
    this.usesScope = scopeLookup(options.extensions?.checks());
    this.clock = options.clock ?? (() => new Date());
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
  public async list(
    locale: string | undefined,
    query: { readonly category?: string; readonly q?: string } = {},
  ): Promise<ApprovalFlowListItem[]> {
    const db = this.db();
    const flows = await db
      .repository<FlowRow>(COLLECTIONS.flows)
      .findMany({ sort: (s) => s.field('key').asc() });
    const q = query.q?.trim().toLowerCase();
    const items: ApprovalFlowListItem[] = [];
    for (const flow of flows) {
      const { overview, version } = await this.readOverview(db, flow, locale);
      const files = version.files;
      const env = version.env;
      const approval = parse<ApprovalInfo>(files['approval.json']);
      const category = textOf(files, approval?.category, locale);
      if (query.category !== undefined && category !== query.category) continue;
      if (
        q &&
        !overview.name.toLowerCase().includes(q) &&
        !flow.key.toLowerCase().includes(q)
      )
        continue;
      const start = parse<Flow>(files['flow.json'])?.start;
      const entries = userConditions(
        !start?.allUsers && Array.isArray(start?.initiators)
          ? start.initiators
          : [],
        env.start?.users ?? [],
        env.scopes?.start,
        this.usesScope,
      );
      const roles = scopeValues(entries, 'role');
      const users = scopeValues(entries, 'users');
      const conditionTypes = new Set(
        entries
          .map((entry) => entry.type)
          .filter((type) => type !== 'role' && type !== 'users'),
      );
      const refs = await userRefs(db, users);
      const description = textOf(files, approval?.description, locale);
      items.push({
        ...overview,
        icon: approval?.icon ?? 'file-check',
        category,
        ...(description ? { description } : {}),
        initiators: {
          ...(start?.allUsers ? { allUsers: true } : {}),
          ...(conditionTypes.size
            ? { conditionTypes: [...conditionTypes] }
            : {}),
          roles: [...new Set(roles)],
          users: [...new Set(users)].map(
            (id) => refs.get(id) ?? { id, nickname: id },
          ),
        },
      });
    }
    return items;
  }

  /** The fields of an approval's collection (from its draft), for field pickers, the title and the summary. */
  public async fields(
    key: string,
    no?: number,
  ): Promise<ApprovalCollectionField[]> {
    const db = this.db();
    const state = await this.selectedVersion(db, key, no);
    const model = parseDocumentModel(state.files[MODEL_FILE]);
    return modelFields(model).map((facts) => ({
      name: facts.name,
      title: facts.title ?? facts.name,
      type: facts.type,
      relation: facts.type === 'json',
      system: false,
      facts,
    }));
  }

  /** What the designer offers to pick from: the connections with their collections, and the roles. */
  public async designerOptions(
    includeCollections = false,
    authorization?: AuthorizationContext,
  ): Promise<ApprovalDesignerOptions> {
    const noticeExtensions = this.options.noticeExtensions?.() ?? [];
    const [roles, collections, noticeTemplates] = await Promise.all([
      this.rolesWithMembers(),
      includeCollections
        ? listImportCollections(this.options.database, authorization)
        : undefined,
      applicationTemplates(this.db(), availableEvents(noticeExtensions)),
    ]);
    return {
      roles,
      noticeDocumentUrl: this.options.noticeDocumentUrl?.(),
      noticeTemplates,
      actionExtensions: this.options.actions?.options() ?? [],
      noticeExtensions,
      noticeChannelDisplays: this.options.noticeChannelDisplays?.(),
      ...(collections
        ? {
            collections: collections.filter(
              ({ collection }) =>
                !hookRestriction(
                  collection,
                  this.options.extensions?.reservedHookCollections,
                ),
            ),
          }
        : {}),
      agent: this.options.config.agent,
    };
  }

  public dataOptions(): Promise<HookDataOptions> {
    return hookDataOptions(
      this.options.database,
      this.options.config.connections ?? [],
      this.options.extensions?.reservedHookCollections,
    );
  }

  /** The roles with their active members: the count and the first few, which the designer shows on its nodes. */
  private async rolesWithMembers(): Promise<ApprovalDesignerOptions['roles']> {
    const roles = (await this.options.roles?.()) ?? [];
    const db = this.db();
    return Promise.all(
      roles.map(async (role) => {
        const ids = [...(await this.options.people.usersInRole(role.key))].sort(
          (a, b) => a.length - b.length || (a < b ? -1 : a > b ? 1 : 0),
        );
        const shown = ids.slice(0, ROLE_MEMBERS_SHOWN);
        const refs = await userRefs(db, shown);
        return {
          ...role,
          members: {
            total: ids.length,
            people: shown.map((id) => refs.get(id) ?? { id, nickname: id }),
          },
        };
      }),
    );
  }

  /** The roles a flow may name, with their titles, so read-only pages can show a role by its title. */
  public async roles(): Promise<ApprovalRoleOption[]> {
    const roles = (await this.options.roles?.()) ?? [];
    return roles.map(({ key, title }) =>
      title === undefined ? { key } : { key, title },
    );
  }

  /**
   * The application's templates of the built-in events, as notifications use them when no version or step sets its
   * own, so read-only pages show the text that is actually sent.
   */
  public async noticeTemplates(): Promise<ApplicationNoticeTemplates> {
    return applicationTemplates(this.db(), noticeEvents);
  }

  public async overview(
    key: string,
    locale?: string,
  ): Promise<ApprovalFlowOverview> {
    const db = this.db();
    return (await this.readOverview(db, await this.flowRow(db, key), locale))
      .overview;
  }

  private async readOverview(
    db: DatabaseConnection,
    flow: FlowRow,
    locale?: string,
  ): Promise<{
    overview: ApprovalFlowOverview;
    version: VersionRow;
  }> {
    const key = flow.key;
    const settings = await this.settingsRow(db, key);
    const versions = await db
      .repository<StoredVersion>(COLLECTIONS.versions)
      .findMany({
        filter: { key },
        select: (s) => s.fields(...VERSION_SUMMARY_FIELDS),
        sort: (s) => s.field('no').desc(),
      });
    const counts = await this.inFlight(db, key);
    const views = await this.versionViews(db, flow, versions, counts);
    const current = views.find((view) => view.current);
    const version =
      current && (await this.options.definitions.version(current.id, db));
    if (!current || !version)
      throw new ApprovalFlowsError(
        'APPROVAL_BUSY',
        'The current approval version changed. Refresh the approval.',
        { key },
      );
    const missingPeopleVersion = versions.find(
      (v) =>
        v.needsPeople &&
        !v.firstUsedAt &&
        ((String(v.id) === current.id && !(settings?.enabled ?? false)) ||
          (v.state === 'pendingActivation' &&
            (v.source === 'import' || v.source === 'package'))),
    )?.no;
    const files = version.files;
    const approval = parse<ApprovalInfo>(files['approval.json']);
    return {
      version,
      overview: {
        key,
        name: textOf(files, approval?.name, locale) || key,
        enabled: settings?.enabled ?? false,
        currentVersion: this.needsReview(current, settings)
          ? { ...current, state: 'pendingActivation' }
          : current,
        otherVersions: views.filter((view) => !view.current),
        missingPeople: Boolean(missingPeopleVersion),
        ...(missingPeopleVersion ? { missingPeopleVersion } : {}),
        uiBroken: version.uiBroken ?? null,
        inFlight: [...counts.values()].reduce((sum, count) => sum + count, 0),
      },
    };
  }

  protected async editorView(
    version: VersionRow,
  ): Promise<ApprovalVersionEditor> {
    const db = this.db();
    const key = version.key;
    const { files } = version;
    const env = versionEnv(version, this.usesScope);
    const meta = version.fileMeta ?? {};
    const refs = await userRefs(db, [
      ...envIds(env),
      ...Object.values(meta).map((entry) => entry.updatedById),
    ]);
    return {
      key,
      mode: this.options.config.mode,
      agent: this.options.config.agent,
      version: { id: String(version.id), no: version.no },
      revision: version.revision,
      hash: version.hash,
      files,

      hookManifest: await hookManifest(new Map(Object.entries(files))),
      nodeWrites: meta['flow.json']?.nodes ?? {},
      fileList: Object.entries(files).map(([path, content]) => {
        const entry = meta[path];
        return {
          path,
          hash: fileHash(content),

          updatedBy: entry ? (refs.get(entry.updatedById) ?? null) : null,
          viaAgent: entry?.viaAgent ?? false,
          at: entry?.at ?? null,
        };
      }),
      env: envView(env, refs),

      envUpdatedBy: meta.env ? (refs.get(meta.env.updatedById) ?? null) : null,

      problems: await this.checkVersion(version),
      editable: this.editable && !version.firstUsedAt,
      imports: (await this.options.uiCode?.().imports()) ?? [],
    };
  }

  protected async selectedVersion(
    db: DatabaseConnection,
    key: string,
    no?: number,
  ): Promise<VersionRow> {
    const flow = await this.flowRow(db, key);
    const selected =
      no === undefined
        ? (flow.currentVersionId ??
          (
            await db.repository<VersionRow>(COLLECTIONS.versions).findMany({
              filter: { key },
              sort: (s) => s.field('no').desc(),
              limit: 1,
              select: (s) => s.fields('id'),
            })
          )[0]?.id)
        : (await this.versionRow(db, key, no)).id;
    const version =
      selected == null
        ? undefined
        : await this.options.definitions.version(selected, db);
    if (!version || version.key !== key)
      throw new ApprovalFlowsError(
        'VERSION_NOT_FOUND',
        'The approval version no longer exists.',
        { key, no },
      );
    return version;
  }

  public async check(
    key: string,
    no?: number,
  ): Promise<readonly ApprovalProblem[]> {
    const version = await this.selectedVersion(this.db(), key, no);
    return this.checkVersion(version);
  }

  /** Check local edits with the same personnel as a directory diff, without importing them. */
  public async checkDirectory(
    pkg: ApprovalPackage,
    no?: number,
  ): Promise<ApprovalProblem[]> {
    const version = await this.selectedVersion(this.db(), pkg.key, no);
    return this.problems(
      pkg.key,
      Object.fromEntries(pkg.files),
      versionEnv(version, this.usesScope),
      'directory',
    );
  }

  private async checkVersion(version: VersionRow): Promise<ApprovalProblem[]> {
    const problems = await this.problems(
      version.key,
      version.files,
      version.env,
    );
    if (version.legacyConflicts)
      problems.push({
        level: 'error',
        code: 'LEGACY_CONFLICTS',
        file: 'flow.json',
        message: version.legacyConflicts,
      });
    return problems;
  }

  public async patchEnv(
    actor: ManagementActor,
    key: string,
    input: EnvPatch & { readonly revision: number },
    no: number,
  ): Promise<ApprovalVersionEditor> {
    const version = await this.selectedVersion(this.db(), key, no);
    const env = await this.applyEnvPatch(
      this.db(),
      version.files,
      version.env,
      input,
    );
    return this.editorView(
      await this.saveVersion(
        actor,
        version,
        input.revision,
        version.files,
        env,
      ),
    );
  }

  private async validateExecutable(
    key: string,
    files: Readonly<Record<string, string>>,
    env: StoredEnv,
  ): Promise<void> {
    const problems = (await this.problems(key, files, env)).filter(
      (p) => p.level === 'error' && !isTestProblem(p),
    );
    if (problems.length)
      throw new ApprovalFlowsError(
        problems.every((p) => p.code === 'ENV_MISSING')
          ? 'ENV_MISSING'
          : 'DEFINITION_INVALID',
        'This approval version cannot be executed.',
        {
          key,
          problems,
          missing: problems
            .filter((p) => p.code === 'ENV_MISSING')
            .map((p) => ({ nodeKey: p.params?.node, field: p.params?.field })),
        },
      );
  }

  protected async saveVersion(
    actor: ManagementActor,
    version: VersionRow,
    revision: number,
    files: Record<string, string>,
    env: StoredEnv,
    resolveConflicts = false,
  ): Promise<VersionRow> {
    const { key, id } = version;
    if (version.firstUsedAt)
      throw new ApprovalFlowsError(
        'VERSION_FROZEN',
        'Copy the frozen version before editing.',
        { key, id },
      );
    if (version.revision !== revision)
      throw draftChanged(key, version.revision);
    const paths = Object.keys(fileChanges(version.files, files));
    if (paths.some(isCodeFile) && !actor.canCode)
      throw new ApprovalFlowsError(
        'CODE_NOT_ALLOWED',
        'Changing code requires the flows/manage permission.',
      );
    const isCurrent = (flow: FlowRow) =>
      String(flow.currentVersionId) === String(id);
    const isLive = async (conn: DatabaseConnection) => {
      const live =
        ((await this.settingsRow(conn, key))?.enabled ?? false) &&
        isCurrent(await this.flowRow(conn, key));
      if (live && actor.viaAgent)
        throw new ApprovalFlowsError(
          'VERSION_ACTIVE',
          'This version is in use. Ask whether to copy it, have the user switch versions, or have the user disable the approval.',
          { key, id, no: version.no },
        );
      return live;
    };
    const active = await isLive(this.db());
    if (active) {
      if (!actor.canActivate)
        throw new ApprovalFlowsError(
          'PERMISSION_DENIED',
          'Changing the active version requires activation permission.',
        );
      await this.validateExecutable(key, files, env);
    }
    const now = this.clock();
    if (envHash(env) !== version.envHash) paths.push('env');
    const fileMeta = this.writtenFiles(
      actor,
      version.files,
      files,
      version.fileMeta ?? null,
      paths,
      now,
    );
    const resolution =
      resolveConflicts && version.legacyConflicts
        ? {
            legacyConflicts: null,
            origin: { ...version.origin, unresolvedConflicts: false },
          }
        : {};
    const saved = {
      ...version,
      ...resolution,
      files,
      hash: definitionHash(files),
      env,
      envHash: envHash(env),
      revision: revision + 1,
      fileMeta,
      viaAgent: version.viaAgent || Boolean(actor.viaAgent),
    };
    await this.db().transaction(async (tx) => {
      await lockFlow(tx, key);
      if ((await isLive(tx)) !== active) throw draftChanged(key, revision);
      const written = await tx.repository(COLLECTIONS.versions).updateMany({
        filter: (f) =>
          f.and([
            f.string('key').eq(key),
            f.number('id').eq(id),
            f.string('state').eq(version.state),
            f.number('revision').eq(revision),
            f.date('firstUsedAt').empty(),
          ]),
        values: {
          ...(resolveConflicts && version.legacyConflicts
            ? { origin: { ...version.origin, unresolvedConflicts: false } }
            : {}),
          files: JSON.stringify(files),
          hash: saved.hash,
          needsPeople: needsPeople(files, env, this.usesScope),
          env: { ...env },
          envHash: saved.envHash,
          revision: revision + 1,
          ...(actor.source === 'cli'
            ? { origin: { ...version.origin, cli: 'push' } }
            : {}),
          updatedById: actor.id || null,
          updatedAt: now,
        },
      });
      if (written.updatedCount === 1 && this.options.extensions?.versionMeta) {
        await this.options.extensions.versionMeta.write(tx, String(id), {
          ...(resolveConflicts && version.legacyConflicts
            ? { legacyConflicts: null }
            : {}),
          uiBroken: null,
          fileMeta,
          viaAgent: saved.viaAgent,
        });
      }
      this.options.definitions.announce(
        tx,
        { ...version, revision: revision + 1 },
        'updated',
        paths,
      );
      if (written.updatedCount !== 1) {
        const latest = await this.options.definitions.version(id, tx);
        if (latest?.firstUsedAt)
          throw new ApprovalFlowsError(
            'VERSION_FROZEN',
            'Copy the frozen version before editing.',
            { key, id },
          );
        throw draftChanged(key, latest?.revision ?? revision);
      }
    });
    return saved;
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
  protected async applyEnvPatch(
    db: DatabaseConnection,
    files: Readonly<Record<string, string>>,
    env: StoredEnv,
    patch: EnvPatch,
  ): Promise<StoredEnv> {
    const violations: { field: string; description: string }[] = [];
    const nodes = new Map(flowNodes(files).map((node) => [node.key, node]));
    const startFields = new Set(
      envFields(START_CONFIG_SCHEMA).map((field) => field.name),
    );
    const next: {
      start: Record<string, string[]>;
      nodes: Record<string, Record<string, string[]>>;
    } = {
      start: Object.fromEntries(
        Object.entries(env.start ?? {}).map(([field, value]) => [
          field,
          [...(value ?? [])],
        ]),
      ),
      nodes: Object.fromEntries(
        Object.entries(env.nodes ?? {}).map(([node, fields]) => [
          node,
          Object.fromEntries(
            Object.entries(fields).map(([field, value]) => [
              field,
              [...((value as readonly string[] | undefined) ?? [])],
            ]),
          ),
        ]),
      ),
    };
    const ids = new Set<string>();
    const set = (
      target: Record<string, string[]>,
      field: string,
      value: readonly string[] | null,
    ) => {
      const unique = [...new Set(value ?? [])];
      unique.forEach((id) => ids.add(id));
      target[field] = unique;
    };
    for (const [field, value] of Object.entries(patch.start ?? {}))
      if (!startFields.has(field))
        violations.push({
          field: `start.${field}`,
          description: `The start has no environment value "${field}".`,
        });
      else set(next.start, field, value);
    for (const [nodeKey, fields] of Object.entries(patch.nodes ?? {})) {
      const node = nodes.get(nodeKey);
      if (!node) {
        violations.push({
          field: `nodes.${nodeKey}`,
          description: `The flow has no node "${nodeKey}".`,
        });
        continue;
      }
      const declared = new Set(
        envFields(nodeType(node.type)?.configSchema ?? {}).map(
          (field) => field.name,
        ),
      );
      for (const [field, value] of Object.entries(fields))
        if (!declared.has(field))
          violations.push({
            field: `nodes.${nodeKey}.${field}`,
            description: `A ${node.type} node has no environment value "${field}".`,
          });
        else set((next.nodes[nodeKey] ??= {}), field, value);
    }
    if (ids.size > 0) {
      const known = new Set(
        (
          await db
            .repository<{ id: string | number }>(USER_COLLECTION)
            .findMany({
              filter: (f) => f.or([...ids].map((id) => f.string('id').eq(id))),
              select: (s) => s.fields('id'),
            })
        ).map((row) => String(row.id)),
      );
      const unknownIn = (owner: string, fields: EnvPatch['start']) => {
        for (const [field, value] of Object.entries(fields ?? {}))
          for (const id of value ?? [])
            if (!known.has(id))
              violations.push({
                field: `${owner}.${field}`,
                description: `There is no user "${id}".`,
              });
      };
      unknownIn('start', patch.start);
      for (const [nodeKey, fields] of Object.entries(patch.nodes ?? {}))
        unknownIn(`nodes.${nodeKey}`, fields);
    }
    if (violations.length > 0)
      throw new ApprovalFlowsError(
        'INVALID_ARGUMENT',
        'Some environment values are not valid.',
        { fieldViolations: violations },
      );
    const scopes = { ...env.scopes };
    for (const [key, conditions] of Object.entries(patch.scopes ?? {})) {
      const node = nodes.get(key);
      const declared =
        key === 'start'
          ? parse<Flow>(files['flow.json'])?.start?.initiators?.some((entry) =>
              this.usesScope(entry.type),
            )
          : (node?.type === 'approve' || node?.type === 'handle') &&
            [node.assignee].flat().some((entry) => this.usesScope(entry.type));
      if (!declared && conditions.length)
        throw new ApprovalFlowsError(
          'INVALID_ARGUMENT',
          'This step does not accept a user scope.',
          { node: key },
        );
      if (conditions.length) scopes[key] = conditions;
      else delete scopes[key];
    }
    return normalizeEnv({ ...next, scopes });
  }

  /** `approvals check` on the draft's files, with the required people its stored values miss as errors. */
  private async problems(
    key: string,
    files: Readonly<Record<string, string>>,
    storedEnv: StoredEnv,
    source: 'version' | 'directory' = 'version',
  ): Promise<ApprovalProblem[]> {
    const context = await this.options.checkContext();
    const pkg = { key, files: new Map(Object.entries(files)) };
    const checked = await checkApprovalPackageFully(
      pkg,
      source === 'version' ? { ...context, storedEnv } : context,
    );
    let env = storedEnv;
    if (source === 'directory') {
      const file = envFileName(context.envFile);
      if (
        !checked.some(
          (p) =>
            (p.file === file || p.file === 'flow.json') && p.level === 'error',
        )
      )
        env = await this.options.definitions.directoryEnv(pkg, storedEnv);
    }
    const flow = parse<Flow>(files['flow.json']);
    const problems =
      flow &&
      Array.isArray(flow.nodes) &&
      !checked.some((p) => p.file === 'flow.json' && p.level === 'error')
        ? withStoredPeople(checked, missingEnv(flow, env, this.usesScope))
        : checked;
    if (source === 'version')
      problems.push(
        ...((await this.options.uiCode?.().problems(key, files)) ?? []),
      );
    if (flow && Array.isArray(flow.nodes) && env.scopes)
      problems.push(
        ...(await scopeProblems(
          flow,
          env,
          this.usesScope,
          (conditions) => resolveApprovalScope(this.options.people, conditions),
          context,
          files['model.json'],
        )),
      );
    return problems;
  }

  /** Deletes an approval no document was ever submitted on (`HAS_DOCUMENTS` otherwise). */
  public async remove(key: string): Promise<void> {
    await this.options.lock(flowLockName(key), async () => {
      await this.db().transaction(async (tx) => {
        await lockFlow(tx, key);
        await this.flowRow(tx, key);
        const runs = await tx
          .repository(COLLECTIONS.runs)
          .count({ filter: { approvalKey: key } });
        if (
          runs > 0 ||
          (await tx.repository(COLLECTIONS.documents).exists({
            filter: (f) =>
              f.and([
                f.string('approvalKey').eq(key),
                f.number('versionId').gt(0),
              ]),
          }))
        )
          throw new ApprovalFlowsError(
            'HAS_DOCUMENTS',
            `Approval "${key}" has documents: disable it instead.`,
            { key, documents: runs },
          );
        for (const collection of [
          COLLECTIONS.settings,
          COLLECTIONS.deliveries,
          COLLECTIONS.versions,
          COLLECTIONS.flows,
        ])
          await tx.repository(collection).deleteMany({ filter: { key } });
      });
    });
  }

  public async deleteVersion(key: string, no: number): Promise<void> {
    await this.db().transaction(async (tx) => {
      await lockFlow(tx, key);
      const flow = await this.flowRow(tx, key);
      const target = await this.versionRow(tx, key, no);
      const { id } = target;
      for (const collection of [COLLECTIONS.runs, COLLECTIONS.documents])
        if (
          await tx.repository(collection).exists({ filter: { versionId: id } })
        )
          throw new ApprovalFlowsError(
            'HAS_DOCUMENTS',
            'This version is referenced by a document or run.',
            { key, no },
          );
      if (String(flow.currentVersionId) === String(id))
        throw new ApprovalFlowsError(
          'VERSION_IS_CURRENT',
          'Enable another version before deleting the current version.',
          { key, no },
        );
      await tx.repository(COLLECTIONS.versions).updateMany({
        filter: { key, parentId: id },
        values: { parentId: null },
      });
      await tx
        .repository(COLLECTIONS.versions)
        .deleteMany({ filter: { key, id } });
      this.options.definitions.announce(tx, target, 'deleted');
    });
  }

  public async deliveries(
    key: string,
    page: number,
    pageSize: number,
  ): ReturnType<typeof listDeliveries> {
    const db = this.db();
    await this.flowRow(db, key);
    return listDeliveries(db, key, page, pageSize);
  }

  public async versions(
    key: string,
    page: number,
    pageSize: number,
  ): Promise<{
    data: ApprovalVersionView[];
    meta: { total: number; page: number; pageSize: number; enabled: boolean };
  }> {
    const db = this.db();
    const flow = await this.flowRow(db, key);
    const repository = db.repository<StoredVersion>(COLLECTIONS.versions);
    const total = await repository.count({ filter: { key } });
    const rows = await repository.findMany({
      filter: { key },
      select: (s) => s.fields(...VERSION_SUMMARY_FIELDS),
      sort: (s) => s.field('no').desc(),
      limit: pageSize,
      offset: (page - 1) * pageSize,
    });
    return {
      data: await this.versionViews(
        db,
        flow,
        rows,
        await this.inFlight(db, key),
      ),
      meta: {
        total,
        page,
        pageSize,
        enabled: (await this.settingsRow(db, key))?.enabled ?? false,
      },
    };
  }

  public async version(key: string, no: number): Promise<ApprovalVersionView> {
    const db = this.db();
    const flow = await this.flowRow(db, key);
    const row = await this.versionRow(db, key, no);
    const [view] = await this.versionViews(
      db,
      flow,
      [row],
      await this.inFlight(db, key),
    );
    return view;
  }

  protected async review(
    _db: DatabaseConnection,
    _version: VersionRow,
  ): Promise<ApprovalTestSummary | undefined> {
    return undefined;
  }

  public async versionDetail(
    key: string,
    no: number,
  ): Promise<ApprovalVersionDetail> {
    const db = this.db();
    const view = await this.version(key, no);
    const version = (await this.options.definitions.version(
      view.id,
      db,
    )) as VersionRow;
    const env = versionEnv(version, this.usesScope);
    const refs = await userRefs(db, envIds(env));
    const flow = parse<Flow>(version.files['flow.json']);
    return {
      ...view,
      latestTest: (await this.review(db, version)) ?? {
        runId: null,
        status: 'notRun',
        revision: version.revision,
        passed: 0,
        failed: 0,
        incomplete: false,
      },
      revision: version.revision,
      hash: version.hash,
      firstUsedAt: iso(version.firstUsedAt),
      frozen: Boolean(version.firstUsedAt),
      files: version.files,
      dataAccess: await hookDataAccess(
        new Map(Object.entries(version.files)),
        db,
      ),
      env: envView(env, refs),
      missing: flow
        ? missingEnv(flow, version.env, this.usesScope).map((item) => ({
            nodeKey: item.node,
            field: item.field,
          }))
        : [],
    };
  }

  protected activated?(
    key: string,
    files: Readonly<Record<string, string>>,
    id: string | number,
  ): void;
  /** Activates a version after validating its people and revision. */
  public async activate(
    actor: ManagementActor,
    key: string,
    no: number,
    expectedRevision: number,
    enableFlow = true,
    reviewedTest?: string,
  ): Promise<ApprovalVersionView> {
    const view = await this.options.lock(flowLockName(key), async () => {
      const db = this.db();
      await this.flowRow(db, key);
      const row = await this.versionRow(db, key, no);
      const version = (await this.options.definitions.version(
        row.id,
        db,
      )) as VersionRow;
      if (version.revision !== expectedRevision)
        throw draftChanged(key, version.revision);
      await this.validateExecutable(key, version.files, version.env);
      const test: ApprovalTestSummary = (await this.review(db, version)) ?? {
        runId: null,
        status: 'notRun',
        revision: version.revision,
        passed: 0,
        failed: 0,
        incomplete: false,
      };
      if (reviewedTest !== undefined && reviewedTest !== testReviewKey(test))
        throw draftChanged(key, version.revision);
      await this.options.definitions.activateLocked(
        key,
        version,
        actor.id,
        enableFlow,
        test,
      );
      this.activated?.(key, version.files, version.id);
      return this.version(key, no);
    });
    return view;
  }

  // Settings and initiators.

  public async settings(key: string): Promise<ApprovalSettingsView> {
    const db = this.db();
    await this.flowRow(db, key);
    const row = await this.settingsRow(db, key);
    const refs = await userRefs(db, [row?.updatedById]);
    return {
      key,
      mode: this.options.config.mode,
      agent: this.options.config.agent,
      enabled: row?.enabled ?? false,
      revision: row?.revision ?? 0,
      updatedBy: row?.updatedById ? (refs.get(row.updatedById) ?? null) : null,
      updatedAt: row?.updatedById ? iso(row.updatedAt) : null,
    };
  }

  // A version made current without review, such as one an older import activated by itself, waits for an administrator
  // like a candidate until it is tested, used or enabled.
  private needsReview(
    version:
      | Pick<ApprovalVersionView, 'publishTest' | 'firstUsedAt' | 'state'>
      | VersionRow,
    settings: SettingsRow | undefined,
  ): boolean {
    return (
      version.state !== 'ready' ||
      (!version.publishTest &&
        !version.firstUsedAt &&
        !settings?.enabled &&
        !settings?.revision)
    );
  }

  /** Enables or disables an approval at `revision`; enabling validates the current version. */
  public async patchSettings(
    actor: ManagementActor,
    key: string,
    input: {
      readonly revision: number;
      readonly enabled: boolean;
      readonly currentVersionId?: string | undefined;
    },
  ): Promise<ApprovalSettingsView> {
    await this.options.lock(flowLockName(key), async () => {
      let validated: VersionRow | undefined;
      if (input.enabled) {
        const db = this.db();
        const flow = await this.flowRow(db, key);
        if (
          input.currentVersionId !== undefined &&
          input.currentVersionId !== String(flow.currentVersionId)
        )
          throw new ApprovalFlowsError(
            'SETTINGS_CHANGED',
            'The live approval version changed. Refresh before editing.',
            { key },
          );
        const current =
          flow.currentVersionId === null
            ? undefined
            : await this.options.definitions.version(flow.currentVersionId, db);
        if (
          !current ||
          this.needsReview(current, await this.settingsRow(db, key))
        )
          throw new ApprovalFlowsError(
            'NO_CURRENT_VERSION',
            `Approval "${key}" requires a validated current version. Enable the version first.`,
            { key },
          );
        if (!current.firstUsedAt)
          await this.validateExecutable(key, current.files, current.env);
        validated = current;
      }
      await this.db().transaction(async (tx) => {
        await lockFlow(tx, key);
        const flow = await this.flowRow(tx, key);
        if (
          input.currentVersionId !== undefined &&
          input.currentVersionId !== String(flow.currentVersionId)
        )
          throw new ApprovalFlowsError(
            'SETTINGS_CHANGED',
            'The live approval version changed. Refresh before editing.',
            { key },
          );
        if (validated) {
          const latest = await this.options.definitions.version(
            validated.id,
            tx,
          );
          if (
            String(flow.currentVersionId) !== String(validated.id) ||
            !latest ||
            latest.state !== 'ready' ||
            latest.revision !== validated.revision
          )
            throw new ApprovalFlowsError(
              'SETTINGS_CHANGED',
              'The live approval version changed. Refresh before editing.',
              { key },
            );
        }
        await this.options.definitions.setEnabled(
          tx,
          key,
          actor.id,
          input.enabled,
          input.revision,
        );
      });
    });
    return this.settings(key);
  }

  /**
   * Who can start the approval now by its current version, or by the draft: the members of its initiator roles and
   * its specific initiators, active people only, ordered by id.
   */
  public async initiators(
    key: string,
    from: 'current' | number,
    page: number,
    pageSize: number,
  ): Promise<{
    data: ApprovalUserRef[];
    meta: { total: number; page: number; pageSize: number };
  }> {
    const db = this.db();
    const flow = await this.flowRow(db, key);
    let files: Readonly<Record<string, string>> = {};
    let env: StoredEnv = {};
    if (typeof from === 'number') {
      const state = await this.selectedVersion(db, key, from);
      files = state.files;
      env = state.env;
    } else if (flow.currentVersionId !== null) {
      const version = await this.options.definitions.version(
        flow.currentVersionId,
        db,
      );
      files = version?.files ?? {};
      env = version?.env ?? {};
    }
    const start = parse<Flow>(files['flow.json'])?.start;
    if (start?.allUsers === true) {
      const users = db.repository<{
        id: string | number;
        name?: string;
        nickname?: string;
        username?: string;
      }>(USER_COLLECTION);
      const [total, rows] = await Promise.all([
        users.count({ filter: activePersonFilter }),
        users.findMany({
          filter: activePersonFilter,
          sort: (s) => s.field('id').asc(),
          limit: pageSize,
          offset: (page - 1) * pageSize,
        }),
      ]);
      return {
        data: rows.map((user) => ({
          id: String(user.id),
          nickname:
            user.nickname || user.name || user.username || String(user.id),
        })),
        meta: { total, page, pageSize },
      };
    }
    const ids = new Set<string>();
    const conditions = userConditions(
      Array.isArray(start?.initiators) ? start.initiators : [],
      env.start?.users ?? [],
      env.scopes?.start,
      this.usesScope,
    );
    try {
      for (const id of await resolveApprovalScope(
        this.options.people,
        conditions,
      ))
        ids.add(id);
    } catch (error) {
      if (
        !(error instanceof UserScopeError) ||
        error.code !== 'USER_SCOPE_SUBJECT_REQUIRED'
      )
        throw error;
      const candidates = await db
        .repository<{ id: string | number }>(USER_COLLECTION)
        .findMany({ select: (s) => s.fields('id') });
      for (const candidate of candidates) {
        const id = String(candidate.id);
        if (
          (
            await resolveApprovalScope(this.options.people, conditions, id)
          ).includes(id)
        )
          ids.add(id);
      }
    }
    const sorted = [...ids].sort((a, b) =>
      a.length === b.length
        ? a < b
          ? -1
          : a > b
            ? 1
            : 0
        : a.length - b.length,
    );
    const slice = sorted.slice((page - 1) * pageSize, page * pageSize);
    const refs = await userRefs(db, slice);
    return {
      data: slice.map((id) => refs.get(id) ?? { id, nickname: id }),
      meta: { total: sorted.length, page, pageSize },
    };
  }

  // ------------------------------------------------------------------------------------------------------------------
  // Rows.

  protected async flowRow(
    db: DatabaseConnection,
    key: string,
  ): Promise<FlowRow> {
    const row = await db
      .repository<FlowRow>(COLLECTIONS.flows)
      .findOne({ filter: { key } });
    if (!row) throw notFound(key);
    return row;
  }

  private async settingsRow(
    db: DatabaseConnection,
    key: string,
  ): Promise<SettingsRow | undefined> {
    return db
      .repository<SettingsRow>(COLLECTIONS.settings)
      .findOne({ filter: { key } });
  }

  protected async versionRow(
    db: DatabaseConnection,
    key: string,
    no: number,
  ): Promise<StoredVersion> {
    const row = await db
      .repository<StoredVersion>(COLLECTIONS.versions)
      .findOne({
        filter: { key, no },
        select: (s) => s.fields(...VERSION_SUMMARY_FIELDS),
      });
    if (!row)
      throw new ApprovalFlowsError(
        'VERSION_NOT_FOUND',
        `Approval "${key}" has no version ${no}.`,
        { key, versionNo: no },
      );
    return row;
  }

  /** Running and returned documents of `key` by version id. */
  private async inFlight(
    db: DatabaseConnection,
    key: string,
  ): Promise<Map<string, number>> {
    // A zero count with a key means there are only historical references.
    const counts = new Map<string, number>();
    const documents = await db
      .repository<{ versionId: string; approvalKey: string }>(
        COLLECTIONS.documents,
      )
      .groupBy({
        by: ['versionId'],
        filter: (f) =>
          f.and([f.string('approvalKey').eq(key), f.number('versionId').gt(0)]),
        aggregate: (a) => ({ total: a.count() }),
      });
    for (const doc of documents) counts.set(String(doc.versionId), 0);
    const runs = await db
      .repository<{
        versionId: string;
        approvalKey: string;
        status: string;
        latest: boolean;
      }>(COLLECTIONS.runs)
      .groupBy({
        by: ['versionId', 'latest', 'status'],
        filter: { approvalKey: key },
        aggregate: (a) => ({ total: a.count() }),
      });
    for (const run of runs) {
      const id = String(run.versionId);
      const active =
        run.latest && IN_FLIGHT.some((status) => status === run.status);
      counts.set(id, (counts.get(id) ?? 0) + (active ? Number(run.total) : 0));
    }
    return counts;
  }

  private async versionViews(
    db: DatabaseConnection,
    flow: FlowRow,
    rows: readonly StoredVersion[],
    counts: ReadonlyMap<string, number>,
  ): Promise<ApprovalVersionView[]> {
    const refs = await userRefs(
      db,
      rows.map((row) => row.authorId),
    );
    const metaById =
      rows.length > 0 && this.options.extensions?.versionMeta
        ? await this.options.extensions.versionMeta.read(
            db,
            rows.map((row) => String(row.id)),
          )
        : undefined;
    return rows.map((row) => {
      const meta = metaById?.get(String(row.id));
      return {
        id: String(row.id),
        no: row.no,
        hash: row.hash,
        revision: row.revision,
        firstUsedAt: iso(row.firstUsedAt),
        frozen: Boolean(row.firstUsedAt),
        source: row.source,
        state: row.state,
        current: String(row.id) === String(flow.currentVersionId),
        author: row.authorId ? (refs.get(row.authorId) ?? null) : null,
        viaAgent: Boolean(meta?.viaAgent ?? row.viaAgent),
        message: row.message ?? null,
        publishTest:
          (meta?.publishTest as ApprovalTestSummary | null | undefined) ??
          row.publishTest ??
          null,
        origin: row.origin ?? null,
        createdAt: iso(row.createdAt) ?? '',
        referenced: counts.has(String(row.id)),
        inFlight: counts.get(String(row.id)) ?? 0,
      };
    });
  }
}

function envIds(env: StoredEnv): string[] {
  return [
    ...Object.values(env.scopes ?? {}).flatMap((scope) =>
      scopeValues(scope, 'users'),
    ),
    ...Object.values(env.start ?? {}).flat(),
    ...Object.values(env.nodes ?? {}).flatMap((node) =>
      Object.values(node).flat(),
    ),
  ].filter((id): id is string => typeof id === 'string');
}

function envView(
  env: StoredEnv,
  refs: ReadonlyMap<string, ApprovalUserRef>,
): ApprovalEnvView {
  const people = (ids: readonly string[] | undefined) =>
    (ids ?? []).map((id) => refs.get(id) ?? { id, nickname: id });
  const fields = (owner: Readonly<Record<string, unknown>>) =>
    Object.fromEntries(
      Object.entries(owner).map(([field, ids]) => [
        field,
        people(ids as readonly string[]),
      ]),
    );
  return {
    ...(env.scopes
      ? {
          scopes: env.scopes,
          scopePeople: people([
            ...new Set(
              Object.values(env.scopes).flatMap((scope) =>
                scopeValues(scope, 'users'),
              ),
            ),
          ]),
        }
      : {}),
    ...(env.start ? { start: fields(env.start) } : {}),
    nodes: Object.fromEntries(
      Object.entries(env.nodes ?? {}).map(([key, node]) => [key, fields(node)]),
    ),
  };
}
