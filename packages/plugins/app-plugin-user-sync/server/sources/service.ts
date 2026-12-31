import { randomBytes, randomUUID } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';

import {
  namedEntryConfig,
  type AppConfigAccessor,
  type NamedEntryChangePlan,
} from '@nocobase/app-server/config';
import type { DatabaseConnection } from '@nocobase/db';
import {
  createServiceToken,
  type ServiceToken,
} from '@nocobase/service-provider';

import type {
  AuthenticatorChoice,
  DefaultsPreview,
  DepartmentSettings,
  ParentDepartment,
  SourceChange,
  SourceDetail,
  SourceInput,
  SourceListMeta,
  SourceProblem,
  SourceSummary,
  SourceTypeListMeta,
  SourceTypeView,
} from '../../shared/contracts.js';
import {
  isEmpty,
  isGroup,
  valueAt,
  withValue,
  type Values,
} from '../../shared/values.js';
import { SOURCES_PATH, type SourceEntry } from '../config.js';
import {
  DepartmentNameTakenError,
  DepartmentPlacementError,
} from '../plan/departments.js';
import type { DepartmentPlacement } from '../plan/types.js';
import { checkpoint } from '../sync/checkpoint.js';
import { isAlwaysIgnored, latestDecisions } from '../sync/decisions.js';
import {
  createContainer,
  missingContainer,
} from '../sync/department-writer.js';
import type {
  UserSyncSourceType,
  UserSyncSourceTypeRegistry,
} from '../source-types.js';
import { invalidSetting, userSyncError, type RequestText } from '../text.js';
import type {
  DefaultsPreviewInput,
  SourceListQuery,
  SourceTestInput,
} from '../schemas.js';
import {
  describeFailure,
  errorDetails,
  testConnection,
  type SourceFailure,
} from './connection-test.js';
import { authenticatorLabel, type SourceCatalog } from './catalog.js';
import type { DepartmentDirectory } from './departments.js';
import {
  departmentsOf,
  forgetSource,
  hasWritten,
  invalidateDraft,
  lastRunOf,
  writingRun,
  writtenIdentity,
} from './runs.js';
import {
  checkSettings,
  describeField,
  departmentSettings,
  placementOf,
  secretsToEnterAgain,
  userSettings,
  visibleSettings,
  type CheckedSettings,
} from './settings.js';

/** How often one person may test a connection: each test reaches a system outside the application. */
const TESTS_PER_MINUTE = 10;
/** How often a save is tried again when another setting of the application was saved meanwhile. */
const SAVE_ATTEMPTS = 3;

export interface SourceServiceOptions {
  readonly config: AppConfigAccessor;
  readonly types: UserSyncSourceTypeRegistry;
  readonly catalog: SourceCatalog;
  readonly connection: () => DatabaseConnection;
  /** The department plugin's directory, while that plugin is enabled. */
  readonly departments: () => DepartmentDirectory | undefined;
  /** Counts a connection test and returns how many the person has run in the current minute. */
  readonly countTest: (userId: string) => Promise<number>;
  /** Runs `run` while nothing else runs under this name, in any instance of the application. */
  readonly exclusive: <T>(name: string, run: () => Promise<T>) => Promise<T>;
  readonly warn: (details: object, message: string) => void;
}

/** What the `/api/userSync` source routes do. */
export interface SourceService {
  list(
    text: RequestText,
    query: SourceListQuery,
  ): Promise<{ data: readonly SourceSummary[]; meta: SourceListMeta }>;
  get(text: RequestText, id: string): Promise<SourceDetail>;
  create(
    text: RequestText,
    input: SourceInput,
    actor: string,
  ): Promise<SourceDetail>;
  update(
    text: RequestText,
    id: string,
    change: SourceChange,
    actor: string,
  ): Promise<SourceDetail>;
  remove(text: RequestText, id: string, actor: string): Promise<void>;
  test(text: RequestText, input: SourceTestInput, actor: string): Promise<void>;
  listTypes(text: RequestText): {
    data: readonly SourceTypeView[];
    meta: SourceTypeListMeta;
  };
  previewDefaults(
    text: RequestText,
    type: string,
    input: DefaultsPreviewInput,
  ): DefaultsPreview;
  parentDepartments(
    text: RequestText,
    sourceId?: string,
  ): Promise<readonly ParentDepartment[]>;
  /** Why a source cannot be synced now; nothing when it can. */
  readonly problems: (
    id: string,
    entry: SourceEntry,
  ) => Promise<readonly SourceProblem[]>;
  /**
   * Makes sure that the department `placement` asks for exists, unless `valid`, asked with the newest configuration,
   * refuses; the source is not saved or removed meanwhile. Throws when its name is taken or its parent is gone.
   */
  readonly ensureDepartment: (
    id: string,
    placement: DepartmentPlacement,
    actor: string,
    valid: () => boolean,
  ) => Promise<boolean>;
  readonly configuredIds: () => ReadonlySet<string>;
  readonly storeWritable: () => boolean;
}

