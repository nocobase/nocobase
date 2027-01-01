import { isCodeFile } from '../../shared/definition/code-files.js';
import {
  compiledHooks,
  versionMap,
  restoreHooks,
  legacyHooks,
  isHookFile,
} from '../code/hooks.js';
import {
  envOverride,
  envUsers,
  peopleField,
  type EnvFields,
  type EnvLists,
} from '../../shared/user-scope.js';
import { modernEnv } from '../../shared/definition/environment.js';
import { placedNodes } from '../../shared/definition/node-paths.js';
import { environmentLists } from '../engine/assignees.js';
import { chunked } from '../batches.js';
import { randomUUID } from 'node:crypto';
import { nodeNames, parse } from './version-labels.js';
import {
  appliedDelivery,
  deliveryBaseline,
  recordDelivery,
  revertedPaths,
} from './deliveries.js';
import type { DatabaseConnection, DatabaseManager } from '@nocobase/db';

import {
  hasErrors,
  type ApprovalProblem,
} from '../../shared/definition/problems.js';
import type {
  ApprovalInfo,
  Flow,
  FlowEnv,
} from '../../shared/definition/types.js';
import {
  COLLECTIONS,
  type VersionChange,
  flowLockName,
  USER_COLLECTION,
} from '../../shared/names.js';
import type { LockRunner } from '../lock.js';
import type { FlowCompiler, FlowModel, StoredEnv } from '../compiler/index.js';
import { ApprovalFlowsError } from '../errors.js';
import { checkApprovalPackageFully, withEnvPeople } from '../code/check.js';
import type { ApprovalCheckContext, ApprovalPackage } from './check.js';
import { readApprovalPackage } from './directory.js';
import { createHash } from 'node:crypto';
import { fileChanges, type FileMeta } from './version-files.js';
import {
  definitionHash,
  envHash,
  missingEnv,
  isMissingReference,
  storedVersionEnv,
  type VersionContent,
  needsPeople,
  referencedEnv,
  versionEnv,
  storeEnv,
  versionFiles,
  type MissingEnv,
  type UnknownUser,
} from './env.js';

import type {
  ApprovalTestSummary,
  ImportChanges,
  VersionSource,
  VersionState,
} from '../../shared/management-views.js';

export type { VersionSource, VersionState };

export interface SettingsRow {
  readonly id: string | number;
  readonly key: string;
  readonly enabled: boolean;
  readonly revision: number;
  readonly updatedById: string | null;
  readonly updatedAt: Date | string;
}

export interface FlowRow {
  readonly id: string | number;
  readonly key: string;
  readonly lastVersionNo: number;
  readonly currentVersionId: string | number | null;
  readonly importHash: string | null;
  readonly revision: number;
  readonly createdAt: Date | string;
  readonly updatedAt: Date | string;
}

/** A version as stored: `files` is a JSON string (data-model.md section 3). */
interface StoredVersionRow extends Omit<VersionRow, 'files'> {
  readonly files: string;
}

export interface VersionRow {
  readonly compiledHooks?: string | null;
  readonly publishTest?: ApprovalTestSummary | null;
  readonly origin?: Readonly<Record<string, unknown>> | null;
  readonly uiBroken?: unknown;
  readonly legacyConflicts?: string | null;
  readonly revision: number;
  readonly firstUsedAt: Date | string | null;
  readonly bindingId?: string;
  readonly fileMeta?: FileMeta | null;
  readonly id: string | number;
  readonly key: string;
  readonly no: number;
  readonly hash: string;
  readonly files: Record<string, string>;
  readonly parentId: string | number | null;
  readonly source: VersionSource;
  readonly env: StoredEnv;
  readonly envHash: string;
  readonly state: VersionState;
  readonly authorId: string | null;
  readonly viaAgent?: boolean;
  readonly message?: string | null;
  readonly createdAt: Date | string;
}

/** What a new version is made of. */
export interface NewVersion {
  readonly compiledHooks?: string | null;
  readonly fileMeta?: FileMeta;
  readonly key: string;
  readonly files: Record<string, string>;
  readonly hash: string;
  readonly env: StoredEnv;
  readonly source: VersionSource;
  readonly state: VersionState;
  readonly parentId: string | number | null;
  readonly authorId: string | null;
  readonly importHash?: string;
  readonly viaAgent?: boolean;
  readonly message?: string | null;
  /** Where an imported version came from (data-model.md 3.2). */
  readonly origin?: Readonly<Record<string, unknown>> | null;
}

