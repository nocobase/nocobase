/** A sync from its start to its history: read, review, preview, confirm, write. The rules are in the package AGENTS.md. */
import { randomUUID } from 'node:crypto';
import { setImmediate } from 'node:timers/promises';
import { isDeepStrictEqual } from 'node:util';

import type { Auth } from '@nocobase/app-plugin-authentication/server';
import type { PermissionSetsApi } from '@nocobase/app-plugin-authorization';
import type { AppConfigAccessor } from '@nocobase/app-server/config';
import type { ApiError } from '@nocobase/app-server/router';
import {
  isUniqueConstraintViolation,
  type DatabaseConnection,
} from '@nocobase/db';
import {
  createServiceToken,
  type ServiceToken,
} from '@nocobase/service-provider';

import type { RunResult, SourceProblem } from '../../shared/contracts.js';
import type {
  DepartmentChoiceInput,
  IgnoredItem,
  ItemKind,
  ListMeta,
  PreviewSummary,
  RunItem,
  RunItemListMeta,
  RunReview,
  RunSource,
  RunSummary,
  RunView,
  UserChoice,
} from '../../shared/runs.js';
import { SOURCES_PATH, type SourceEntry } from '../config.js';
import {
  DepartmentNameTakenError,
  DepartmentPlacementError,
} from '../plan/departments.js';
import { checkSnapshot } from '../plan/snapshot.js';
import { countResults } from '../plan/summary.js';
import type {
  AccountAssignment,
  Choice,
  DepartmentChoice,
  DepartmentReview,
  DepartmentEntry,
  DirectoryBase,
  PlannedItem,
  PlanSource,
} from '../plan/types.js';
import { UserSyncSourceError } from '../source-types.js';
import { describeFailure, errorDetails } from '../sources/connection-test.js';
import type { OpenSource, SourceCatalog } from '../sources/catalog.js';
import {
  closeDraft,
  hasWritten,
  invalidateDraft,
  writingRun,
} from '../sources/runs.js';
import type { DepartmentDirectory } from '../sources/departments.js';
import type { SourceService } from '../sources/service.js';
import {
  departmentSettings,
  placementOf,
  userSettings,
} from '../sources/settings.js';
import { serverText, userSyncError, type RequestText } from '../text.js';
import {
  requireWriting,
  SyncStoppedError,
  writeUser,
  type AccountWriterOptions,
} from './account-writer.js';
import { checkpoint } from './checkpoint.js';
import {
  ignoredItem,
  isAlwaysIgnored,
  keyOf,
  latestDecisions,
  restoreDecisions,
  saveDecisions,
  type DecisionRow,
} from './decisions.js';
import { writeDepartments } from './department-writer.js';
import { readBase } from './directory.js';
import {
  departmentItem,
  planAgain,
  plannedDepartments,
  plannedUsers,
  rootOf,
  shownPlan,
  withCycleChecked,
} from './drafts.js';
import { finishRun, settleInterrupted } from './finish.js';
import {
  lookUpAccounts,
  type LookupOptions,
  type UnrestrictedLookup,
} from './lookup.js';
import {
  listRunItems,
  listRuns,
  listRunSources,
  type RunItemQuery,
  type RunListQuery,
} from './queries.js';
import {
  checkChoices,
  checkDepartmentChoices,
  choiceInvalid,
  departmentReviewOf,
  reviewOf,
} from './review.js';
import {
  countColumns,
  countsOf,
  insertAll,
  readItems,
  readRun,
  replaceAll,
  updateOne,
  USER_LINK_COLUMNS,
  WRITE_BATCH,
  type DepartmentItem,
  type ItemRow,
  type ReviewBase,
  type RunRow,
  type RunSettings,
  type UserItem,
  type UserLinkRow,
} from './rows.js';

const MINUTE = 60_000;
/** How long a source may take to answer everything. */
export const READ_TIMEOUT_MS: number = 10 * MINUTE;
/** Reading, and saving what was read. Later the process that read must have stopped. */
const DRAFT_DEADLINE_MS = 12 * MINUTE;
/** One user. Longer than a database waits for a lock. */
const USER_DEADLINE_MS = 2 * MINUTE;
/** All departments and memberships, which one transaction writes. */
const DEPARTMENTS_DEADLINE_MS = 10 * MINUTE;
const FINISH_DEADLINE_MS = 10 * MINUTE;
const START_ATTEMPTS = 3;
const CONFIRM_ATTEMPTS = 3;
const PREVIEW_ATTEMPTS = 5;

export interface Actor {
  readonly id: string;
  readonly name: string;
}

export interface RunServiceOptions {
  readonly config: AppConfigAccessor;
  readonly catalog: SourceCatalog;
  readonly connection: () => DatabaseConnection;
  /** `undefined` while the department plugin is missing or not enabled. */
  readonly departments: () => DepartmentDirectory | undefined;
  readonly auth: () => Pick<Auth, 'withTransaction'>;
  readonly permissionSets: () => PermissionSetsApi;
  /** Why a source cannot be synced now. */
  readonly problems: (
    id: string,
    entry: SourceEntry,
  ) => Promise<readonly SourceProblem[]>;
  readonly ensureDepartment: SourceService['ensureDepartment'];
  readonly configuredIds: () => ReadonlySet<string>;
  readonly storeWritable: () => boolean;
  readonly log: Readonly<
    Record<'info' | 'warn', (details: object, message: string) => void>
  >;
}