export const sourceServiceToken: ServiceToken<SourceService> =
  createServiceToken<SourceService>('@nocobase/app-plugin-user-sync/sources');

export function createSourceService(
  options: SourceServiceOptions,
): SourceService {
  const { config, types } = options;
  const entries = namedEntryConfig(config, SOURCES_PATH);

  const { catalog } = options;
  const configured = () => catalog.configured();
  const requireEntry = (text: RequestText, id: string): SourceEntry => {
    const entry = configured().get(id);
    if (!entry)
      throw userSyncError(text, {
        status: 'NOT_FOUND',
        reason: 'USER_SYNC_SOURCE_NOT_FOUND',
        text: 'errors.sourceNotFound',
      });
    return entry;
  };
  const requireType = (text: RequestText, type: string): UserSyncSourceType => {
    const definition = types.get(type);
    if (!definition)
      throw invalidSetting(text, 'sourceType', 'errors.typeUnknown');
    return definition;
  };

  const linkedAuthenticator = (
    entry: Pick<SourceEntry, 'authenticator' | 'sourceType'>,
  ) => catalog.linkedAuthenticator(entry);

  const storeWritable = (): boolean =>
    !!config.update &&
    config
      .namedEntries?.()
      .some(({ path, writable }) => path === SOURCES_PATH && writable) === true;

  /** Why a department cannot be the parent of what a source syncs, or `undefined`. */
  const parentProblem = async (
    parentId: string,
    sourceId: string | undefined,
  ): Promise<'missing' | 'own' | undefined> => {
    const ancestorIds = (await options.departments()?.find([parentId]))?.get(
      parentId,
    );
    if (!ancestorIds) return 'missing';
    if (!sourceId) return undefined;
    const own = await departmentsOf(options.connection(), sourceId);
    return [parentId, ...ancestorIds].some((id) => own.has(id))
      ? 'own'
      : undefined;
  };

  /** Data was written for another external ID: matching by the new one would give accounts to the wrong people. */
  const identityChanged = async (
    id: string,
    entry: SourceEntry,
  ): Promise<boolean> => {
    const written = await writtenIdentity(options.connection(), id);
    const key = written && catalog.identityKey(entry);
    return !!key && key !== written;
  };

  const problemsOf = async (
    id: string,
    entry: SourceEntry,
  ): Promise<SourceProblem[]> => {
    if (!types.get(entry.sourceType)) return ['pluginDisabled'];
    const problems: SourceProblem[] = [];
    if (entry.connectionMode === 'authenticator' && !linkedAuthenticator(entry))
      problems.push('authenticatorMissing');
    else if (await identityChanged(id, entry)) problems.push('identityChanged');
    if (!departmentSettings(entry).enabled) return problems;
    if (!options.departments())
      problems.push(
        userSettings(entry).enabled
          ? 'departmentPluginOff'
          : 'departmentPluginOffOnly',
      );
    else if (
      entry.departments?.parentId &&
      (await parentProblem(entry.departments.parentId, id))
    )
      problems.push('parentMissing');
    return problems;
  };

  const shownLabels = (
    text: RequestText,
    entry: SourceEntry,
  ): Pick<SourceSummary, 'sourceTypeLabel' | 'authenticatorLabel'> => {
    const type = types.get(entry.sourceType);
    const authenticator = linkedAuthenticator(entry);
    return {
      sourceTypeLabel: type
        ? text(type.label)
        : (entry.sourceTypeLabel ?? entry.sourceType),
      authenticatorLabel:
        entry.connectionMode !== 'authenticator' || !entry.authenticator
          ? null
          : authenticator
            ? authenticatorLabel(entry.authenticator, authenticator)
            : (entry.authenticatorLabel ?? entry.authenticator),
    };
  };

  const describe = async (
    text: RequestText,
    id: string,
    entry: SourceEntry,
  ): Promise<SourceDetail> => {
    const db = options.connection();
    const type = types.get(entry.sourceType);
    const writing = await writingRun(db);
    return {
      id,
      name: entry.name,
      sourceType: entry.sourceType,
      ...shownLabels(text, entry),
      connectionMode: entry.connectionMode,
      authenticator: entry.authenticator ?? null,
      // Without the plugin nothing tells which settings are secret, so none are shown.
      connection: visibleSettings(
        type?.connectionFields ?? [],
        entry.connection,
      ),
      options: visibleSettings(type?.optionFields ?? [], entry.options),
      users: userSettings(entry),
      departments: departmentSettings(entry),
      createdAt: entry.createdAt ?? new Date(0).toISOString(),
      identityLocked: writing?.sourceId === id || (await hasWritten(db, id)),
      version: entry.version ?? '',
      problems: await problemsOf(id, entry),
      ignoredCount: [
        ...(await latestDecisions(db, id, catalog.identityKey(entry))).values(),
      ].filter(isAlwaysIgnored).length,
    };
  };

  /** Checks everything about a source and returns the entry to save. */
  const checked = async (
    text: RequestText,
    id: string,
    input: SourceInput,
    existing?: { readonly id: string; readonly entry: SourceEntry },
  ): Promise<SourceEntry> => {
    const type = requireType(text, input.sourceType);
    const others = [...configured()].filter(([id]) => id !== existing?.id);
    const name = input.name.trim();
    if (others.some(([, other]) => sameName(other.name, name)))
      throw userSyncError(text, {
        status: 'ALREADY_EXISTS',
        reason: 'USER_SYNC_SOURCE_NAME_TAKEN',
        text: 'errors.nameTaken',
        metadata: { path: 'name' },
      });
    const linked =
      input.connectionMode === 'authenticator'
        ? checkAuthenticator(text, type, input, others, existing?.entry)
        : {};
    if (input.connectionMode === 'standalone' && !type.connectionFields?.length)
      throw invalidSetting(text, 'connectionMode', 'errors.modeUnsupported');

    const settings = {
      connection:
        input.connectionMode === 'standalone'
          ? checkSettings(
              text,
              'connection',
              type.connectionFields ?? [],
              input.connection ?? {},
              existing?.entry.connection,
            )
          : undefined,
      options: checkSettings(
        text,
        'options',
        // The form does not show what does not apply, so nobody could correct it. It is checked once it applies again.
        type.optionFields.map((field) =>
          field.onlyFor && !input[field.onlyFor].enabled
            ? { ...field, required: false, validate: undefined }
            : field,
        ),
        input.options ?? {},
        existing?.entry.options,
      ),
    };
    requireSecrets(text, type, settings, existing?.entry);
    checkUsers(text, input);
    await checkDepartments(text, id, input.departments, existing);

    return {
      name,
      sourceType: type.type,
      sourceTypeLabel: text(type.label),
      connectionMode: input.connectionMode,
      ...linked,
      ...(settings.connection
        ? { connection: settings.connection.values }
        : {}),
      options: settings.options.values,
      users: input.users,
      departments: {
        enabled: input.departments.enabled,
        createDepartment: input.departments.createDepartment,
        ...(input.departments.parentId
          ? { parentId: input.departments.parentId }
          : {}),
        ...(input.departments.departmentName?.trim()
          ? { departmentName: input.departments.departmentName.trim() }
          : {}),
      },
      createdAt: existing?.entry.createdAt ?? new Date().toISOString(),
      ...(existing?.entry.confirmedRunId
        ? { confirmedRunId: existing.entry.confirmedRunId }
        : {}),
      version: randomUUID(),
    };
  };

  const checkAuthenticator = (
    text: RequestText,
    type: UserSyncSourceType,
    input: SourceInput,
    others: readonly (readonly [string, SourceEntry])[],
    saved: SourceEntry | undefined,
  ): Pick<SourceEntry, 'authenticator' | 'authenticatorLabel'> => {
    if (!type.authenticator)
      throw invalidSetting(text, 'connectionMode', 'errors.modeUnsupported');
    const name = input.authenticator;
    if (!name)
      throw invalidSetting(
        text,
        'authenticator',
        'errors.authenticatorRequired',
      );
    if (
      others.some(
        ([, other]) =>
          other.connectionMode === 'authenticator' &&
          other.authenticator === name,
      )
    )
      throw userSyncError(text, {
        status: 'ALREADY_EXISTS',
        reason: 'USER_SYNC_AUTHENTICATOR_TAKEN',
        text: 'errors.authenticatorTaken',
        metadata: { path: 'authenticator' },
      });
    const found = linkedAuthenticator({
      authenticator: name,
      sourceType: type.type,
    });
    if (found)
      return {
        authenticator: name,
        authenticatorLabel: authenticatorLabel(name, found),
      };
    // The other settings of a source can still change while its authenticator is gone.
    if (
      saved?.connectionMode === 'authenticator' &&
      saved.authenticator === name
    )
      return {
        authenticator: name,
        authenticatorLabel: saved.authenticatorLabel,
      };
    throw invalidSetting(text, 'authenticator', 'errors.authenticatorMissing');
  };

  /** Refuses to send a saved secret to a server it was not entered for. */
  const requireSecrets = (
    text: RequestText,
    type: UserSyncSourceType,
    settings: {
      readonly connection?: CheckedSettings;
      readonly options?: CheckedSettings;
    },
    saved: SourceEntry | undefined,
  ): void => {
    const paths = (group: 'connection' | 'options'): string[] =>
      (group === 'connection' ? type.connectionFields : type.optionFields)
        ?.filter(({ secret }) => secret)
        .map(({ path }) => `${group}.${path}`) ?? [];
    const fields = secretsToEnterAgain({
      next: {
        connection: settings.connection?.values ?? {},
        options: settings.options?.values ?? {},
      },
      saved: {
        connection: saved?.connection ?? {},
        options: saved?.options ?? {},
      },
      secrets: [...paths('connection'), ...paths('options')],
      kept: (['connection', 'options'] as const).flatMap(
        (group) =>
          settings[group]?.keptSecrets.map((path) => `${group}.${path}`) ?? [],
      ),
    });
    if (fields.length)
      throw userSyncError(text, {
        status: 'INVALID_ARGUMENT',
        reason: 'USER_SYNC_SECRET_REQUIRED',
        text: 'errors.secretRequired',
        metadata: { fields },
      });
  };

  const checkUsers = (text: RequestText, input: SourceInput): void => {
    const { users, departments } = input;
    if (!users.enabled && !departments.enabled)
      throw invalidSetting(text, 'users.enabled', 'errors.nothingToSync');
    // What is off is only kept, and the form does not show it.
    if (!users.enabled) return;
    if (!users.linkByUsername && !users.linkByEmail && !users.createAccounts)
      throw invalidSetting(
        text,
        'users.createAccounts',
        'errors.createAccountsRequired',
      );
  };

  const departmentProblem = (text: RequestText, error: unknown): unknown => {
    if (error instanceof DepartmentPlacementError)
      return invalidSetting(
        text,
        'departments.parentId',
        'errors.parentMissing',
      );
    if (error instanceof DepartmentNameTakenError)
      return userSyncError(text, {
        status: 'ALREADY_EXISTS',
        reason: 'USER_SYNC_DEPARTMENT_NAME_TAKEN',
        text: 'errors.departmentNameTaken',
        metadata: { path: 'departments.departmentName' },
      });
    return error;
  };

  const checkDepartments = async (
    text: RequestText,
    id: string,
    departments: DepartmentSettings,
    existing: { readonly id: string; readonly entry: SourceEntry } | undefined,
  ): Promise<void> => {
    // What is off is only kept, and the form does not show it.
    if (!departments.enabled) return;
    if (departments.createDepartment) {
      if (!departments.parentId)
        throw invalidSetting(
          text,
          'departments.parentId',
          'errors.parentRequired',
        );
      const name = departments.departmentName?.trim();
      // The rules of the department plugin.
      if (!name || name.length > 100 || name.includes('/'))
        throw invalidSetting(
          text,
          'departments.departmentName',
          'errors.departmentNameInvalid',
        );
    }
    const saved = existing && departmentSettings(existing.entry);
    const directory = options.departments();
    if (!directory) {
      // What is on may stay on until the plugin returns, but nothing about it can be checked meanwhile.
      if (
        saved?.enabled &&
        isDeepStrictEqual(saved, normalizedDepartments(departments))
      )
        return;
      throw invalidSetting(
        text,
        'departments.enabled',
        'errors.departmentsUnavailable',
      );
    }
    if (!departments.parentId) return;
    const problem = await parentProblem(departments.parentId, existing?.id);
    if (problem)
      throw invalidSetting(
        text,
        'departments.parentId',
        problem === 'own' ? 'errors.parentOwn' : 'errors.parentMissing',
      );
    const placement = placementOf(normalizedDepartments(departments));
    try {
      if (placement)
        await missingContainer(options.connection(), id, placement, () =>
          directory.list(),
        );
    } catch (error) {
      throw departmentProblem(text, error);
    }
  };

  /** Whether a change makes the source point at another directory. */
  const changesIdentity = (saved: SourceEntry, next: SourceEntry): boolean =>
    saved.connectionMode !== next.connectionMode ||
    (saved.authenticator ?? '') !== (next.authenticator ?? '') ||
    (next.connectionMode === 'standalone' &&
      (types.get(next.sourceType)?.identityFields ?? []).some(
        (path) =>
          !isDeepStrictEqual(
            valueAt(saved.connection, path),
            valueAt(next.connection, path),
          ),
      ));

  /**
   * Keeps a sync from writing what was read from the directory the source no longer points at. Only the sync that was
   * confirmed last can write, and `saved` names it: another one that is confirmed from now on changes the configuration,
   * so that saving this change fails and everything is checked again.
   */
  const stopConfirmedSync = async (
    text: RequestText,
    id: string,
    saved: SourceEntry,
  ): Promise<void> => {
    await checkpoint('change:configRead');
    const db = options.connection();
    if (saved.confirmedRunId) await invalidateDraft(db, saved.confirmedRunId);
    await checkpoint('change:draftInvalidated');
    const writing = await writingRun(db);
    if (writing?.sourceId === id)
      throw userSyncError(text, {
        status: 'ABORTED',
        reason: 'USER_SYNC_WRITING',
        text: 'errors.writing',
        params: { name: writing.sourceName },
        metadata: { sourceName: writing.sourceName },
      });
    await checkpoint('change:draftRead');
  };

  const changedError = (text: RequestText) =>
    userSyncError(text, {
      status: 'ABORTED',
      reason: 'USER_SYNC_SOURCE_CHANGED',
      text: 'errors.sourceChanged',
    });

  /**
   * Whoever saves or removes a source holds this. The configuration cannot be read in the transaction that creates a
   * department, so whoever creates one holds it too, and the source stays as it was read before.
   */
  const alone = <T>(id: string, run: () => Promise<T>): Promise<T> =>
    options.exclusive(`user-sync:source:${id}`, run);

  /**
   * Saves what `plan` makes of the newest configuration. The store compares the revision of the whole configuration, so
   * a save elsewhere makes it start over; `plan` then checks again and refuses when the source itself changed.
   */
  const save = async <T>(
    text: RequestText,
    id: string,
    actor: string,
    plan: () => Promise<{ change: NamedEntryChangePlan; result: T }>,
  ): Promise<T> => {
    for (let attempt = 1; attempt <= SAVE_ATTEMPTS; attempt += 1) {
      await config.reload();
      if (!config.update || !config.revisions)
        throw userSyncError(text, {
          status: 'FAILED_PRECONDITION',
          reason: 'USER_SYNC_SETTINGS_READ_ONLY',
          text: 'errors.readOnly',
        });
      const expectedRevision = config.revisions().store;
      const { change, result } = await plan();
      try {
        await alone(id, () =>
          entries.commit(change, { expectedRevision, actor }),
        );
        return result;
      } catch (error) {
        if (!isRevisionConflict(error)) throw error;
      }
    }
    throw changedError(text);
  };

  const ensureDepartment: SourceService['ensureDepartment'] = (
    id,
    placement,
    actor,
    valid,
  ) =>
    alone(id, async () => {
      await config.reload();
      if (!valid()) return false;
      const directory = options.departments();
      if (
        directory &&
        (await missingContainer(options.connection(), id, placement, () =>
          directory.list(),
        ))
      )
        await createContainer(directory, id, placement, actor);
      return true;
    });

  /**
   * Creates the department the settings just saved ask for. The configuration cannot be written in the transaction of the
   * departments, so it is saved first and taken back when the department cannot be created. If the process ends between
   * the two, the first sync creates it; the other order would leave a department nobody knows of.
   */
  const createDepartment = async (
    text: RequestText,
    id: string,
    next: SourceEntry,
    saved: SourceEntry | undefined,
    actor: string,
  ): Promise<void> => {
    const placement = placementOf(departmentSettings(next));
    if (!placement) return;
    const changed = changedError(text);
    try {
      await checkpoint('change:saved');
      // Otherwise somebody saved or removed the source since: these settings are neither to be applied nor to be taken
      // back.
      if (
        !(await ensureDepartment(
          id,
          placement,
          actor,
          () => configured().get(id)?.version === next.version,
        ))
      )
        throw changed;
    } catch (error) {
      if (error === changed) throw error;
      try {
        await save(text, id, actor, () => {
          const current = requireEntry(text, id);
          // Somebody saved the source since; that is no longer ours to take back.
          if (current.version !== next.version) throw changedError(text);
          if (saved)
            return Promise.resolve({
              change: entries.planCreate(id, {
                ...saved,
                confirmedRunId: current.confirmedRunId,
              }),
              result: undefined,
            });
          const change = entries.planDelete(id);
          if (!change.ok) throw changedError(text);
          return Promise.resolve({ change, result: undefined });
        });
      } catch (failure) {
        options.warn(
          { sourceId: id, ...errorDetails(failure) },
          'The settings of a sync source could not be taken back.',
        );
      }
      throw departmentProblem(text, error);
    }
  };

  const summaryOf = async (
    text: RequestText,
    [id, entry]: readonly [string, SourceEntry],
    lastRun: SourceSummary['lastRun'],
  ): Promise<SourceSummary> => ({
    id,
    name: entry.name,
    sourceType: entry.sourceType,
    connectionMode: entry.connectionMode,
    ...shownLabels(text, entry),
    syncUsers: userSettings(entry).enabled,
    syncDepartments: departmentSettings(entry).enabled,
    problems: await problemsOf(id, entry),
    lastRun,
  });

  return {
    problems: problemsOf,
    ensureDepartment,
    configuredIds: () => savedSourceIds(config),
    storeWritable,

    async list(text, { page, pageSize, orderBy }) {
      const db = options.connection();
      const [field, direction] = orderBy.split(' ');
      const sign = direction === 'desc' ? -1 : 1;
      const all = await Promise.all(
        [...configured()].map(async (source) => ({
          source,
          lastRun: await lastRunOf(db, source[0]),
        })),
      );
      all.sort((left, right) => {
        const [leftId, a] = left.source;
        const [rightId, b] = right.source;
        let order: number;
        if (field === 'name')
          order = sign * a.name.localeCompare(b.name, text.locale);
        else if (field === 'createdAt')
          order = sign * compare(a.createdAt ?? '', b.createdAt ?? '');
        else if (left.lastRun && right.lastRun)
          order =
            sign * compare(left.lastRun.startedAt, right.lastRun.startedAt);
        // A source that was never synced comes last, whichever way the list is sorted.
        else order = Number(!left.lastRun) - Number(!right.lastRun);
        return order || compare(leftId, rightId);
      });
      const shown = all.slice((page - 1) * pageSize, page * pageSize);
      return {
        data: await Promise.all(
          shown.map(({ source, lastRun }) => summaryOf(text, source, lastRun)),
        ),
        meta: {
          total: all.length,
          page,
          pageSize,
          writing: await writingRun(db),
          storeWritable: storeWritable(),
          hasSourceTypes: types.list().length > 0,
        },
      };
    },

    get: async (text, id) => describe(text, id, requireEntry(text, id)),

    async create(text, input, actor) {
      const id = randomBytes(8).toString('hex');
      const created = await save(text, id, actor, async () => {
        const next = await checked(text, id, input);
        return { change: entries.planCreate(id, next), result: next };
      });
      await createDepartment(text, id, created, undefined, actor);
      return describe(text, id, requireEntry(text, id));
    },

    async update(text, id, { version, ...change }, actor) {
      const { next, before } = await save(text, id, actor, async () => {
        const saved = requireEntry(text, id);
        if ((saved.version ?? '') !== version) throw changedError(text);
        const type = requireType(text, saved.sourceType);
        const next = await checked(text, id, mergeChange(saved, type, change), {
          id,
          entry: saved,
        });
        if (changesIdentity(saved, next)) {
          await stopConfirmedSync(text, id, saved);
          if (await hasWritten(options.connection(), id))
            throw userSyncError(text, {
              status: 'FAILED_PRECONDITION',
              reason: 'USER_SYNC_SOURCE_IDENTITY_LOCKED',
              text: 'errors.identityLocked',
            });
        }
        // Setting the entry as a whole also removes the values that were emptied.
        return {
          change: entries.planCreate(id, next),
          result: { next, before: saved },
        };
      });
      await createDepartment(text, id, next, before, actor);
      return describe(text, id, requireEntry(text, id));
    },

    async remove(text, id, actor) {
      let version: string | undefined;
      await save(text, id, actor, async () => {
        const saved = requireEntry(text, id);
        if (version !== undefined && version !== (saved.version ?? ''))
          throw changedError(text);
        version = saved.version ?? '';
        await stopConfirmedSync(text, id, saved);
        const change = entries.planDelete(id);
        if (!change.ok)
          throw userSyncError(text, {
            status: 'FAILED_PRECONDITION',
            reason: 'USER_SYNC_SETTINGS_READ_ONLY',
            text:
              change.reason === 'inDeployment'
                ? 'errors.inDeployment'
                : 'errors.readOnly',
          });
        return { change, result: undefined };
      });
      await config.reload();
      // Only after the source is gone: without them its next sync would create every account again.
      await forgetSource(options.connection(), id, savedSourceIds(config));
    },

    async test(text, input, actor) {
      const type = requireType(text, input.sourceType);
      const saved = input.sourceId
        ? requireEntry(text, input.sourceId)
        : undefined;
      const known = saved?.sourceType === type.type ? saved : undefined;
      if (!type.test || !type.connectionFields?.length)
        throw invalidSetting(text, 'sourceType', 'errors.testUnsupported');
      const connection = checkSettings(
        text,
        'connection',
        type.connectionFields,
        input.connection,
        known?.connection,
      );
      requireSecrets(text, type, { connection }, known);
      if ((await options.countTest(actor)) > TESTS_PER_MINUTE)
        throw userSyncError(text, {
          status: 'RESOURCE_EXHAUSTED',
          reason: 'USER_SYNC_TEST_LIMIT',
          text: 'errors.testLimit',
        });
      const failure = await testConnection(type, connection.values);
      if (failure) throw connectionFailed(text, type.type, failure);
    },

    listTypes(text) {
      const used = new Map(
        [...configured()].flatMap(([id, entry]) =>
          entry.connectionMode === 'authenticator' && entry.authenticator
            ? [[entry.authenticator, id] as const]
            : [],
        ),
      );
      const authenticators = catalog.authenticators();
      const data = types.list().map((type): SourceTypeView => ({
        type: type.type,
        label: text(type.label),
        connectionFields: (type.connectionFields ?? []).map((field) =>
          describeField(text, field),
        ),
        optionFields: type.optionFields.map((field) =>
          describeField(text, field),
        ),
        identityFields: type.identityFields ?? [],
        supportsStandalone: !!type.connectionFields?.length,
        supportsAuthenticator: !!type.authenticator,
        canTest: !!type.test,
        authenticators: authenticators.flatMap(
          ([name, entry]): AuthenticatorChoice[] =>
            entry.type === type.authenticator?.type
              ? [
                  {
                    name,
                    label: authenticatorLabel(name, entry),
                    enabled: entry.enabled !== false,
                    usedBySourceId: used.get(name) ?? null,
                  },
                ]
              : [],
        ),
      }));
      return {
        data,
        meta: {
          total: data.length,
          departmentsAvailable: options.departments() !== undefined,
        },
      };
    },

    previewDefaults(text, typeName, input) {
      const type = requireType(text, typeName);
      let defaults: Values;
      try {
        let connection: Values;
        if (input.authenticator !== undefined) {
          const entry = linkedAuthenticator({
            authenticator: input.authenticator,
            sourceType: typeName,
          });
          if (!entry || !type.authenticator)
            throw invalidSetting(
              text,
              'authenticator',
              'errors.authenticatorMissing',
            );
          connection = type.authenticator.toConnection(entry);
        } else {
          const saved = input.sourceId
            ? configured().get(input.sourceId)
            : undefined;
          // The form may be half filled in, so nothing is required yet.
          connection = checkSettings(
            text,
            'connection',
            (type.connectionFields ?? []).map((field) => ({
              ...field,
              required: false,
              validate: undefined,
            })),
            input.connection ?? {},
            // The secrets of another type of source are none of its business.
            saved?.sourceType === type.type ? saved.connection : undefined,
          ).values;
        }
        defaults = type.defaultOptions?.(connection) ?? {};
      } catch (error) {
        if (isApiError(error)) throw error;
        throw connectionFailed(text, typeName, describeFailure(error));
      }
      let shown: Values = {};
      const secretFields: string[] = [];
      for (const { path, secret } of type.optionFields) {
        const value = valueAt(defaults, path);
        if (isEmpty(value)) continue;
        if (secret) secretFields.push(path);
        else shown = withValue(shown, path, value);
      }
      return { options: shown, secretFields };
    },

    async parentDepartments(text, sourceId) {
      const directory = options.departments();
      if (!directory) return [];
      const own = sourceId
        ? await departmentsOf(options.connection(), sourceId)
        : new Set<string>();
      const departments = [...(await directory.list())].sort((left, right) =>
        left.name.localeCompare(right.name, text.locale),
      );
      return departments.map(({ id, name, ancestorIds }) => ({
        id,
        name,
        parentId: ancestorIds.at(-1) ?? null,
        disabledReason: [id, ...ancestorIds].some((item) => own.has(item))
          ? 'syncedBySource'
          : null,
      }));
    },
  };

  function connectionFailed(
    text: RequestText,
    sourceType: string,
    failure: SourceFailure,
  ) {
    if (failure.unexpected !== undefined)
      options.warn(
        { sourceType, ...errorDetails(failure.unexpected) },
        'A sync source failed with an unexpected error.',
      );
    return userSyncError(text, {
      status: 'FAILED_PRECONDITION',
      reason: 'USER_SYNC_CONNECTION_FAILED',
      text:
        typeof failure.text === 'string'
          ? { literal: failure.text }
          : failure.text,
      metadata: { code: failure.code },
    });
  }
}