export interface ImportResult {
  readonly key: string;
  /**
   * `invalid`: the package has errors and nothing was written; `skipped`: the content is what was last imported;
   * `created`: a new version.
   */
  readonly status: 'invalid' | 'skipped' | 'created';
  readonly skipReason?:
    'matchingCandidate' | 'sameAsCurrent' | 'unchangedDelivery';
  readonly problems: readonly ApprovalProblem[];
  readonly versionId?: string;
  readonly versionNo?: number;
  readonly state?: VersionState;
  readonly activated: boolean;
  readonly changes?: ImportChanges;
  /** Usernames in the environment file nobody here has. */
  readonly unknownUsers: readonly UnknownUser[];
  /** Required people still missing, which keep the version from being activated. */
  readonly missingEnv: readonly MissingEnv[];
}

export interface ImportOptions {
  /** Directory manifest and compiled hook source both matched. */
  readonly verifiedBuild?: boolean;
  readonly canCode?: boolean;
  /** Only unattended deployments skip a discarded delivery. Explicit imports can restore it. */
  readonly startup?: boolean;
  readonly locale?: string | undefined;
  /**
   * Activate the new version when it can be. Only isolated simulations and programmatic sample data ask for it: every
   * other import, at startup, from a directory or ZIP, or from the CLI, leaves a candidate for an administrator.
   */
  readonly activate?: boolean;
  readonly authorId?: string;
  /** `package` for an uploaded approval package; `import` (the approvals directory) otherwise. */
  readonly source?: 'import' | 'package';
  /** The build's commit and time, or the package's file name. */
  readonly origin?: Readonly<Record<string, unknown>>;
}

export interface DefinitionsServiceOptions {
  readonly database: DatabaseManager;
  readonly compiler: FlowCompiler;
  /** Isolated simulations use schema extensions without the application's version stores. */
  readonly envLists?: EnvLists;
  readonly nodeTypes?: import('../node-types.js').ApprovalNodeTypes | undefined;
  readonly lock: LockRunner;
  /** The check context for the given collections (`loadCheckContext`). */
  readonly checkContext: () => Promise<ApprovalCheckContext>;
  readonly uiProblems?: (
    key: string,
    files: Record<string, string>,
  ) => Promise<ApprovalProblem[]>;
  readonly changed?: (change: VersionChange) => void | Promise<void>;
  /** `approvals.env.file`. */
  readonly envFile: string | undefined;
  readonly extensions?: import('../spi.js').ApprovalExtensionRegistry;
  readonly clock?: () => Date;
}

function id(value: string | number | null | undefined): string | undefined {
  return value === null || value === undefined ? undefined : String(value);
}

function importChanges(
  current: VersionRow,
  files: Record<string, string>,
  reverted: string[],
  locale: string | undefined,
): ImportChanges | undefined {
  const changed = Object.entries(fileChanges(current.files, files));
  if (!changed.length && !reverted.length) return undefined;
  const before =
    parse<Record<string, unknown>>(current.files['approval.json']) ?? {};
  const after = parse<Record<string, unknown>>(files['approval.json']) ?? {};
  const settings: ImportChanges['settings'][number][] = [];
  for (const field of new Set([
    ...Object.keys(before),
    ...Object.keys(after),
  ])) {
    const from = JSON.stringify(before[field]);
    const to = JSON.stringify(after[field]);
    if (from !== to)
      settings.push({
        field,
        before: from?.slice(0, 200) ?? '—',
        after: to?.slice(0, 200) ?? '—',
      });
  }
  const rules = (text: string | undefined) =>
    parse<{ settings?: Record<string, unknown> }>(text)?.settings ?? {};
  const beforeRules = rules(current.files['flow.json']);
  const afterRules = rules(files['flow.json']);
  const flowSettings = reverted
    .filter((path) => path.startsWith('flow.json#settings.'))
    .map((path) => {
      const field = path.slice('flow.json#settings.'.length);
      return {
        field,
        before: beforeRules[field] ?? null,
        after: afterRules[field] ?? null,
      };
    });
  return {
    currentNo: current.no,
    reverted,
    ...(reverted.length
      ? {
          flowSettings,
          nodeNames: {
            ...nodeNames(current.files, locale),
            ...nodeNames(files, locale),
          },
        }
      : {}),
    files: changed.map(([path, value]) => ({
      path,
      kind:
        value === null
          ? 'deleted'
          : Object.hasOwn(current.files, path)
            ? 'modified'
            : 'added',
    })),
    settings,
  };
}

/**
 * The people a new version starts with. What `current` uses in this environment wins over the package's file, step by
 * step, as long as the step still exists; `users` and the conditions that replace the defaults are one choice. `users`
 * that `current` only kept, because its flow did not read them, fill in where the file names nobody.
 */
