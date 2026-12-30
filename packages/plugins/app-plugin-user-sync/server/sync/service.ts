/** A sync from its start to its history: read, review, preview, confirm, write. The rules are in the package AGENTS.md. */
import { randomUUID } from 'node:crypto';
import { setImmediate, setTimeout as sleep } from 'node:timers/promises';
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
import { buildPlan } from '../plan/build.js';
import { checkSnapshot } from '../plan/snapshot.js';
import { countResults } from '../plan/summary.js';
import type {
  Choice,
  PlanEntry,
  PlannedItem,
  PlanSource,
} from '../plan/types.js';
import { UserSyncSourceError } from '../source-types.js';
import { describeFailure, errorDetails } from '../sources/connection-test.js';
import type { OpenSource, SourceCatalog } from '../sources/catalog.js';
import type { SourceDrafts } from '../sources/drafts.js';
import { fingerprintOf, matchesFingerprint } from '../sources/fingerprint.js';
import {
  closeDraft,
  hasWritten,
  invalidateDraft,
  isHeld,
  writingRun,
} from '../sources/runs.js';
import { userSettings } from '../sources/settings.js';
import { userSyncError, type RequestText } from '../text.js';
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
import { checkChoices, reviewOf } from './review.js';
import {
  batches,
  countColumns,
  countsOf,
  insertAll,
  readItems,
  readRun,
  updateOne,
  USER_LINK_COLUMNS,
  WRITE_BATCH,
  type ItemData,
  type ItemRow,
  type ReviewBase,
  type RunRow,
  type RunSettings,
  type UserLinkRow,
} from './rows.js';

const MINUTE = 60_000;
/** How long a source may take to answer everything. */
export const READ_TIMEOUT_MS: number = 10 * MINUTE;
/** Reading, and saving what was read. Later the process that read must have stopped. */
const DRAFT_DEADLINE_MS = 12 * MINUTE;
/** One user. Longer than a database waits for a lock. */
const USER_DEADLINE_MS = 2 * MINUTE;
const FINISH_DEADLINE_MS = 10 * MINUTE;
const START_ATTEMPTS = 3;
const CONFIRM_ATTEMPTS = 3;
const PREVIEW_ATTEMPTS = 5;
/** How often a sync without anything to write looks whether a change of its source is done. */
const HOLD_POLL_MS = 50;

export interface Actor {
  readonly id: string;
  readonly name: string;
}