function normalizedDepartments(value: DepartmentSettings): DepartmentSettings {
  return {
    enabled: value.enabled,
    parentId: value.parentId || null,
    createDepartment: value.createDepartment,
    departmentName: value.departmentName?.trim() || null,
  };
}

/** The whole source a change leads to. A group that is given replaces the saved one, except for its empty secrets. */
function mergeChange(
  saved: SourceEntry,
  type: UserSyncSourceType,
  change: Omit<SourceChange, 'version'>,
): SourceInput {
  return {
    name: change.name ?? saved.name,
    sourceType: saved.sourceType,
    connectionMode: change.connectionMode ?? saved.connectionMode,
    authenticator:
      change.authenticator === undefined
        ? saved.authenticator
        : change.authenticator,
    connection:
      change.connection ??
      visibleSettings(type.connectionFields ?? [], saved.connection),
    options:
      change.options ?? visibleSettings(type.optionFields, saved.options),
    users: change.users ?? userSettings(saved),
    departments: change.departments ?? departmentSettings(saved),
  };
}

/** Every source any layer of the configuration names, including one that is left out because a setting is broken. */
function savedSourceIds(config: AppConfigAccessor): ReadonlySet<string> {
  const layers = config.layers?.({ redacted: true });
  return new Set(
    [
      config.raw(),
      layers?.defaults,
      layers?.overrides,
      layers?.store,
      ...(layers?.deployment?.map(({ values }) => values) ?? []),
    ].flatMap((values) => {
      const sources = valueAt(values, SOURCES_PATH);
      return isGroup(sources) ? Object.keys(sources) : [];
    }),
  );
}

function sameName(left: string, right: string): boolean {
  const key = (name: string): string =>
    name.trim().normalize('NFKC').toLowerCase();
  return key(left) === key(right);
}

function compare(left: string, right: string): number {
  return left < right ? -1 : left > right ? 1 : 0;
}

function isRevisionConflict(error: unknown): boolean {
  return (
    error instanceof Error &&
    'code' in error &&
    error.code === 'CONFIG_REVISION_CONFLICT'
  );
}

function isApiError(error: unknown): boolean {
  return error instanceof Error && error.name === 'ApiError';
}