function inheritEnv(
  flow: Flow,
  current: VersionContent | undefined,
  file: StoredEnv,
  envLists: EnvLists,
): StoredEnv {
  const currentFlow = parse<Flow>(current?.files['flow.json']);
  // The new flow comes first: a step that still uses the retired placeholder keeps the package's fixed conditions.
  const kept = modernEnv(current?.env ?? {}, flow, currentFlow);
  const used = currentFlow ? referencedEnv(currentFlow, kept, envLists) : {};
  const incoming = modernEnv(file, flow);
  const merge = (
    type: string,
    mine: EnvFields = {},
    theirs: EnvFields = {},
    spare: EnvFields = {},
  ): EnvFields => {
    const chosen =
      envOverride(mine, type) || envUsers(mine).length ? mine : theirs;
    const field = peopleField(type);
    const merged: Record<string, EnvFields[string]> = { ...theirs, ...mine };
    // Behind a replacement, the `users` of this environment stay the ones to go back to.
    const own = envOverride(mine, type) ? spare : chosen;
    merged.users = [own, theirs, spare].find(
      (fields) => envUsers(fields).length,
    )?.users;
    if (field) merged[field] = envOverride(chosen, type);
    return merged;
  };
  return referencedEnv(
    flow,
    {
      start: merge('start', used.start, incoming.start, kept.start),
      nodes: Object.fromEntries(
        [...placedNodes(flow.nodes)].map(({ node: { key, type } }) => [
          key,
          merge(
            type,
            used.nodes?.[key],
            incoming.nodes?.[key],
            kept.nodes?.[key],
          ),
        ]),
      ),
    },
    envLists,
    { keepUsers: true },
  );
}

/** Looks up people on the transaction's connection. */
function contextOnConnection(
  context: ApprovalCheckContext,
  connection: DatabaseConnection,
): ApprovalCheckContext {
  const scopes = context.userScopes;
  if (!scopes?.resolve) return context;
  return {
    ...context,
    userScopes: {
      has: scopes.has.bind(scopes),
      list: scopes.list.bind(scopes),
      validate: scopes.validate.bind(scopes),
      resolve: (conditions, options) =>
        scopes.resolve!(conditions, { ...options, connection }),
    },
  };
}

/** Serialize changes to the active pointer, writes to versions and the first run across processes. */
export async function lockFlow(
  tx: DatabaseConnection,
  key: string,
): Promise<void> {
  await tx
    .repository(COLLECTIONS.flows)
    .updateMany({ filter: { key }, values: { key } });
}

/** Creates the settings row of `key` unless it has one: an approval starts disabled. */
export async function ensureSettings(
  tx: DatabaseConnection,
  key: string,
  now: Date,
): Promise<void> {
  const settings = tx.repository(COLLECTIONS.settings);
  if (!(await settings.exists({ filter: { key } })))
    await settings.createOne({
      values: { key, enabled: false, revision: 0, updatedAt: now },
    });
}

/** Refuses a version that still misses required people (`ENV_MISSING`, `metadata.missing: [{ nodeKey, field }]`). */
export function requireEnv(
  key: string,
  version: VersionRow,
  envLists: EnvLists,
): void {
  const flow = JSON.parse(version.files['flow.json'] ?? '{}') as Flow;
  const missing = missingEnv(flow, version.env, envLists);
  if (missing.length > 0)
    throw new ApprovalFlowsError(
      'ENV_MISSING',
      `Version ${version.no} of approval "${key}" misses required people.`,
      {
        key,
        missing: missing.map((item) => ({
          nodeKey: item.node,
          field: item.field,
        })),
      },
    );
}

export class ApprovalDefinitionsService {
  private readonly envLists: EnvLists;
  private readonly clock: () => Date;

  public constructor(private readonly options: DefinitionsServiceOptions) {
    this.envLists =
      options.envLists ?? environmentLists(options.extensions?.checks());
    this.clock = options.clock ?? (() => new Date());
  }

  public announce(
    tx: DatabaseConnection,
    version: Pick<VersionRow, 'key' | 'id' | 'no' | 'revision'>,
    kind: VersionChange['kind'],
    paths: readonly string[] = [],
  ): void {
    if (this.options.changed)
      tx.afterCommit(() =>
        this.options.changed?.({
          kind,
          key: version.key,
          id: String(version.id),
          no: version.no,
          revision: version.revision,
          paths,
        }),
      );
  }

  private connection(): DatabaseConnection {
    return this.options.database.connection();
  }

  /** Compare delivery IDs across processes without relying on synchronized clocks. */
  public async latestSuccessfulDeliveries(
    keys: readonly string[],
  ): Promise<Map<string, { id: bigint; at: Date }>> {
    const result = new Map<string, { id: bigint; at: Date }>();
    for (const batch of chunked(keys)) {
      const rows = await this.connection()
        .repository<{
          id: string;
          key: string;
          outcome: string;
          createdAt: Date;
        }>(COLLECTIONS.deliveries)
        .groupBy({
          by: ['key'],
          filter: (f) =>
            f.and([
              f.string('key').in(batch),
              f.string('outcome').ne('invalid'),
            ]),
          aggregate: (a) => ({ latest: a.max('id'), at: a.max('createdAt') }),
        });
      for (const row of rows)
        result.set(row.key, {
          id: BigInt(String(row.latest)),
          at: new Date(row.at!),
        });
    }
    return result;
  }