/** What the `/api/userSync` sync and history routes do. */
export interface RunService {
  start(
    text: RequestText,
    sourceId: string,
    actor: Actor,
  ): Promise<{ runId: string }>;
  get(text: RequestText, runId: string): Promise<RunView>;
  review(text: RequestText, runId: string): Promise<RunReview>;
  /** Checks the choices about departments without keeping them. */
  checkReview(
    text: RequestText,
    runId: string,
    choices: readonly DepartmentChoiceInput[],
    actor: Actor,
  ): Promise<void>;
  preview(
    text: RequestText,
    runId: string,
    choices: {
      readonly departments: readonly DepartmentChoiceInput[];
      readonly users: readonly UserChoice[];
    },
    actor: Actor,
  ): Promise<PreviewSummary>;
  items(
    text: RequestText,
    runId: string,
    query: RunItemQuery,
  ): Promise<{ data: readonly RunItem[]; meta: RunItemListMeta }>;
  confirm(
    text: RequestText,
    runId: string,
    planVersion: string,
    actor: Actor,
  ): Promise<{ status: 'writing' | 'finished' }>;
  cancel(text: RequestText, runId: string, actor: Actor): Promise<void>;
  settle(text: RequestText, runId: string): Promise<RunView>;
  list(
    query: RunListQuery,
  ): Promise<{ data: readonly RunSummary[]; meta: ListMeta }>;
  listSources(): Promise<readonly RunSource[]>;
  ignoredItems(
    text: RequestText,
    sourceId: string,
    page: { readonly page: number; readonly pageSize: number },
  ): Promise<{ data: readonly IgnoredItem[]; meta: ListMeta }>;
  restoreIgnored(
    text: RequestText,
    sourceId: string,
    input: { readonly kind: ItemKind; readonly externalIds: readonly string[] },
    actor: Actor,
  ): Promise<void>;
  /** Stops reading at once, and writing after the current user. */
  shutdown(): Promise<void>;
}

export const runServiceToken: ServiceToken<RunService> =
  createServiceToken<RunService>('@nocobase/app-plugin-user-sync/runs');