export interface RunServiceOptions {
  readonly config: AppConfigAccessor;
  readonly catalog: SourceCatalog;
  readonly drafts: Pick<SourceDrafts, 'settle' | 'resolve' | 'onEnded'>;
  readonly connection: () => DatabaseConnection;
  readonly auth: () => Pick<Auth, 'withTransaction'>;
  readonly permissionSets: () => PermissionSetsApi;
  /** Why a source cannot be synced now. */
  readonly problems: (
    id: string,
    entry: SourceEntry,
  ) => Promise<readonly SourceProblem[]>;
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
  preview(
    text: RequestText,
    runId: string,
    choices: readonly UserChoice[],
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
  const { config, catalog, drafts, log } = options;
  const connection = options.connection;
  /** What this process is doing in the background, by sync. */
  const reading = new Map<string, AbortController>();
  const jobs = new Set<Promise<void>>();
  let stopping = false;
  drafts.onEnded = (runId) => reading.get(runId)?.abort(new SyncStoppedError());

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
  const configBusy = (text: RequestText): ApiError =>
    userSyncError(text, {
      status: 'ABORTED',
      reason: 'USER_SYNC_SOURCE_CHANGED',
      text: 'errors.configBusy',
    });
  const writingError = (text: RequestText, sourceName: string): ApiError =>
    userSyncError(text, {
      status: 'ABORTED',
      reason: 'USER_SYNC_WRITING',
      text: 'errors.writing',
      params: { name: sourceName },
      metadata: { sourceName },
    });
  /** Reads a sync once it is known what earlier changes mean for it, as far as that can be known yet. */
  const settledRun = async (runId: string): Promise<RunRow | undefined> => {
    await drafts.settle();
    const run = await readRun(connection(), runId);
    return run?.status === 'draft' &&
      isHeld(run.invalidReason) &&
      (await drafts.resolve(run))
      ? readRun(connection(), runId)
      : run;
  };
  const requireRun = async (
    text: RequestText,
    runId: string,
  ): Promise<RunRow> => {
    const run = await settledRun(runId);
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

  /** Whether the source still has the settings the draft was read with. The newest ones must be loaded. */
  const sameSource = async (run: RunRow): Promise<boolean> => {
    const entry = catalog.configured().get(run.sourceId);
    return matchesFingerprint(
      entry && catalog.settingsOf(entry, run.sourceId),
      run.settings.sourceKey,
    );
  };

  /** Loads the newest settings, and ends the drafts of sources that changed. */
  const reload = async (): Promise<void> => {
    await config.reload();
    await drafts.settle();
  };

  /** Ends the draft and removes what was read for it when the source has other settings now, or is gone. */
  const invalidatedByChange = async (run: RunRow): Promise<boolean> => {
    await reload();
    if (await sameSource(run)) return false;
    await invalidateDraft(connection(), run.id);
    return true;
  };

  /** The caller's own draft, still valid and read completely. */
  const requireDraft = async (
    text: RequestText,
    runId: string,
    actor: Actor,
  ): Promise<RunRow> => {
    const run = await settledRun(runId);
    if (!run || run.actorId !== actor.id || run.status !== 'draft')
      throw await superseded(text);
    if (isHeld(run.invalidReason)) throw configBusy(text);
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

  const planned = (
    run: Pick<
      RunRow,
      'sourceId' | 'sourceName' | 'settings' | 'complete' | 'startedAt'
    >,
    sources: ReviewBase['sources'],
    users: readonly PlanEntry[],
  ): PlannedItem[] =>
    buildPlan({
      sourceId: run.sourceId,
      sourceName: run.sourceName,
      providerId: run.settings.providerId,
      settings: run.settings.plan,
      complete: run.complete,
      sources,
      now: new Date(run.startedAt).toISOString(),
      users,
    });

  /** Reads the source in the background and turns what it answers into a draft to review. */
  const read = async (
    run: RunRow,
    source: OpenSource,
    controller: AbortController,
  ): Promise<void> => {
    const db = connection();
    const startedAt = Date.now();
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
              includeUsers: true,
              includeDepartments: false,
              signal: controller.signal,
            }))(),
          aborted,
        ]),
      );
      const readRow: RunRow = {
        ...run,
        usersRead: snapshot.users.length,
        complete: snapshot.complete,
        issues: snapshot.issues,
      };
      const draft = await prepare(db, readRow, snapshot.users);
      await checkpoint('read:beforeSave');
      const save = async (transaction: DatabaseConnection) => {
        const updated = await updateOne(
          transaction.query
            .updateTable('userSyncRuns')
            .set({
              phase: 'ready',
              reviewBase: draft.base,
              usersRead: readRow.usersRead,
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
      };
      for (;;) {
        // The source may have changed while it was read: nothing of the other directory is stored then.
        if (await invalidatedByChange(run)) return;
        if (await db.transaction(save)) break;
        // A change that is still being saved may fail, and then the sync goes on.
        const now = await settledRun(run.id);
        if (now?.phase !== 'reading') return;
        if (now.invalidReason && !isHeld(now.invalidReason)) return;
        controller.signal.throwIfAborted();
        await sleep(HOLD_POLL_MS);
      }
      log.info(
        {
          runId: run.id,
          sourceId: run.sourceId,
          users: readRow.usersRead,
          issues: snapshot.issues.length,
          ms: Date.now() - startedAt,
        },
        'A user sync read its source.',
      );
      await checkpoint('read:saved');
      if (!draft.base.hasWrites && draft.base.reviewCount === 0)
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

  /** Compares what was read with the accounts, and numbers the items in the order the pages list them. */
  const prepare = async (
    db: DatabaseConnection,
    run: RunRow,
    users: ReturnType<typeof checkSnapshot>['users'],
  ): Promise<{
    items: ItemRow[];
    base: ReviewBase;
    counts: ReturnType<typeof countResults>;
  }> => {
    const lookup = await lookupOptions(db, run);
    const decisions = await latestDecisions(
      db,
      run.sourceId,
      run.settings.identityKey,
    );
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
      return {
        user,
        externalId,
        base: bases[index],
        alwaysIgnored: isAlwaysIgnored(decision),
        choice: null,
        preset: presetOf(decision),
      };
    });
    const sources: Record<string, PlanSource> = {};
    for (const [id, entry] of catalog.configured())
      sources[id] = {
        name: entry.name,
        syncUsers: userSettings(entry).enabled,
      };
    const items = planned(run, sources, entries)
      .map((item, index) => ({ item, entry: entries[index] }))
      .sort((left, right) => orderOf(left.item) - orderOf(right.item))
      .map(({ item, entry }, position): ItemRow => {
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
    return {
      items,
      counts: countResults(items.map(({ result }) => result)),
      base: {
        sources,
        reviewCount: items.filter(({ data }) => data?.review).length,
        hasWrites: items.some(({ result }) => isWrite(result)),
      },
    };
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
        // Only a draft is compared with its source.
        settings: { ...run.settings, sourceKey: null },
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
      await reload();
      const revision = config.revisions?.().store;
      await checkpoint('confirm:configRead');
      if (!(await sameSource(run))) {
        await invalidateDraft(db, run.id);
        return;
      }
      const draft = await settledRun(run.id);
      if (!draft || draft.status !== 'draft') return;
      const held = isHeld(draft.invalidReason);
      if (draft.invalidReason && !held) return;
      await checkpoint('confirm:draftRead');
      if (held) await sleep(HOLD_POLL_MS);
      else if (
        await registerConfirmation(run.sourceId, run.id, run.actorId, revision)
      ) {
        await checkpoint('confirm:registered');
        const done = await db.transaction(async (transaction) => {
          if (!(await beginWriting(transaction, draft, null))) return false;
          await finishRun(transaction, draft);
          return true;
        });
        // Otherwise the source is being changed or was: the next round tells which.
        if (done) return;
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
        .execute<ItemRow>();
      if (items.length === 0) break;
      for (const item of items) {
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
        position = item.position;
      }
    }
    if (stopping || !(await renew(run.id, FINISH_DEADLINE_MS))) return;
    await checkpoint('write:beforeFinish');
    const counts = await db.transaction((transaction) =>
      finishRun(transaction, run),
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
      !run.invalidReason || isHeld(run.invalidReason)
        ? null
        : catalog.configured().has(run.sourceId)
          ? 'sourceChanged'
          : 'sourceDeleted',
    result: run.result as RunResult | null,
    counts: countsOf(run),
    planVersion: run.planVersion,
    hasWrites: run.reviewBase?.hasWrites ?? false,
    reviewCount: run.reviewBase?.reviewCount ?? 0,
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

  return {
    async start(text, sourceId, actor) {
      // What an earlier change left to do must not end the new draft.
      await reload();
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
      // Departments are not synced yet, so there would be nothing to do.
      if (!users.enabled)
        throw userSyncError(text, {
          status: 'FAILED_PRECONDITION',
          reason: 'USER_SYNC_USERS_OFF',
          text: 'errors.usersOff',
        });
      let source: OpenSource;
      let configRevision: string | undefined;
      try {
        source = catalog.open(sourceId, entry);
        configRevision = config.revisions?.().store;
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
        sourceKey: await fingerprintOf(source.settings),
        configRevision,
        authenticatorReads: source.authenticatorReads,
        syncUsers: true,
        syncDepartments: false,
        plan: {
          linkByUsername: users.linkByUsername,
          linkByEmail: users.linkByEmail,
          createAccounts: users.createAccounts,
          policy: source.policy,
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
      if (run.invalidReason && !isHeld(run.invalidReason))
        throw sourceChanged(text, run.sourceId);
      if (run.phase !== 'ready' || !run.reviewBase) return { users: [] };
      return {
        users: reviewOf(
          run,
          run.reviewBase,
          await readItems(connection(), runId),
        ),
      };
    },

    async preview(text, runId, choices, actor) {
      const db = connection();
      for (let attempt = 1; attempt <= PREVIEW_ATTEMPTS; attempt += 1) {
        const run = await requireDraft(text, runId, actor);
        if (await invalidatedByChange(run))
          throw sourceChanged(text, run.sourceId);
        const base = run.reviewBase;
        if (!base) throw await superseded(text);
        const items = await readItems(db, runId);
        const chosen = checkChoices(text, run, items, choices);
        const plans = planned(
          run,
          base.sources,
          items.map(({ externalId, position, data }) => ({
            ...requireData(data),
            externalId,
            choice: chosen.get(position) ?? null,
          })),
        );
        const next = items.map((item, index): ItemRow => ({
          ...item,
          ...shownPlan(plans[index]),
          data: {
            ...requireData(item.data),
            choice: chosen.get(item.position) ?? null,
            plan: plans[index].plan,
            review: plans[index].review,
          },
        }));
        const changed = next.filter(
          (item, index) => !sameItem(item, items[index]),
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
              reviewBase: { ...base, hasWrites },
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
          for (const batch of batches(changed, WRITE_BATCH))
            await transaction.query
              .deleteFrom('userSyncRunItems')
              .where(
                'id',
                'in',
                batch.map(({ id }) => id),
              )
              .execute();
          await insertAll(transaction, 'userSyncRunItems', changed);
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
      if (!draft) return { ...page, meta: { ...page.meta, planVersion: null } };
      await checkpoint('items:beforeVersion');
      // Read last: that it is still the same proves that all of the above belongs to it.
      const now = await requireRun(text, runId);
      if (now.status === 'draft' && now.planVersion !== query.planVersion)
        throw outdated(text);
      return {
        ...page,
        meta: { ...page.meta, planVersion: query.planVersion ?? null },
      };
    },

    async confirm(text, runId, planVersion, actor) {
      const db = connection();
      const first = await requireDraft(text, runId, actor);
      for (let attempt = 1; attempt <= CONFIRM_ATTEMPTS; attempt += 1) {
        await reload();
        const revision = config.revisions?.().store;
        await checkpoint('confirm:configRead');
        if (!(await sameSource(first))) {
          await invalidateDraft(db, runId);
          throw sourceChanged(text, first.sourceId);
        }
        // Only now: the sync registered below must be the only one that can still write.
        const run = await requireDraft(text, runId, actor);
        if (run.planVersion !== planVersion) throw outdated(text);
        await checkpoint('confirm:draftRead');
        if (
          !(await registerConfirmation(run.sourceId, runId, actor.id, revision))
        )
          continue;
        await checkpoint('confirm:registered');
        const hasWrites = run.reviewBase?.hasWrites ?? false;
        const begun = await db.transaction(async (transaction) => {
          if (!(await beginWriting(transaction, run, planVersion)))
            return false;
          await saveDecisions(
            transaction,
            run,
            await readItems(transaction, runId),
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
      throw configBusy(text);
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

/** What the pages show of a plan. */
function shownPlan({
  result,
  notes,
  changes,
}: PlannedItem): Pick<ItemRow, 'result' | 'notes' | 'changes'> {
  return { result, notes, changes: changes.length ? changes : null };
}

/** Whether two versions of an item say the same. A database may return the keys of JSON in another order. */
function sameItem(left: ItemRow, right: ItemRow): boolean {
  const parts = ({ result, notes, changes, data }: ItemRow): unknown[] => [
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

function requireData(data: ItemData | null): ItemData {
  if (!data) throw new Error('A draft item has no data.');
  return data;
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