  /** Resolve the directory's personnel just as an import would, without writing a version. */
  public async directoryEnv(
    pkg: ApprovalPackage,
    current?: VersionContent,
  ): Promise<StoredEnv> {
    const flow = parse<Flow>(pkg.files.get('flow.json'));
    if (!Array.isArray(flow?.nodes)) return {};
    const stored = await this.readEnv(pkg, flow);
    return inheritEnv(flow, current, stored.env, this.envLists);
  }

  private readEnv(pkg: ApprovalPackage, flow: Flow) {
    const file =
      this.options.envFile === undefined
        ? 'env.json'
        : `env.${this.options.envFile}.json`;
    return storeEnv(
      referencedEnv(
        flow,
        parse<FlowEnv>(pkg.files.get(file)) ?? {},
        this.envLists,
      ),
      (usernames) => this.userIds(usernames),
    );
  }

  /** Reads and imports one approval directory. */
  public async importDirectory(
    directory: string,
    options: ImportOptions = {},
  ): Promise<ImportResult> {
    return this.importPackage(await readApprovalPackage(directory), options);
  }

  /** Import an independent candidate, reusing a matching delivery only while its content still matches. */
  public async importPackage(
    pkg: ApprovalPackage,
    options: ImportOptions = {},
  ): Promise<ImportResult> {
    if (options.canCode === false && [...pkg.files.keys()].some(isCodeFile))
      throw new ApprovalFlowsError(
        'CODE_NOT_ALLOWED',
        'Importing code requires flows/code.',
      );
    const approval = parse<ApprovalInfo>(pkg.files.get('approval.json'));
    const context = await this.options.checkContext();
    const problems = await checkApprovalPackageFully(
      pkg,
      context,
      options.startup && options.verifiedBuild,
    );
    const base = {
      key: pkg.key,
      problems,
      activated: false,
      unknownUsers: [],
      missingEnv: [],
    };
    // What a package names may not exist here yet: it lands as a candidate, and is fixed before it is used.
    if (
      hasErrors(problems.filter((problem) => !isMissingReference(problem))) ||
      !approval
    ) {
      const result = { ...base, status: 'invalid' } as const;
      if (await this.flow(pkg.key))
        await recordDelivery(
          this.connection(),
          options,
          result,
          this.clock(),
          this.envLists,
        );
      return result;
    }

    return this.options.lock(flowLockName(pkg.key), async () => {
      const files = versionFiles(pkg.files);
      problems.push(
        ...((await this.options.uiProblems?.(pkg.key, files)) ?? []),
      );
      const artifact = compiledHooks(pkg.files);
      const hash = definitionHash(files);
      const flow = JSON.parse(files['flow.json']) as Flow;
      const stored = await this.readEnv(pkg, flow);
      return this.connection().transaction(async (tx) => {
        await lockFlow(tx, pkg.key);
        const flowRow = await tx
          .repository<FlowRow>(COLLECTIONS.flows)
          .findOne({ filter: { key: pkg.key } });
        // Fingerprint the startup package before inheritance. Explicit imports leave that fingerprint alone.
        const importHash = createHash('sha256')
          .update(hash)
          .update(envHash(stored.env))
          .digest('hex');
        const repeatedStartup =
          options.startup && flowRow?.importHash === importHash;
        const finish = (result: ImportResult, created?: VersionRow) =>
          recordDelivery(
            tx,
            options,
            result,
            this.clock(),
            this.envLists,
            created,
            repeatedStartup,
          );
        const current = flowRow?.currentVersionId
          ? await this.version(flowRow.currentVersionId, tx)
          : undefined;
        if (
          artifact &&
          (!repeatedStartup || current?.compiledHooks !== artifact)
        ) {
          // Also refresh unchanged deliveries after upgrading or changing the registered signatures.
          await tx
            .repository<StoredVersionRow>(COLLECTIONS.versions)
            .updateMany({
              filter: { key: pkg.key, hash },
              values: { compiledHooks: artifact },
            });
        }
        const env = inheritEnv(flow, current, stored.env, this.envLists);
        problems.splice(
          0,
          problems.length,
          ...(await withEnvPeople(
            problems,
            flow,
            env,
            contextOnConnection(context, tx),
            files,
          )),
        );
        const missing = missingEnv(flow, env, this.envLists);
        // Values the flow does not read tell no versions apart.
        const applied = referencedEnv(flow, env, this.envLists);
        const appliedHash = envHash(applied);
        const sameAsCurrent =
          current?.hash === hash &&
          envHash(versionEnv(current, this.envLists)) === appliedHash;
        // Repeated startups cannot replace a manual selection, even if the old package still has a candidate.
        if (repeatedStartup)
          return finish({
            ...base,
            status: 'skipped',
            skipReason: sameAsCurrent ? 'sameAsCurrent' : 'unchangedDelivery',
            unknownUsers: stored.unknown,
            missingEnv: missing,
          });
        const candidates = await tx
          .repository<StoredVersionRow>(COLLECTIONS.versions)
          .findMany({
            filter: (f) =>
              f.and([
                f.string('key').eq(pkg.key),
                f.string('hash').eq(hash),
                f.string('state').eq('pendingActivation'),
                f.or([
                  f.string('source').eq('import'),
                  f.string('source').eq('package'),
                ]),
              ]),
          });
        // Compare what the people mean: an older candidate still stores the retired `scopes`.
        const matching = candidates.find(
          (row) =>
            envHash(versionEnv({ files, env: row.env }, this.envLists)) ===
            appliedHash,
        );
        const baseline = current
          ? await appliedDelivery(tx, pkg.key)
          : undefined;
        const online =
          current &&
          (current.hash !== baseline?.hash ||
            envHash(storedVersionEnv(current, this.envLists)) !==
              baseline?.envHash);
        const activate =
          options.activate === true &&
          !hasErrors(problems) &&
          missing.length === 0;
        // A reused candidate can undo online edits just like a newly created one.
        const changes =
          current && !sameAsCurrent && !options.startup && !options.origin?.cli
            ? importChanges(
                current,
                files,
                online
                  ? revertedPaths(
                      baseline,
                      current,
                      files,
                      applied,
                      this.envLists,
                    )
                  : [],
                options.locale,
              )
            : undefined;
        // A startup delivery can also reuse a candidate or match the live files.
        if (options.startup && (matching || sameAsCurrent) && flowRow) {
          await tx.repository<FlowRow>(COLLECTIONS.flows).updateMany({
            filter: { key: pkg.key },
            values: { importHash, updatedAt: this.clock() },
          });
        }
        if (matching && (!sameAsCurrent || activate)) {
          if (activate)
            await this.makeCurrent(tx, pkg.key, { ...matching, files });
          return finish({
            ...base,
            status: 'skipped',
            skipReason: 'matchingCandidate',
            ...(changes ? { changes } : {}),
            versionId: String(matching.id),
            versionNo: matching.no,
            activated: activate,
            state: activate ? 'ready' : matching.state,
            unknownUsers: stored.unknown,
            missingEnv: missing,
          });
        }
        if (sameAsCurrent)
          return finish({
            ...base,
            status: 'skipped',
            skipReason: 'sameAsCurrent',
            ...(options.origin?.cli
              ? {
                  versionNo: current.no,
                  versionId: String(current.id),
                  state: current.state,
                }
              : {}),
            unknownUsers: stored.unknown,
            missingEnv: missing,
          });
        const version = await this.insertVersion(tx, {
          key: pkg.key,
          files,
          compiledHooks: artifact,
          hash,
          env,
          source: options.source ?? 'import',
          state: activate ? 'ready' : 'pendingActivation',
          origin: options.origin ?? null,
          parentId: current?.id ?? null,
          authorId: options.authorId ?? null,
          ...(options.startup ? { importHash } : {}),
        });
        if (activate) await this.makeCurrent(tx, pkg.key, version);
        return finish(
          {
            ...base,
            status: 'created',
            ...(changes ? { changes } : {}),
            versionId: String(version.id),
            versionNo: version.no,
            state: version.state,
            activated: activate,
            unknownUsers: stored.unknown,
            missingEnv: missing,
          },
          version,
        );
      });
    });
  }