export function createRunService(options: RunServiceOptions): RunService {
  const { config, catalog, log } = options;
  const connection = options.connection;
  /** What this process is doing in the background, by sync. */
  const reading = new Map<string, AbortController>();
  const jobs = new Set<Promise<void>>();
  let stopping = false;

  const background = (runId: string, work: () => Promise<void>): void => {
    const job = work()
      .catch((error: unknown) => {
        // The sync stays as it is until its deadline passes, and is then ended as interrupted.
        if (!(error instanceof SyncStoppedError))
          log.warn(
            { runId, ...errorDetails(error) },
            'A user sync stopped unexpectedly.',
          );
      })
      .finally(() => jobs.delete(job));
    jobs.add(job);
  };

  const supersededBy = async (): Promise<string | null> => {
    const db = connection();
    const active = await db.query
      .selectFrom('userSyncRuns')
      .select('actorName')
      .where('activeSlot', '=', 1)
      .executeTakeFirst<{ actorName: string }>();
    return active?.actorName ?? null;
  };
  const superseded = async (text: RequestText): Promise<ApiError> => {
    const last = await connection()
      .query.selectFrom('userSyncRuns')
      .select('actorName')
      .where('status', '=', 'finished')
      .orderBy('startedAt', 'desc')
      .limit(1)
      .executeTakeFirst<{ actorName: string }>();
    const actorName = (await supersededBy()) ?? last?.actorName ?? null;
    return userSyncError(text, {
      status: 'ABORTED',
      reason: 'USER_SYNC_RUN_SUPERSEDED',
      text: 'errors.runSuperseded',
      metadata: { actorName },
    });
  };
  const sourceChanged = (text: RequestText, sourceId: string): ApiError =>
    userSyncError(text, {
      status: 'ABORTED',
      reason: 'USER_SYNC_RUN_SOURCE_CHANGED',
      text: 'errors.runSourceChanged',
      metadata: { sourceDeleted: !catalog.configured().has(sourceId) },
    });
  const outdated = (text: RequestText): ApiError =>
    userSyncError(text, {
      status: 'ABORTED',
      reason: 'USER_SYNC_PLAN_OUTDATED',
      text: 'errors.planOutdated',
    });
  const writingError = (text: RequestText, sourceName: string): ApiError =>
    userSyncError(text, {
      status: 'ABORTED',
      reason: 'USER_SYNC_WRITING',
      text: 'errors.writing',
      params: { name: sourceName },
      metadata: { sourceName },
    });
  const requireRun = async (
    text: RequestText,
    runId: string,
  ): Promise<RunRow> => {
    const run = await readRun(connection(), runId);
    if (!run)
      throw userSyncError(text, {
        status: 'NOT_FOUND',
        reason: 'USER_SYNC_RUN_NOT_FOUND',
        text: 'errors.runNotFound',
        metadata: { actorName: await supersededBy() },
      });
    return run;
  };
  const requireEntry = (text: RequestText, id: string): SourceEntry => {
    const entry = catalog.configured().get(id);
    if (!entry)
      throw userSyncError(text, {
        status: 'NOT_FOUND',
        reason: 'USER_SYNC_SOURCE_NOT_FOUND',
        text: 'errors.sourceNotFound',
      });
    return entry;
  };

  /** Whether the source still points at the directory the draft was read from. The newest settings must be loaded. */
  const sameDirectory = (run: RunRow): boolean => {
    const entry = catalog.configured().get(run.sourceId);
    return !!entry && catalog.identityKey(entry) === run.settings.identityKey;
  };

  /** Ends the draft and removes what was read for it when the source points at another directory now, or is gone. */
  const invalidatedByChange = async (run: RunRow): Promise<boolean> => {
    await config.reload();
    if (sameDirectory(run)) return false;
    await invalidateDraft(connection(), run.id);
    return true;
  };

  /** The caller's own draft, still valid and read completely. */
  const requireDraft = async (
    text: RequestText,
    runId: string,
    actor: Actor,
  ): Promise<RunRow> => {
    const run = await readRun(connection(), runId);
    if (!run || run.actorId !== actor.id || run.status !== 'draft')
      throw await superseded(text);
    if (run.invalidReason) throw sourceChanged(text, run.sourceId);
    if (run.phase !== 'ready') throw await superseded(text);
    return run;
  };

  const unrestricted: UnrestrictedLookup = async (db, userIds) => {
    const sets = options.permissionSets().withTransaction(db);
    const keys = (await sets.list())
      .map(({ key }) => key)
      .filter((key) => sets.protection(key)?.unrestricted === true);
    const assignments = (
      await Promise.all(keys.map((key) => sets.listAssignments(key)))
    ).flat();
    // A group of people holding such a set covers its members, whom the assignment does not name.
    if (assignments.some(({ subject }) => subject.type !== 'user')) {
      const found = new Set<string>();
      for (const id of userIds)
        if (
          (await sets.getEffective({ principal: { type: 'user', id } })).some(
            ({ key }) => keys.includes(key),
          )
        )
          found.add(id);
      return found;
    }
    return new Set(assignments.map(({ subject }) => subject.id));
  };

  /** Which records of which source count: those of the directory it points at now, and all once data was written. */
  const validLinks = async (
    current: { readonly id: string; readonly key: string },
    db: DatabaseConnection,
  ): Promise<LookupOptions['isValid']> => {
    const keys = new Map<string, string | null>();
    for (const [id, entry] of catalog.configured())
      keys.set(
        id,
        (await hasWritten(db, id))
          ? null
          : id === current.id
            ? current.key
            : (catalog.identityKey(entry) ?? null),
      );
    return ({ sourceId, identityKey }) => {
      const key = keys.get(sourceId);
      return key === null || key === identityKey;
    };
  };

  const lookupOptions = async (
    db: DatabaseConnection,
    run: Pick<RunRow, 'sourceId' | 'settings'>,
  ): Promise<LookupOptions> => ({
    sourceId: run.sourceId,
    providerId:
      run.settings.connectionMode === 'authenticator'
        ? run.settings.providerId
        : null,
    isValid: await validLinks(
      { id: run.sourceId, key: run.settings.identityKey },
      db,
    ),
    unrestricted,
  });

  /** Reads the source in the background and turns what it answers into a draft to review. */
  const read = async (
    run: RunRow,
    source: OpenSource,
    controller: AbortController,
  ): Promise<void> => {
    const db = connection();
    const startedAt = Date.now();
    const scope = {
      users: run.settings.syncUsers,
      departments: run.settings.syncDepartments,
    };
    const timer = setTimeout(
      () => controller.abort(new UserSyncSourceError('INCOMPLETE')),
      READ_TIMEOUT_MS,
    );
    const aborted = new Promise<never>((_, reject) => {
      controller.signal.addEventListener('abort', () =>
        reject(controller.signal.reason as Error),
      );
    });
    try {
      const snapshot = checkSnapshot(
        await Promise.race([
          (async () =>
            source.type.read(source.connection, {
              options: source.options,
              includeUsers: scope.users,
              includeDepartments: scope.departments,
              signal: controller.signal,
            }))(),
          aborted,
        ]),
        scope,
      );
      const readRow: RunRow = {
        ...run,
        usersRead: snapshot.users.length,
        departmentsRead: snapshot.departments.length,
        complete: snapshot.complete,
        issues: snapshot.issues,
      };
      const draft = await prepare(db, readRow, snapshot);
      await checkpoint('read:beforeSave');
      // The source may have changed while it was read: nothing of the other directory is stored then.
      if (await invalidatedByChange(run)) return;
      const saved = await db.transaction(async (transaction) => {
        const updated = await updateOne(
          transaction.query
            .updateTable('userSyncRuns')
            .set({
              phase: 'ready',
              reviewBase: draft.base,
              usersRead: readRow.usersRead,
              departmentsRead: readRow.departmentsRead,
              complete: readRow.complete,
              issues: readRow.issues,
              ...countColumns(draft.counts),
              deadlineAt: null,
              updatedAt: new Date(),
            })
            .where('id', '=', run.id)
            .where('status', '=', 'draft')
            .where('phase', '=', 'reading')
            .where('invalidReason', 'is', null),
        );
        if (updated)
          await insertAll(transaction, 'userSyncRunItems', draft.items);
        return updated;
      });
      if (!saved) return;
      log.info(
        {
          runId: run.id,
          sourceId: run.sourceId,
          users: readRow.usersRead,
          departments: readRow.departmentsRead,
          issues: snapshot.issues.length,
          ms: Date.now() - startedAt,
        },
        'A user sync read its source.',
      );
      await checkpoint('read:saved');
      const { hasWrites, reviewCount, departmentReviewCount } = draft.base;
      if (!hasWrites && reviewCount + departmentReviewCount === 0)
        await finishUnchanged(run);
      // It may have changed just before that was stored.
      else await invalidatedByChange(run);
    } catch (error) {
      await failReading(run, error, Date.now() - startedAt);
    } finally {
      clearTimeout(timer);
      reading.delete(run.id);
    }
  };

  const failReading = async (
    run: RunRow,
    error: unknown,
    ms: number,
  ): Promise<void> => {
    const failure = describeFailure(error);
    const failed = await closeDraft(connection(), run.id, {
      phase: 'readFailed',
      error: { code: failure.code, text: failure.text },
    });
    // Otherwise the draft was cancelled or replaced, and the failure is only what that caused.
    if (failed)
      log.warn(
        {
          runId: run.id,
          sourceId: run.sourceId,
          code: failure.code,
          ms,
          ...(failure.unexpected === undefined
            ? {}
            : errorDetails(failure.unexpected)),
        },
        'A user sync could not read its source.',
      );
  };

  /** Compares what was read with the accounts and departments, and numbers the items in the order the pages list them. */
  const prepare = async (
    db: DatabaseConnection,
    run: RunRow,
    snapshot: ReturnType<typeof checkSnapshot>,
  ): Promise<{
    items: readonly ItemRow[];
    base: ReviewBase;
    counts: ReturnType<typeof countResults>;
  }> => {
    const decisions = await latestDecisions(
      db,
      run.sourceId,
      run.settings.identityKey,
    );
    const sources: Record<string, PlanSource> = {};
    for (const [id, entry] of catalog.configured())
      sources[id] = {
        name: entry.name,
        syncUsers: userSettings(entry).enabled,
        syncDepartments: departmentSettings(entry).enabled,
      };
    const { directory, entries, assignments } = await prepareDepartments(
      db,
      run,
      sources,
      decisions,
      snapshot.departments,
    );
    let plan: ReturnType<typeof plannedDepartments>;
    try {
      plan = plannedDepartments(run, directory, entries);
    } catch (error) {
      if (error instanceof DepartmentPlacementError)
        throw new UserSyncSourceError(
          'CONFIG_INVALID',
          serverText('errors.parentMissing'),
        );
      if (error instanceof DepartmentNameTakenError)
        throw new UserSyncSourceError(
          'CONFIG_INVALID',
          serverText('errors.departmentToCreateTaken'),
        );
      throw error;
    }
    const draft = await withCycleChecked(
      db,
      options.departments(),
      run,
      directory,
      {
        departments: entries.map((entry, position) =>
          departmentItem(
            run.id,
            position,
            entry.department,
            entry,
            plan!.items[position],
            departmentPresetOf(
              entry.decision,
              plan!.items[position].review,
              directory,
            ),
          ),
        ),
        users: run.settings.syncUsers
          ? await prepareUsers(db, run, {
              users: snapshot.users,
              decisions,
              sources,
              assignments,
              plan,
            })
          : [],
        root: rootOf(plan),
        invalidNames: [],
      },
    );
    const items = [...draft.departments, ...draft.users];
    return {
      items,
      counts: countResults(items.map(({ result }) => result)),
      base: {
        sources,
        reviewCount: draft.users.filter(({ data }) => data?.review).length,
        departmentReviewCount: draft.departments.filter(
          ({ data }) => data?.review,
        ).length,
        hasWrites: items.some(({ result }) => isWrite(result)),
        directory,
        root: draft.root,
        cycle: draft.cycle,
      },
    };
  };

  const prepareDepartments = async (
    db: DatabaseConnection,
    run: RunRow,
    sources: ReviewBase['sources'],
    decisions: ReadonlyMap<string, DecisionRow>,
    departments: ReturnType<typeof checkSnapshot>['departments'],
  ): Promise<{
    directory: DirectoryBase | null;
    entries: readonly (DepartmentEntry & {
      readonly decision: DecisionRow | undefined;
    })[];
    assignments: ReadonlyMap<string, readonly AccountAssignment[]>;
  }> => {
    const placement = run.settings.plan.departments;
    if (!placement)
      return { directory: null, entries: [], assignments: new Map() };
    const connected = options.departments();
    if (!connected)
      throw new UserSyncSourceError(
        'CONFIG_INVALID',
        serverText('errors.departmentsUnavailable'),
      );
    const { base, assignments } = await readBase(
      db,
      connected,
      run.sourceId,
      placement,
      new Map(
        Object.entries(sources).flatMap(([id, { name, syncDepartments }]) =>
          id !== run.sourceId && syncDepartments ? [[id, name]] : [],
        ),
      ),
    );
    const read = new Set(departments.map(({ externalId }) => externalId));
    const gone = Object.keys(base.mapped).filter((id) => !read.has(id));
    return {
      directory: base,
      assignments,
      entries: [
        ...departments.map((department) => ({
          department,
          externalId: department.externalId,
        })),
        ...gone.map((externalId) => ({ department: null, externalId })),
      ].map((entry) => {
        const decision = decisions.get(keyOf('department', entry.externalId));
        return {
          ...entry,
          alwaysIgnored: isAlwaysIgnored(decision),
          choice: null,
          decision,
        };
      }),
    };
  };

  const prepareUsers = async (
    db: DatabaseConnection,
    run: RunRow,
    {
      users,
      decisions,
      sources,
      assignments,
      plan,
    }: {
      readonly users: ReturnType<typeof checkSnapshot>['users'];
      readonly decisions: ReadonlyMap<string, DecisionRow>;
      readonly sources: ReviewBase['sources'];
      readonly assignments: ReadonlyMap<string, readonly AccountAssignment[]>;
      readonly plan: ReturnType<typeof plannedDepartments>;
    },
  ): Promise<UserItem[]> => {
    const lookup = await lookupOptions(db, run);
    const read = new Set(users.map(({ externalId }) => externalId));
    const gone = (
      await db.query
        .selectFrom('userSyncUsers')
        .select([...USER_LINK_COLUMNS])
        .where('sourceId', '=', run.sourceId)
        .execute<UserLinkRow>()
    ).filter(
      (link) =>
        run.complete && !read.has(link.externalId) && lookup.isValid(link),
    );
    const people = [
      ...users.map((user) => ({ user, externalId: user.externalId })),
      ...gone.map(({ externalId }) => ({ user: null, externalId })),
    ];
    const bases = await lookUpAccounts(
      db,
      lookup,
      people.map(({ user, externalId }) => ({
        externalId,
        username: user?.username ?? null,
        email: user?.email ?? null,
      })),
    );
    const entries = people.map(({ user, externalId }, index) => {
      const decision = decisions.get(keyOf('user', externalId));
      const base = bases[index];
      return {
        user,
        externalId,
        base: {
          ...base,
          accounts: base.accounts.map((account) => ({
            ...account,
            assignments: assignments.get(account.id) ?? [],
          })),
        },
        alwaysIgnored: isAlwaysIgnored(decision),
        choice: null,
        preset: presetOf(decision),
      };
    });
    return plannedUsers(run, sources, plan, entries)
      .map((item, index) => ({ item, entry: entries[index] }))
      .sort((left, right) => orderOf(left.item) - orderOf(right.item))
      .map(({ item, entry }, position): UserItem => {
        const missing = entry.user
          ? undefined
          : entry.base.accounts.find(({ id }) => id === entry.base.mappedTo);
        return {
          id: randomUUID(),
          runId: run.id,
          kind: 'user',
          externalId: entry.externalId,
          position,
          name: entry.user?.name ?? missing?.name ?? null,
          username: entry.user?.username ?? missing?.username ?? null,
          email: entry.user?.email ?? shownEmail(missing?.email),
          path: null,
          ...shownPlan(item),
          accountWritten: false,
          departmentWritten: false,
          data: {
            user: entry.user,
            base: entry.base,
            alwaysIgnored: entry.alwaysIgnored,
            preset: item.review ? entry.preset : null,
            choice: null,
            plan: item.plan,
            review: item.review,
          },
        };
      });
  };

  /**
   * Makes the draft the one that may write. A change of the directory reads which sync did this last and invalidates
   * it, so the order of the two saves decides which one goes ahead. Returns `false` when another setting was saved
   * meanwhile and everything has to be checked again.
   */
  const registerConfirmation = async (
    sourceId: string,
    runId: string,
    actor: string,
    revision: string | undefined,
  ): Promise<boolean> => {
    // Without a store nobody can change the directory on the page either.
    if (!options.storeWritable() || !config.update || revision === undefined)
      return true;
    try {
      await config.update(
        [
          {
            op: 'set',
            path: `${SOURCES_PATH}.${sourceId}.confirmedRunId`,
            value: runId,
          },
        ],
        { expectedRevision: revision, actor },
      );
      return true;
    } catch (error) {
      if (isRevisionConflict(error)) return false;
      throw error;
    }
  };

  /**
   * Makes sure of the department the settings of the sync ask for before any account is written: it may have been deleted
   * since, and its name taken. The draft stays, so that it can be confirmed once that is resolved. Returns `false` when
   * the source points at another directory now, or is gone.
   */
  const ensureContainer = async (
    text: RequestText,
    run: RunRow,
    actor: string,
  ): Promise<boolean> => {
    const placement = run.settings.plan.departments;
    if (!placement || placement.containerName === null) return true;
    try {
      return await options.ensureDepartment(
        run.sourceId,
        placement,
        actor,
        () => sameDirectory(run),
      );
    } catch (error) {
      if (error instanceof DepartmentNameTakenError)
        throw userSyncError(text, {
          status: 'ALREADY_EXISTS',
          reason: 'USER_SYNC_DEPARTMENT_NAME_TAKEN',
          text: 'errors.departmentToCreateTaken',
        });
      if (error instanceof DepartmentPlacementError)
        throw userSyncError(text, {
          status: 'FAILED_PRECONDITION',
          reason: 'USER_SYNC_SOURCE_UNAVAILABLE',
          text: 'errors.parentMissing',
          metadata: { problems: ['parentMissing'] },
        });
      throw error;
    }
  };

  /** Turns the draft into the sync being written, together with the choices that led to it. */
  const beginWriting = async (
    db: DatabaseConnection,
    run: RunRow,
    planVersion: string | null,
  ): Promise<boolean> => {
    const now = new Date();
    let update = db.query
      .updateTable('userSyncRuns')
      .set({
        status: 'writing',
        phase: null,
        confirmedAt: now,
        deadlineAt: new Date(now.getTime() + USER_DEADLINE_MS),
        updatedAt: now,
      })
      .where('id', '=', run.id)
      .where('status', '=', 'draft')
      .where('phase', '=', 'ready')
      .where('invalidReason', 'is', null);
    if (planVersion !== null)
      update = update.where('planVersion', '=', planVersion);
    if (!(await updateOne(update))) return false;
    // What is known about another directory ends with the first confirmed sync of this one.
    if (!(await hasWritten(db, run.sourceId)))
      await db.query
        .deleteFrom('userSyncUsers')
        .where('sourceId', '=', run.sourceId)
        .where('identityKey', '!=', run.settings.identityKey)
        .execute();
    return true;
  };

  /** Nothing to write and nothing to ask: the sync ends right after reading, on the same path as a confirmed one. */
  const finishUnchanged = async (run: RunRow): Promise<void> => {
    const db = connection();
    const until = Date.now() + 2 * MINUTE;
    for (;;) {
      await config.reload();
      const revision = config.revisions?.().store;
      await checkpoint('confirm:configRead');
      if (!sameDirectory(run)) {
        await invalidateDraft(db, run.id);
        return;
      }
      const draft = await readRun(db, run.id);
      if (!draft || draft.status !== 'draft' || draft.invalidReason) return;
      await checkpoint('confirm:draftRead');
      if (
        await registerConfirmation(run.sourceId, run.id, run.actorId, revision)
      ) {
        await checkpoint('confirm:registered');
        await db.transaction(async (transaction) => {
          if (await beginWriting(transaction, draft, null))
            await finishRun(transaction, draft);
        });
        return;
      }
      if (Date.now() > until) throw new UserSyncSourceError('INCOMPLETE');
    }
  };

  const renew = (runId: string, ms: number): Promise<boolean> => {
    const now = new Date();
    return updateOne(
      connection()
        .query.updateTable('userSyncRuns')
        .set({ deadlineAt: new Date(now.getTime() + ms), updatedAt: now })
        .where('id', '=', runId)
        .where('status', '=', 'writing'),
    );
  };

  /** Writes user after user. Each one is checked, written and recorded on its own, so one failure stops nothing else. */
  const write = async (run: RunRow): Promise<void> => {
    const db = connection();
    const startedAt = Date.now();
    log.info(
      { runId: run.id, sourceId: run.sourceId },
      'A user sync started writing.',
    );
    const writer: AccountWriterOptions = {
      db,
      auth: options.auth(),
      permissionSets: options.permissionSets,
      lookup: await lookupOptions(db, run),
      runId: run.id,
      identityKey: run.settings.identityKey,
      newAccountSets: run.settings.plan.policy.permissionSets,
    };
    let position = -1;
    for (;;) {
      const items = await db.query
        .selectFrom('userSyncRunItems')
        .selectAll()
        .where('runId', '=', run.id)
        .where('kind', '=', 'user')
        .where('result', 'in', ['create', 'link', 'update'])
        .where('position', '>', position)
        .orderBy('position')
        .limit(WRITE_BATCH)
        .execute<UserItem>();
      if (items.length === 0) break;
      for (const item of items) {
        position = item.position;
        // Only its departments change, which are written together.
        if (item.data?.plan.action === 'none') continue;
        // A synchronous database driver would otherwise keep every other request waiting until the end.
        await setImmediate();
        if (stopping) return;
        if (!(await renew(run.id, USER_DEADLINE_MS))) return;
        await checkpoint('write:beforeUser');
        const outcome = await writeUser(writer, item);
        if (!outcome.written) {
          await recordFailure(run.id, item, outcome.code);
          if (outcome.code === 'WRITE_FAILED')
            log.warn(
              {
                runId: run.id,
                position: item.position,
                ...errorDetails(outcome.error),
              },
              'A user sync could not write a user.',
            );
        }
      }
    }
    const departmentsWritten = await writeDirectory(run);
    if (departmentsWritten === undefined) return;
    if (stopping || !(await renew(run.id, FINISH_DEADLINE_MS))) return;
    await checkpoint('write:beforeFinish');
    const counts = await db.transaction((transaction) =>
      finishRun(transaction, run, {
        markers: departmentsWritten === 'nothing',
      }),
    );
    log.info(
      {
        runId: run.id,
        sourceId: run.sourceId,
        ...counts,
        ms: Date.now() - startedAt,
      },
      'A user sync finished writing.',
    );
  };

  /** `undefined` when the sync must not go on. */
  const writeDirectory = async (
    run: RunRow,
  ): Promise<'nothing' | 'written' | 'failed' | undefined> => {
    const { reviewBase } = run;
    if (!run.settings.syncDepartments || !reviewBase) return 'nothing';
    if (stopping || !(await renew(run.id, DEPARTMENTS_DEADLINE_MS)))
      return undefined;
    await checkpoint('write:beforeDepartments');
    const directory = options.departments();
    if (!directory) throw new Error('The department plugin is not available.');
    const startedAt = Date.now();
    const outcome = await writeDepartments(connection(), directory, {
      ...run,
      reviewBase,
    });
    const details = {
      runId: run.id,
      sourceId: run.sourceId,
      ms: Date.now() - startedAt,
    };
    if (outcome.ok) {
      if (!outcome.written) return 'nothing';
      log.info(details, 'A user sync wrote departments.');
      return 'written';
    }
    log.warn(
      {
        ...details,
        reason: outcome.note.code,
        ...(outcome.error === undefined ? {} : errorDetails(outcome.error)),
      },
      'A user sync could not write departments.',
    );
    return 'failed';
  };

  const recordFailure = (
    runId: string,
    { id }: ItemRow,
    code: string,
  ): Promise<void> =>
    connection().transaction(async (transaction) => {
      await requireWriting(transaction, runId);
      await transaction.query
        .updateTable('userSyncRunItems')
        .set({ result: 'error', notes: [{ code }], changes: null })
        .where('id', '=', id)
        .execute();
    });

  const viewOf = (text: RequestText, run: RunRow): RunView => ({
    id: run.id,
    sourceId: run.sourceId,
    sourceName: run.sourceName,
    sourceTypeLabel: run.settings.sourceTypeLabel,
    connectionMode: run.settings.connectionMode,
    actorName: run.actorName,
    status: run.status,
    phase: run.phase,
    error: run.error
      ? {
          code: run.error.code,
          message: text(run.error.text).slice(0, 500),
        }
      : null,
    invalidReason:
      run.invalidReason && !catalog.configured().has(run.sourceId)
        ? 'sourceDeleted'
        : run.invalidReason,
    result: run.result as RunResult | null,
    counts: countsOf(run),
    planVersion: run.planVersion,
    hasWrites: run.reviewBase?.hasWrites ?? false,
    reviewCount: run.reviewBase?.reviewCount ?? 0,
    departmentReviewCount: run.reviewBase?.departmentReviewCount ?? 0,
    usersRead: run.settings.syncUsers ? run.usersRead : null,
    departmentsRead: run.settings.syncDepartments ? run.departmentsRead : null,
    complete: run.complete,
    issues: run.issues ?? [],
    overdue:
      run.deadlineAt !== null &&
      (run.status === 'writing' || run.phase === 'reading') &&
      new Date(run.deadlineAt) < new Date(),
    syncUsers: run.settings.syncUsers,
    syncDepartments: run.settings.syncDepartments,
    startedAt: new Date(run.startedAt).toISOString(),
    finishedAt: run.finishedAt ? new Date(run.finishedAt).toISOString() : null,
  });

  const readDraft = async (
    runId: string,
  ): Promise<{ departments: DepartmentItem[]; users: UserItem[] }> => ({
    departments: await readItems(connection(), runId, 'department'),
    users: await readItems(connection(), runId, 'user'),
  });

  /** Plans the draft with what was chosen. Refuses choices that cannot be made. */
  const planWith = (
    text: RequestText,
    run: RunRow,
    base: ReviewBase,
    items: Awaited<ReturnType<typeof readDraft>>,
    choices: Parameters<RunService['preview']>[2],
  ): ReturnType<typeof planAgain> => {
    const planned = planAgain(run, base, items, {
      departments: checkDepartmentChoices(
        text,
        items.departments,
        choices.departments,
      ),
      users: checkChoices(text, run, items.users, choices.users),
    });
    if (planned.invalidNames.length)
      throw choiceInvalid(text, 'department', planned.invalidNames);
    return planned;
  };

  return {
    async start(text, sourceId, actor) {
      await config.reload();
      const entry = requireEntry(text, sourceId);
      const problems = await options.problems(sourceId, entry);
      if (problems.length)
        throw userSyncError(text, {
          status: 'FAILED_PRECONDITION',
          reason: 'USER_SYNC_SOURCE_UNAVAILABLE',
          text: 'errors.sourceUnavailable',
          metadata: { problems },
        });
      const users = userSettings(entry);
      const departments = departmentSettings(entry);
      let source: OpenSource;
      try {
        source = catalog.open(sourceId, entry);
      } catch (error) {
        const failure = describeFailure(error);
        if (failure.unexpected !== undefined)
          log.warn(
            { sourceId, ...errorDetails(failure.unexpected) },
            'A sync source could not be opened.',
          );
        throw userSyncError(text, {
          status: 'FAILED_PRECONDITION',
          reason: 'USER_SYNC_CONNECTION_FAILED',
          text:
            typeof failure.text === 'string'
              ? { literal: failure.text }
              : failure.text,
          metadata: { code: failure.code },
        });
      }
      await checkpoint('start:configRead');
      const now = new Date();
      const settings: RunSettings = {
        sourceTypeLabel: text(source.type.label),
        connectionMode: source.identity.mode,
        authenticator: source.identity.authenticator,
        identity: source.identity.values,
        identityKey: source.identity.key,
        providerId: source.providerId,
        syncUsers: users.enabled,
        syncDepartments: departments.enabled,
        plan: {
          linkByUsername: users.linkByUsername,
          linkByEmail: users.linkByEmail,
          createAccounts: users.createAccounts,
          policy: source.policy,
          departments: placementOf(departments),
        },
      };
      const run: RunRow = {
        id: randomUUID(),
        sourceId,
        sourceName: entry.name,
        status: 'draft',
        phase: 'reading',
        result: null,
        error: null,
        invalidReason: null,
        actorId: actor.id,
        actorName: actor.name,
        settings,
        reviewBase: null,
        planVersion: null,
        usersRead: 0,
        departmentsRead: 0,
        complete: false,
        issues: null,
        createdCount: 0,
        linkedCount: 0,
        updatedCount: 0,
        errorCount: 0,
        ignoredCount: 0,
        reminderCount: 0,
        startedAt: now,
        finishedAt: null,
        deadlineAt: new Date(now.getTime() + DRAFT_DEADLINE_MS),
      };
      const db = connection();
      for (let attempt = 1; ; attempt += 1) {
        const writing = await writingRun(db);
        if (writing) {
          if (!writing.overdue || !(await settleInterrupted(db, writing.runId)))
            throw writingError(text, writing.sourceName);
          log.warn(
            { runId: writing.runId, sourceId: writing.sourceId },
            'A user sync was interrupted while writing.',
          );
        }
        try {
          // Not in one transaction: with no draft to delete, MySQL would lock the gap and two starts would block each
          // other's insert.
          await db.query
            .deleteFrom('userSyncRuns')
            .where('activeSlot', '=', 1)
            .where('status', '=', 'draft')
            .execute();
          await db.query
            .insertInto('userSyncRuns')
            .values({ ...run, activeSlot: 1, updatedAt: now })
            .execute();
          break;
        } catch (error) {
          // Somebody else started or confirmed one at the same moment, or is still saving what the old draft read.
          if (attempt < START_ATTEMPTS) continue;
          if (!isUniqueConstraintViolation(error)) throw error;
          const other = await writingRun(db);
          throw other
            ? writingError(text, other.sourceName)
            : await superseded(text);
        }
      }
      for (const [id, controller] of reading)
        if (id !== run.id) controller.abort(new SyncStoppedError());
      const controller = new AbortController();
      reading.set(run.id, controller);
      background(run.id, () => read(run, source, controller));
      return { runId: run.id };
    },

    get: async (text, runId) => viewOf(text, await requireRun(text, runId)),

    async review(text, runId) {
      const run = await requireRun(text, runId);
      if (run.status !== 'draft') throw await superseded(text);
      if (run.invalidReason) throw sourceChanged(text, run.sourceId);
      if (run.phase !== 'ready' || !run.reviewBase)
        return { departments: [], levels: [], users: [] };
      const items = await readDraft(runId);
      const { plan, departments } = planAgain(
        run,
        run.reviewBase,
        { departments: items.departments, users: [] },
        NO_CHOICES,
      );
      return {
        ...(plan
          ? departmentReviewOf(text, run.reviewBase, departments, plan)
          : { departments: [], levels: [] }),
        users: reviewOf(run, run.reviewBase, items.users),
      };
    },

    async checkReview(text, runId, choices, actor) {
      const run = await requireDraft(text, runId, actor);
      if (await invalidatedByChange(run))
        throw sourceChanged(text, run.sourceId);
      if (!run.reviewBase) throw await superseded(text);
      const departments = await readItems(connection(), runId, 'department');
      planWith(
        text,
        run,
        run.reviewBase,
        { departments, users: [] },
        {
          departments: choices,
          users: [],
        },
      );
    },

    async preview(text, runId, choices, actor) {
      const db = connection();
      for (let attempt = 1; attempt <= PREVIEW_ATTEMPTS; attempt += 1) {
        const run = await requireDraft(text, runId, actor);
        if (await invalidatedByChange(run))
          throw sourceChanged(text, run.sourceId);
        const base = run.reviewBase;
        if (!base) throw await superseded(text);
        const items = await readDraft(runId);
        const draft = await withCycleChecked(
          db,
          options.departments(),
          run,
          base.directory,
          planWith(text, run, base, items, choices),
        );
        const before: readonly ItemRow[] = [
          ...items.departments,
          ...items.users,
        ];
        const next: readonly ItemRow[] = [...draft.departments, ...draft.users];
        const changed = next.filter(
          (item, index) => !sameItem(item, before[index]),
        );
        const counts = countResults(next.map(({ result }) => result));
        const hasWrites = next.some(({ result }) => isWrite(result));
        const planVersion = randomUUID();
        const published = await db.transaction(async (transaction) => {
          let update = transaction.query
            .updateTable('userSyncRuns')
            .set({
              planVersion,
              ...countColumns(counts),
              reviewBase: {
                ...base,
                hasWrites,
                root: draft.root,
                cycle: draft.cycle,
              },
              updatedAt: new Date(),
            })
            .where('id', '=', runId)
            .where('status', '=', 'draft')
            .where('phase', '=', 'ready')
            .where('invalidReason', 'is', null);
          // Another tab may have published a preview since the items were read.
          update =
            run.planVersion === null
              ? update.where('planVersion', 'is', null)
              : update.where('planVersion', '=', run.planVersion);
          if (!(await updateOne(update))) return false;
          await replaceAll(transaction, 'userSyncRunItems', changed);
          return true;
        });
        if (published)
          return {
            planVersion,
            hasWrites,
            counts: countsOf({ ...run, ...columnsOf(counts) }),
          };
      }
      throw outdated(text);
    },

    async items(text, runId, query) {
      const run = await requireRun(text, runId);
      const draft = run.status === 'draft';
      if (
        draft &&
        (!query.planVersion || query.planVersion !== run.planVersion)
      )
        throw outdated(text);
      const page = await listRunItems(connection(), runId, query);
      if (!draft)
        return {
          ...page,
          meta: { ...page.meta, planVersion: null, root: null },
        };
      await checkpoint('items:beforeVersion');
      // Read last: that it is still the same proves that all of the above belongs to it.
      const now = await requireRun(text, runId);
      if (now.status === 'draft' && now.planVersion !== query.planVersion)
        throw outdated(text);
      return {
        ...page,
        meta: {
          ...page.meta,
          planVersion: query.planVersion ?? null,
          root:
            query.kind === 'department' ? (run.reviewBase?.root ?? null) : null,
        },
      };
    },

    async confirm(text, runId, planVersion, actor) {
      const db = connection();
      const first = await requireDraft(text, runId, actor);
      for (let attempt = 1; attempt <= CONFIRM_ATTEMPTS; attempt += 1) {
        await config.reload();
        const revision = config.revisions?.().store;
        await checkpoint('confirm:configRead');
        if (!sameDirectory(first)) {
          await db.query
            .deleteFrom('userSyncRuns')
            .where('id', '=', runId)
            .where('status', '=', 'draft')
            .execute();
          throw sourceChanged(text, first.sourceId);
        }
        // Only now: the sync registered below must be the only one that can still write.
        const run = await requireDraft(text, runId, actor);
        if (run.planVersion !== planVersion) throw outdated(text);
        await checkpoint('confirm:draftRead');
        const hasWrites = run.reviewBase?.hasWrites ?? false;
        // The next attempt says that the source changed.
        if (hasWrites && !(await ensureContainer(text, run, actor.id)))
          continue;
        if (
          !(await registerConfirmation(run.sourceId, runId, actor.id, revision))
        )
          continue;
        await checkpoint('confirm:registered');
        const begun = await db.transaction(async (transaction) => {
          if (!(await beginWriting(transaction, run, planVersion)))
            return false;
          await saveDecisions(
            transaction,
            run,
            run.reviewBase?.directory ?? null,
            [
              ...(await readItems(transaction, runId, 'department')),
              ...(await readItems(transaction, runId, 'user')),
            ],
          );
          if (!hasWrites) await finishRun(transaction, run);
          return true;
        });
        if (!begun) {
          await requireDraft(text, runId, actor);
          throw outdated(text);
        }
        if (!hasWrites) return { status: 'finished' };
        background(runId, () => write(run));
        return { status: 'writing' };
      }
      throw userSyncError(text, {
        status: 'ABORTED',
        reason: 'USER_SYNC_SOURCE_CHANGED',
        text: 'errors.configBusy',
      });
    },

    async cancel(text, runId, actor) {
      const db = connection();
      const deleted = await db.query
        .deleteFrom('userSyncRuns')
        .where('id', '=', runId)
        .where('status', '=', 'draft')
        .where('actorId', '=', actor.id)
        .execute();
      if (deleted.deletedCount) {
        reading.get(runId)?.abort(new SyncStoppedError());
        return;
      }
      const run = await readRun(db, runId);
      if (run?.status === 'writing') throw writingError(text, run.sourceName);
      if (run?.status === 'draft') throw await superseded(text);
    },

    async settle(text, runId) {
      if (await settleInterrupted(connection(), runId))
        log.warn({ runId }, 'A user sync was interrupted while writing.');
      return viewOf(text, await requireRun(text, runId));
    },

    list: (query) =>
      listRuns(
        connection(),
        query,
        catalog.configured(),
        options.configuredIds(),
      ),
    listSources: () =>
      listRunSources(
        connection(),
        catalog.configured(),
        options.configuredIds(),
      ),

    async ignoredItems(text, sourceId, { page, pageSize }) {
      const entry = requireEntry(text, sourceId);
      const ignored = [
        ...(
          await latestDecisions(
            connection(),
            sourceId,
            catalog.identityKey(entry),
          )
        ).values(),
      ]
        .filter(isAlwaysIgnored)
        .reverse();
      return {
        data: ignored
          .slice((page - 1) * pageSize, page * pageSize)
          .map(ignoredItem),
        meta: { total: ignored.length, page, pageSize },
      };
    },

    async restoreIgnored(text, sourceId, { kind, externalIds }, actor) {
      const entry = requireEntry(text, sourceId);
      const db = connection();
      const latest = await latestDecisions(
        db,
        sourceId,
        catalog.identityKey(entry),
      );
      await restoreDecisions(
        db,
        externalIds.flatMap((externalId) => {
          const decision = latest.get(keyOf(kind, externalId));
          return decision && isAlwaysIgnored(decision) ? [decision.id] : [];
        }),
        actor,
      );
    },

    async shutdown() {
      stopping = true;
      for (const controller of reading.values())
        controller.abort(new UserSyncSourceError('INCOMPLETE'));
      await Promise.all(jobs);
    },
  };
}