  /**
   * Makes `versionId` the current version of `key`: binds its collection first, so a document can start on it at
   * once. Refuses a version that still misses required people with `ENV_MISSING`.
   */
  public async activate(
    key: string,
    versionId: string | number,
  ): Promise<void> {
    await this.options.lock(flowLockName(key), async () => {
      const version = await this.version(versionId);
      if (!version || version.key !== key)
        throw new ApprovalFlowsError(
          'VERSION_NOT_FOUND',
          `Approval "${key}" has no version ${String(versionId)}.`,
          { key, versionId: String(versionId) },
        );
      const problems = await checkApprovalPackageFully(
        { key, files: versionMap(version.files, version.compiledHooks) },
        { ...(await this.options.checkContext()), storedEnv: version.env },
      );
      problems.push(
        ...((await this.options.uiProblems?.(key, version.files)) ?? []),
      );
      if (hasErrors(problems.filter((p) => p.code !== 'ENV_MISSING')))
        throw new ApprovalFlowsError(
          'DEFINITION_INVALID',
          'Invalid approval definition.',
          { key, problems },
        );
      await this.activateLocked(key, version);
    });
  }

  /** Activates `version` while the caller holds the approval's lock. */
  public async activateLocked(
    key: string,
    version: VersionRow,
    actorId: string | null = null,
    enableFlow = true,
    _publishTest?: ApprovalTestSummary,
  ): Promise<void> {
    requireEnv(key, version, this.envLists);
    await this.connection().transaction(async (tx) => {
      await this.makeCurrent(tx, key, version, _publishTest);
      if (enableFlow) await this.setEnabled(tx, key, actorId, true);
    });
  }

  /** Called with the approval row locked, including when switching its version. */
  public async setEnabled(
    tx: DatabaseConnection,
    key: string,
    actorId: string | null,
    enabled: boolean,
    expectedRevision?: number,
  ): Promise<void> {
    const now = this.clock();
    await ensureSettings(tx, key, now);
    const settings = tx.repository<SettingsRow>(COLLECTIONS.settings);
    const row = (await settings.findOne({ filter: { key } }))!;
    if (expectedRevision !== undefined && row.revision !== expectedRevision)
      throw new ApprovalFlowsError(
        'SETTINGS_CHANGED',
        'Approval settings changed. Refresh before editing.',
        { key, revision: row.revision },
      );
    if (row.enabled === enabled) return;
    await settings.updateMany({
      filter: { key },
      values: {
        enabled,
        revision: row.revision + 1,
        updatedById: actorId || null,
        updatedAt: now,
      },
    });
  }

  /**
   * In `tx`: makes `version` the current version of `key` and marks it ready. The approval's revision
   * guards against an instance that did not take the lock (versioning.md section 9).
   */
  public async makeCurrent(
    tx: DatabaseConnection,
    key: string,
    version: VersionRow,
    publishTest?: ApprovalTestSummary,
  ): Promise<void> {
    const now = this.clock();
    if (version.legacyConflicts)
      throw new ApprovalFlowsError(
        'DRAFT_HAS_CONFLICTS',
        'Review the migrated conflicts before using this version.',
      );
    const flows = tx.repository<FlowRow>(COLLECTIONS.flows);
    await lockFlow(tx, key);
    const row = await flows.findOne({ filter: { key } });
    if (!row)
      throw new ApprovalFlowsError(
        'APPROVAL_FLOW_NOT_FOUND',
        `There is no approval "${key}".`,
        { key },
      );
    const { updatedCount } = await flows.updateMany({
      filter: { key, revision: row.revision },
      values: {
        currentVersionId: version.id,
        revision: row.revision + 1,
        updatedAt: now,
      },
    });
    if (updatedCount !== 1)
      throw new ApprovalFlowsError(
        'APPROVAL_BUSY',
        `Approval "${key}" changed meanwhile.`,
        { key },
      );
    const activated = await tx.repository(COLLECTIONS.versions).updateMany({
      filter: { key, id: version.id, revision: version.revision },
      values: {
        state: 'ready',
      },
    });
    if (publishTest && this.options.extensions?.versionMeta) {
      await this.options.extensions.versionMeta.write(tx, String(version.id), {
        publishTest,
      });
    }
    if (version.source === 'import' || version.source === 'package')
      await tx.repository(COLLECTIONS.deliveries).updateMany({
        filter: (f) =>
          f.and([
            f.string('key').eq(key),
            f.number('versionNo').eq(version.no),
            f.string('hash').notEmpty(),
          ]),
        values: { applied: true, ...deliveryBaseline(version, this.envLists) },
      });
    this.announce(tx, version, 'activated');
    if (activated.updatedCount !== 1)
      throw new ApprovalFlowsError(
        'DRAFT_CHANGED',
        'The version changed before it could be used.',
        { key },
      );
  }