const NO_CHOICES = { departments: new Map(), users: new Map() };

/** Whether two versions of an item say the same. A database may return the keys of JSON in another order. */
function sameItem(left: ItemRow, right: ItemRow): boolean {
  const parts = ({
    name,
    path,
    result,
    notes,
    changes,
    data,
  }: ItemRow): unknown[] => [
    name,
    path,
    result,
    notes,
    changes,
    data?.plan,
    data?.choice,
  ];
  return isDeepStrictEqual(parts(left), parts(right));
}

/** Reviewed users first, then in the order of what happens to them. */
function orderOf({ result, review }: PlannedItem): number {
  if (review) return 0;
  return result === null
    ? 9
    : ['create', 'link', 'update', 'ignore', 'error', 'reminder'].indexOf(
        result,
      ) + 1;
}

const isWrite = (result: ItemRow['result']): boolean =>
  result === 'create' || result === 'link' || result === 'update';

function presetOf(decision: DecisionRow | undefined): Choice | null {
  return decision?.action === 'link' || decision?.action === 'create'
    ? { action: decision.action, targetId: decision.targetId }
    : null;
}

/**
 * Only for the same conflict: once the existing department was renamed, or another one is in the way, the earlier
 * choice says nothing about this one.
 */
function departmentPresetOf(
  decision: DecisionRow | undefined,
  review: DepartmentReview | null,
  directory: DirectoryBase | null,
): DepartmentChoice | null {
  if (decision?.action !== 'rename' || !review) return null;
  const { existingId } = review;
  const existing = directory?.departments.find(({ id }) => id === existingId);
  return existing &&
    decision.matches.some(
      ({ id, name }) => id === existingId && name === existing.name,
    )
    ? { action: 'rename', newName: decision.newName }
    : null;
}

function columnsOf(
  counts: ReturnType<typeof countResults>,
): Pick<
  RunRow,
  | 'createdCount'
  | 'linkedCount'
  | 'updatedCount'
  | 'errorCount'
  | 'ignoredCount'
  | 'reminderCount'
> {
  return {
    createdCount: counts.create,
    linkedCount: counts.link,
    updatedCount: counts.update,
    errorCount: counts.error,
    ignoredCount: counts.ignore,
    reminderCount: counts.reminder,
  };
}

function shownEmail(email: string | undefined): string | null {
  return email && !email.toLowerCase().endsWith('.invalid') ? email : null;
}

function isRevisionConflict(error: unknown): boolean {
  return (
    error instanceof Error &&
    'code' in error &&
    error.code === 'CONFIG_REVISION_CONFLICT'
  );
}