  /** Insert the complete version and allocate its number under the approval row lock. */
  public async insertVersion(
    tx: DatabaseConnection,
    input: NewVersion,
  ): Promise<VersionRow> {
    const now = this.clock();
    const flows = tx.repository<FlowRow>(COLLECTIONS.flows);
    await lockFlow(tx, input.key);
    const existing = await flows.findOne({ filter: { key: input.key } });
    if (!existing) {
      await flows.createOne({
        values: {
          key: input.key,
          currentVersionId: null,
          importHash: input.importHash ?? null,
          revision: 0,
          createdAt: now,
          updatedAt: now,
        },
      });
      await ensureSettings(tx, input.key, now);
    } else if (input.importHash !== undefined)
      await flows.updateMany({
        filter: { key: input.key },
        values: {
          importHash: input.importHash,
          revision: existing.revision + 1,
          updatedAt: now,
        },
      });
    const versions = tx.repository<StoredVersionRow>(COLLECTIONS.versions);
    const [last] = await versions.findMany({
      filter: { key: input.key },
      sort: (sort) => sort.field('no').desc(),
      limit: 1,
      select: (select) => select.fields('no'),
    });
    const no = Math.max(existing?.lastVersionNo ?? 0, last?.no ?? 0) + 1;
    const values = {
      key: input.key,
      no,
      hash: definitionHash(input.files),
      needsPeople: needsPeople(input.files, input.env, this.envLists),
      revision: 0,
      firstUsedAt: null,
      updatedAt: now,
      updatedById: input.authorId,
      parentId: input.parentId,
      source: input.source,
      env: input.env,
      envHash: envHash(input.env),
      state: input.state,
      authorId: input.authorId,
      message: input.message ?? null,
      origin: input.origin ?? null,
      createdAt: now,
    };
    // The files are written by a second statement: Oracle cannot return a text column over 4000 bytes from an
    // insert, and an insert returns every column.
    const { record } = await versions.createOne({
      values: { ...values, files: '{}' },
    });
    await flows.updateMany({
      filter: { key: input.key },
      values: {
        lastVersionNo: no,
        ...(existing?.currentVersionId == null
          ? { currentVersionId: record.id }
          : {}),
      },
    });
    await versions.updateMany({
      filter: { id: record.id },
      values: {
        files: JSON.stringify(input.files),
        compiledHooks: input.compiledHooks ?? null,
      },
    });
    const bindingId = this.options.extensions?.versionMeta
      ? randomUUID()
      : undefined;
    if (this.options.extensions?.versionMeta) {
      await this.options.extensions.versionMeta.write(tx, String(record.id), {
        bindingId,
        ...(input.viaAgent !== undefined ? { viaAgent: input.viaAgent } : {}),
        ...(input.fileMeta !== undefined ? { fileMeta: input.fileMeta } : {}),
      });
    }
    const created: VersionRow = {
      ...values,
      id: record.id,
      files: input.files,
      compiledHooks: input.compiledHooks ?? null,
      ...(bindingId ? { bindingId } : {}),
      ...(input.viaAgent !== undefined ? { viaAgent: input.viaAgent } : {}),
      ...(input.fileMeta !== undefined ? { fileMeta: input.fileMeta } : {}),
    };
    this.announce(tx, created, 'created');
    return created;
  }

  /** Bind a historical version only when a working copy needs it. */
  public async bindVersion(
    version: VersionRow,
    db: DatabaseConnection,
  ): Promise<VersionRow> {
    const store = this.options.extensions?.versionMeta;
    if (!store || version.bindingId) return version;
    return {
      ...version,
      bindingId: await store.ensureBinding(
        db,
        String(version.id),
        randomUUID(),
      ),
    };
  }

  /** The approval row of `key`. */
  public async flow(key: string): Promise<FlowRow | undefined> {
    return this.connection()
      .repository<FlowRow>(COLLECTIONS.flows)
      .findOne({ filter: { key } });
  }

  public async version(
    versionId: string | number,
    connection: DatabaseConnection = this.connection(),
  ): Promise<VersionRow | undefined> {
    const row = await connection
      .repository<StoredVersionRow>(COLLECTIONS.versions)
      .findOne({ filter: { id: versionId } });
    if (!row) return undefined;
    const meta = this.options.extensions?.versionMeta
      ? (
          await this.options.extensions.versionMeta.read(connection, [
            String(row.id),
          ])
        ).get(String(row.id))
      : undefined;
    return {
      ...row,
      files: JSON.parse(row.files) as Record<string, string>,
      ...(meta
        ? {
            bindingId:
              typeof meta.bindingId === 'string' ? meta.bindingId : undefined,
            fileMeta: (meta.fileMeta ?? null) as FileMeta | null,
            legacyConflicts:
              typeof meta.legacyConflicts === 'string'
                ? meta.legacyConflicts
                : null,
            publishTest: (meta.publishTest ??
              null) as ApprovalTestSummary | null,
            uiBroken: meta.uiBroken ?? null,
            viaAgent: meta.viaAgent === true,
          }
        : {}),
    };
  }

  /** The model of a version, for a document locked to it (engine.md section 11). */
  public async model(
    versionId: string | number,
    connection?: DatabaseConnection,
  ): Promise<FlowModel> {
    const version = await this.version(versionId, connection);
    if (!version)
      throw new ApprovalFlowsError(
        'VERSION_NOT_FOUND',
        `There is no approval version ${String(versionId)}.`,
        { versionId: String(versionId) },
      );
    return this.compileVersion(version, connection);
  }

  /** Read the frozen versions needed by one page or reference lookup in a single batch. */
  public async models(
    ids: readonly (string | number)[],
    connection: DatabaseConnection = this.connection(),
  ): Promise<Map<string, FlowModel>> {
    const result = new Map<string, FlowModel>();
    if (!ids.length) return result;
    const rows = await connection
      .repository<StoredVersionRow>(COLLECTIONS.versions)
      .findMany({
        filter: (f) => f.or(ids.map((id) => f.number('id').eq(id))),
      });
    for (const row of rows)
      result.set(
        String(row.id),
        await this.compileVersion(
          {
            ...row,
            files: JSON.parse(row.files) as Record<string, string>,
          },
          connection,
        ),
      );
    return result;
  }

  private readonly titleSafety = new Map<string, boolean>();
  /** The definition hash covers templates, flow and permissions. No document data is read for this check. */
  public async hiddenTitleVersions(key?: string): Promise<(string | number)[]> {
    const versions = await this.connection()
      .repository<StoredVersionRow>(COLLECTIONS.versions)
      .findMany({
        filter: (f) =>
          f.and([
            f.or([
              f.date('firstUsedAt').notEmpty(),
              f.string('state').eq('ready'),
            ]),
            ...(key ? [f.string('key').eq(key)] : []),
          ]),
        select: (s) => s.fields('id', 'hash'),
      });
    const unknown = versions.filter((row) => !this.titleSafety.has(row.hash));
    const hidden = versions
      .filter((row) => this.titleSafety.get(row.hash) === false)
      .map((row) => row.id);
    for (let i = 0; i < unknown.length; i += 100) {
      const batch = unknown.slice(i, i + 100);
      const models = await this.models(batch.map((row) => row.id));
      for (const row of batch) {
        const model = models.get(String(row.id));
        const safe =
          model &&
          model.hash === row.hash &&
          !model.unsafeReferences.has('title');
        if (!safe) hidden.push(row.id);
        if (model && model.hash === row.hash) {
          if (this.titleSafety.size >= 1024) this.titleSafety.clear();
          this.titleSafety.set(row.hash, Boolean(safe));
        }
      }
    }
    return hidden;
  }

  private async compileVersion(
    version: VersionRow,
    connection = this.connection(),
  ): Promise<FlowModel> {
    const model = this.options.compiler.compile(
      version,
      this.options.extensions?.nodeTypes ?? this.options.nodeTypes,
    );
    if (
      [...model.files.keys()].some(isHookFile) &&
      !restoreHooks(model.files, version.compiledHooks)
    ) {
      const artifact = await legacyHooks(model.files);
      await connection
        .repository<StoredVersionRow>(COLLECTIONS.versions)
        .updateMany({
          filter: { id: version.id, revision: version.revision },
          values: { compiledHooks: artifact },
        });
    }
    return { ...model, frozen: Boolean(version.firstUsedAt) };
  }

  /**
   * The version a new document of `key` starts on (architecture.md section 3): in the first phase, the current
   * version whoever starts it. Undefined when the approval has none.
   */
  public async versionFor(
    key: string,
    _initiator?: string,
  ): Promise<FlowModel | undefined> {
    const flow = await this.flow(key);
    const current = id(flow?.currentVersionId);
    const version =
      current === undefined ? undefined : await this.version(current);
    return version?.state === 'ready'
      ? this.compileVersion(version)
      : undefined;
  }

  /** User ids by username, for environment files. */
  /** User ids by username, for the usernames someone here has. */
  public async userIds(
    usernames: readonly string[],
  ): Promise<ReadonlyMap<string, string>> {
    if (usernames.length === 0) return new Map();
    const rows = await this.connection()
      .repository<{ id: string; username: string | null }>(USER_COLLECTION)
      .findMany({
        filter: (filter) => ({
          kind: 'group',
          logic: 'or',
          items: usernames.map((username) =>
            filter.string('username').eq(username),
          ),
        }),
      });
    return new Map(
      rows.flatMap((row) =>
        row.username === null ? [] : [[row.username, String(row.id)] as const],
      ),
    );
  }

  /** Usernames by user id, for the ids someone here has. */
  public async usernames(
    ids: readonly string[],
  ): Promise<ReadonlyMap<string, string>> {
    if (ids.length === 0) return new Map();
    const rows = await this.connection()
      .repository<{ id: string; username: string | null }>(USER_COLLECTION)
      .findMany({
        filter: (filter) => ({
          kind: 'group',
          logic: 'or',
          items: ids.map((id) => filter.string('id').eq(id)),
        }),
      });
    return new Map(
      rows.flatMap((row) =>
        row.username === null ? [] : [[String(row.id), row.username] as const],
      ),
    );
  }
}
