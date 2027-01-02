import { realpath } from 'node:fs/promises';
import path from 'node:path';

import {
  AppConfigRevisionConflictError,
  findConfigReferences,
  namedEntryConfig,
  planLeafPatch,
  previewNamedEntries,
  type AppConfigAccessor,
  type NamedEntryChangePlan,
  type NamedEntryInspection,
} from '@nocobase/app-server/config';
import { resolveAppDriveConfig } from '@nocobase/app-server/drive';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { ApiError, apiErrorHandler } from '@nocobase/app-server/router';
import {
  createDriveManager,
  diagnoseDriveDisk,
  DriveDiskConfigError,
  immutableDriveFields,
  parseDriveDiskConfig,
  type AppDriveConfig,
  type AppDriveDiskConfig,
  type DriveDriverDefinition,
} from '@nocobase/drive';
import type { Context, ErrorHandler } from 'hono';

import { serviceAddressField } from '../shared/disk-fields.js';
import type {
  CheckResult,
  CreateDiskValues,
  DiskChange,
  DiskChanges,
  DiskDeleteRefusal,
  DiskDescription,
  DiskManagement,
  DiskReadonlyReason,
  DiskFieldValue,
  DiskVisibility,
  FileStorageConfiguration,
  FileStorageView,
} from '../shared/storage.js';
import { invalidField } from './disk-errors.js';
import {
  describeDriver,
  entryFields,
  nestValues,
  resolveValues,
  valueAt,
} from './disk-fields.js';
import { withDiskLock } from './disk-lock.js';
import { DOMAIN } from './namespace.js';
import { englishText, type RequestText } from './request-text.js';
import { describeDisks, runCheck, type ExistingFiles } from './storage.js';
import {
  countUsages,
  diskDefinition,
  diskDrivers,
  logFailure,
  selectStorageDisk,
  storageRouteState,
  warnFile,
} from './storage-state.js';
import { serverFileRepositoryManagerToken } from './token.js';

/**
 * Changing disks at runtime. A change is planned against the latest configuration, tried on the storage itself, and
 * saved to the configuration store only when the check passes, so the settings in use are always ones that worked.
 */

const DISKS = 'drive.disks';
/** How many files of a feature are tried before its files count as unreadable. */
const SAMPLE_FILES = 3;
type Fields = Record<string, unknown>;

function fail(
  status: 'FAILED_PRECONDITION' | 'NOT_FOUND' | 'ALREADY_EXISTS',
  reason: string,
  message: string,
  metadata?: Readonly<Record<string, unknown>>,
): ApiError {
  return new ApiError({ status, reason, domain: DOMAIN, message, metadata });
}

/** Answers with the configuration's own errors, such as a revision conflict, in the standard error body. */
export function fileStorageErrorHandler(
  config: AppConfigAccessor,
): ErrorHandler {
  return async (error, context) =>
    apiErrorHandler((await config.toApiError?.(error)) ?? error, context);
}

// ---------------------------------------------------------------------------------------------------------------------
// What can be changed

function describeConfiguration(
  config: AppConfigAccessor,
): Omit<FileStorageConfiguration, 'canConfigure' | 'drivers'> {
  const status = config.status?.();
  const group = config.namedEntries?.().find((item) => item.path === DISKS);
  const reason =
    !status || status.store.name === 'none'
      ? 'storeDisabled'
      : group?.readonlyReason === 'locked' ||
          group?.readonlyReason === 'storeDisabled'
        ? group.readonlyReason
        : !group?.keyPattern || !group.writable || group.readonlyReason
          ? 'notWritable'
          : null;
  return {
    revision: status?.revision ?? '0',
    writable: reason === null,
    readonlyReason: reason,
    defaultWritable:
      reason === null &&
      (config.items?.().find((item) => item.path === 'drive.default')
        ?.editable ??
        false),
  };
}

function readonlyReasonOf(
  app: AppPluginApplication,
  disk: DiskDescription,
  entry: NamedEntryInspection | undefined,
): DiskReadonlyReason | null {
  if (disk.driver === 'custom') return 'code';
  const { readonlyReason } = describeConfiguration(app.config);
  if (readonlyReason) return readonlyReason;
  if (!entry?.editable)
    return entry?.readonlyReason === 'locked' ? 'locked' : 'notWritable';
  const driver = diskDrivers(app).get(disk.driver);
  if (!driver) return 'driver';
  // No change made here could correct a field that is fixed.
  const immutable = immutableDriveFields(driver);
  return diagnoseDriveDisk(driver, {
    ...(diskDefinition(app, disk.name) as object),
  }).some(({ field }) => field !== undefined && immutable.has(field))
    ? 'incomplete'
    : null;
}

/** The settings naming the disk, other than the default disk itself. */
function referencesTo(config: AppConfigAccessor, name: string): string[] {
  return findConfigReferences(config, DISKS, name)
    .filter((reference) => reference.path !== 'drive.default')
    .map(({ path }) => config.publicPath?.(path) ?? path);
}

/** The application's own disks, such as `local`: never deleted, and only their file size limit changes. */
function isBuiltin(
  name: string,
  entry: NamedEntryInspection | undefined,
): boolean {
  return name === 'local' || Boolean(entry?.protected);
}

function deleteRefusalOf(
  disk: DiskDescription,
  entry: NamedEntryInspection | undefined,
  references: readonly string[],
  usages: FileStorageView['usages'],
): DiskDeleteRefusal | null {
  if (isBuiltin(disk.name, entry)) return 'builtin';
  if (disk.driver === 'custom' || disk.source === 'code') return 'code';
  if (!entry || entry.inDeployment) return 'deployment';
  if (!entry.deletable) return 'readonly';
  if (disk.isDefault) return 'default';
  if (references.length) return 'referenced';
  if (usages.some((usage) => usage.disk === disk.name)) return 'written';
  if (
    usages.some((usage) =>
      usage.stats?.disks.some(
        (item) => item.disk === disk.name && item.files > 0,
      ),
    )
  )
    return 'hasFiles';
  return usages.some((usage) => usage.stats === null) ? 'unknown' : null;
}

/** The current values of a disk's fields, with every secret reduced to whether it is set. */
function currentValues(
  config: AppConfigAccessor,
  name: string,
  driver: DriveDriverDefinition,
  definition: unknown,
): {
  values: Record<string, DiskFieldValue>;
  secrets: Record<string, boolean>;
} {
  const values: Record<string, DiskFieldValue> = {};
  const secrets: Record<string, boolean> = {};
  for (const { path: field, secret } of entryFields(driver)) {
    const value = valueAt(definition, field);
    const set = value !== undefined && value !== null && value !== '';
    const full = `${DISKS}.${name}.${field}`;
    // Judged with a value, since without one a field counts as secret when anything below it could be.
    if (secret || config.isSensitive?.(full, value ?? '')) secrets[field] = set;
    else if (set) {
      // An address may carry a user name and password although its field is no secret.
      if (config.conceals?.(full, value)) secrets[field] = true;
      else values[field] = value as DiskFieldValue;
    }
  }
  return { values, secrets };
}

/** Whether and how each disk can be managed, and whether disks can be added. */
export function describeManagement(
  app: AppPluginApplication,
  disks: readonly DiskDescription[],
  usages: FileStorageView['usages'],
  canConfigure: boolean,
  text: RequestText = englishText,
): {
  readonly configuration: FileStorageConfiguration;
  readonly management: ReadonlyMap<string, DiskManagement>;
} {
  const config = app.config;
  const drivers = diskDrivers(app);
  const entries = new Map(
    namedEntryConfig(config, DISKS)
      .inspect()
      .map((entry) => [entry.name, entry]),
  );
  const management = new Map<string, DiskManagement>();
  for (const disk of disks) {
    const entry = entries.get(disk.name);
    const readonlyReason = readonlyReasonOf(app, disk, entry);
    const references = referencesTo(config, disk.name);
    const deleteRefusal = deleteRefusalOf(disk, entry, references, usages);
    const driver = drivers.get(disk.driver);
    const immutable = driver && immutableDriveFields(driver);
    const detail =
      canConfigure && !readonlyReason && driver
        ? currentValues(
            config,
            disk.name,
            driver,
            diskDefinition(app, disk.name),
          )
        : undefined;
    const restorable = isRestorable(readonlyReason, entry);
    management.set(disk.name, {
      editable: readonlyReason === null,
      readonlyReason,
      restorable,
      restoredVisibility: restorable
        ? restoredVisibility(config, disk.name)
        : null,
      deletable: deleteRefusal === null,
      deleteRefusal,
      references,
      readonlyFields: (entry?.readonlyFields ?? []).filter(
        (field) => field !== 'driver' && !immutable?.has(field),
      ),
      values: detail?.values ?? null,
      secrets: detail?.secrets ?? null,
    });
  }
  return {
    configuration: {
      ...describeConfiguration(config),
      canConfigure,
      drivers: drivers
        .list()
        .map((definition) => describeDriver(definition, text)),
    },
    management,
  };
}

function isRestorable(
  readonlyReason: DiskReadonlyReason | null,
  entry: NamedEntryInspection | undefined,
): boolean {
  return (
    (readonlyReason === null || readonlyReason === 'incomplete') &&
    Boolean(entry?.inDeployment && entry.stored)
  );
}

function planRestore(
  config: AppConfigAccessor,
  name: string,
): NamedEntryChangePlan {
  const prefix = `${DISKS}.${name}.`;
  return {
    changes: (config.items?.() ?? [])
      .filter((item) => item.stored && item.path.startsWith(prefix))
      .map((item) => ({ op: 'unset' as const, path: item.path })),
    shadowed: [],
  };
}

function restoredVisibility(
  config: AppConfigAccessor,
  name: string,
): DiskVisibility | null {
  const restored = previewNamedEntries(
    config,
    DISKS,
    planRestore(config, name),
  )[name];
  const visibility = valueAt(restored, 'visibility');
  return visibility === 'public' || visibility === 'private'
    ? visibility
    : null;
}

// ---------------------------------------------------------------------------------------------------------------------
// Planning a change

/** Refuses a change when the store cannot take it, was changed since `revision`, or could not be read. */
async function readLatest(
  config: AppConfigAccessor,
  revision?: string,
): Promise<void> {
  if (!config.update || !config.status)
    throw fail(
      'FAILED_PRECONDITION',
      'FILE_STORAGE_READ_ONLY',
      'This application has no configuration store to save disks in.',
    );
  // A change is planned from the settings this instance holds, which another instance may have changed since.
  await config.reload();
  const { readonlyReason } = describeConfiguration(config);
  if (readonlyReason)
    throw fail(
      'FAILED_PRECONDITION',
      'FILE_STORAGE_READ_ONLY',
      'Disks cannot be changed at runtime.',
      { readonlyReason },
    );
  const { errors, revision: current } = config.status();
  if (errors.length)
    throw fail(
      'FAILED_PRECONDITION',
      'FILE_STORAGE_CONFIG_LOAD_FAILED',
      'The saved configuration could not be loaded; correct it before changing disks.',
    );
  if (revision !== undefined && revision !== current)
    throw new AppConfigRevisionConflictError(current);
}

interface PlannedChange {
  readonly name: string;
  readonly plan: NamedEntryChangePlan;
  /** The disk as it will be once the change is saved, ready to create a driver from. */
  readonly definition: AppDriveDiskConfig;
}

function plannedChange(
  app: AppPluginApplication,
  name: string,
  plan: NamedEntryChangePlan,
  text: RequestText,
  typed = true,
): PlannedChange {
  const { config } = app;
  const drivers = diskDrivers(app);
  const merged = previewNamedEntries(config, DISKS, plan)[name];
  let definition: AppDriveDiskConfig;
  try {
    definition = parseDriveDiskConfig(merged, drivers);
    // What the deployment already breaks is not the fault of this change, nor is restoring the deployment's settings.
    if (typed) {
      const broken = pageRuleBroken(app, definition);
      if (
        broken &&
        broken.message !==
          pageRuleBroken(app, diskDefinition(app, name))?.message
      )
        throw broken;
    }
    // The directory Drive will use, by Drive's own rule for saved and deployed locations.
    if (definition.driver === 'fs')
      definition = resolveAppDriveConfig(
        {
          get: <T>() => ({ default: name, disks: { [name]: definition } }) as T,
          isStored: storedAfter(config, plan),
        },
        app.paths,
      )!.disks[name] as AppDriveDiskConfig;
  } catch (error) {
    if (!(error instanceof DriveDiskConfigError)) throw error;
    throw invalidField(error.field || 'disk', error.message, {
      text: error.text ?? error.message,
      translate: text,
    });
  }
  const { maxFileSizeMb } = merged as { maxFileSizeMb?: number };
  return {
    name,
    plan,
    definition:
      maxFileSizeMb === undefined
        ? definition
        : { ...definition, maxFileSizeMb },
  };
}

/** The rule for disks saved here that these settings break, stricter than what the driver itself accepts. */
function pageRuleBroken(
  app: AppPluginApplication,
  entry: unknown,
): DriveDiskConfigError | undefined {
  if (entry === undefined) return undefined;
  const drivers = diskDrivers(app);
  try {
    const disk = parseDriveDiskConfig(entry, drivers);
    drivers.get(disk.driver)?.validate?.(disk);
    return undefined;
  } catch (error) {
    if (error instanceof DriveDiskConfigError) return error;
    throw error;
  }
}

/** Whether the store will supply a path, or anything below it, once `plan` is saved. */
function storedAfter(
  config: AppConfigAccessor,
  plan: NamedEntryChangePlan,
): (path: string) => boolean {
  const within = (item: string, parent: string) =>
    item === parent || item.startsWith(`${parent}.`);
  const kept = (config.items?.() ?? [])
    .filter(
      (item) =>
        item.stored &&
        !plan.changes.some((change) => within(item.path, change.path)),
    )
    .map((item) => item.path);
  const set = plan.changes.flatMap((change) =>
    change.op === 'set' ? [change.path] : [],
  );
  return (target) =>
    [...kept, ...set].some((item) => within(item, target)) ||
    set.some((item) => within(target, item));
}

function planCreate(
  app: AppPluginApplication,
  { name, driver, values }: CreateDiskValues,
  text: RequestText,
): PlannedChange {
  if (Object.hasOwn(app.config.get<AppDriveConfig>('drive')?.disks ?? {}, name))
    throw fail(
      'ALREADY_EXISTS',
      'DISK_NAME_TAKEN',
      `Disk "${name}" already exists.`,
    );
  const definition = diskDrivers(app).get(driver);
  if (!definition?.fields)
    throw invalidField(
      'driver',
      `A disk of driver "${driver}" cannot be added here.`,
      { reason: 'DISK_DRIVER_UNKNOWN' },
    );
  return plannedChange(
    app,
    name,
    namedEntryConfig(app.config, DISKS).planCreate(name, {
      ...definition.newDisk?.(name),
      ...nestValues(resolveValues(definition, values, text)),
      driver,
    }),
    text,
  );
}

function findDisk(app: AppPluginApplication, name: string): DiskDescription {
  const disk = storageRouteState(app)
    .disks()
    .find((item) => item.name === name);
  if (!disk)
    throw fail(
      'NOT_FOUND',
      'DISK_NOT_FOUND',
      `Disk "${name}" is not configured.`,
    );
  return disk;
}

function planUpdate(
  app: AppPluginApplication,
  name: string,
  { restore, values: input = {} }: DiskChanges,
  text: RequestText,
): PlannedChange {
  const { config } = app;
  const disk = findDisk(app, name);
  const ops = namedEntryConfig(config, DISKS);
  const entry = ops.inspectOne(name);
  const readonlyReason = readonlyReasonOf(app, disk, entry);
  if (restore) {
    if (!isRestorable(readonlyReason, entry))
      throw fail(
        'FAILED_PRECONDITION',
        'DISK_NOT_RESTORABLE',
        `Disk "${name}" has no runtime changes over the settings of the deployment.`,
      );
    return keptPrivate(
      disk,
      plannedChange(app, name, planRestore(config, name), text, false),
    );
  }
  const driver = diskDrivers(app).get(disk.driver);
  if (readonlyReason || !driver)
    throw fail(
      'FAILED_PRECONDITION',
      'DISK_NOT_EDITABLE',
      `Disk "${name}" cannot be changed at runtime.`,
      { readonlyReason },
    );
  if (isBuiltin(name, entry))
    for (const field of Object.keys(input))
      if (entry?.readonlyFields.includes(field))
        throw invalidField(field, `"${field}" of a built-in disk is fixed.`, {
          reason: 'DISK_FIELD_READONLY',
          text: {
            ns: '@nocobase/app-plugin-file',
            key: 'errors.builtin',
            defaultValue:
              'This storage is built in, so only its maximum size per file can change.',
          },
          translate: text,
        });
  const current = diskDefinition(app, name) as Fields;
  const values = resolveValues(driver, input, text, current);
  const deployed = (field: string, description: string) =>
    invalidField(field, description, {
      reason: 'DISK_FIELD_READONLY',
      text: {
        ns: '@nocobase/app-plugin-file',
        key: 'errors.deployment',
        defaultValue:
          'The deployment sets this value, so it can only change there.',
      },
      translate: text,
    });
  for (const [field, value] of Object.entries(values))
    if (value !== null && entry?.readonlyFields.includes(field))
      throw deployed(field, `The deployment fixes "${field}".`);
  const plan = ops.planPatch(name, nestValues(values));
  const merged = previewNamedEntries(config, DISKS, plan)[name];
  // Clearing a field only drops the saved value; one the deployment sets comes back and has to be cleared there. Left
  // over on a disk whose visibility has no use for it, such as a private disk's public address, it does no harm.
  const unused = (field: string) =>
    !Object.hasOwn(input, field) &&
    entryFields(driver).find((item) => item.path === field)?.when?.field ===
      'visibility';
  for (const [field, value] of Object.entries(values))
    if (
      value === null &&
      valueAt(merged, field) !== undefined &&
      !unused(field)
    )
      throw deployed(
        field,
        `The deployment sets "${field}"; it cannot be cleared here.`,
      );
  const address = serviceAddressField(disk.driver);
  if (address && current[address] !== valueAt(merged, address)) {
    for (const field of entryFields(driver)) {
      if (!field.secret) continue;
      const credential = valueAt(merged, field.path);
      if (credential && credential !== values[field.path])
        throw invalidField(
          field.path,
          'Re-enter credentials after changing the storage address.',
          {
            text: {
              ns: '@nocobase/app-plugin-file',
              key: 'errors.addressChanged',
              defaultValue: 'The address changed. Re-enter this value.',
            },
            translate: text,
          },
        );
    }
  }
  return keptPrivate(disk, plannedChange(app, name, plan, text));
}

/** Refuses a change, or a return to the deployment's settings, that would make the default disk public. */
function keptPrivate(
  disk: DiskDescription,
  change: PlannedChange,
): PlannedChange {
  if (disk.isDefault && change.definition.visibility !== disk.visibility)
    assertPrivate(change.definition.visibility);
  return change;
}

/** Files of any feature may land on the default disk, so it never becomes one that anyone can read. */
function assertPrivate(visibility: string | null): void {
  if (visibility !== 'private')
    throw fail(
      'FAILED_PRECONDITION',
      'DISK_NOT_PRIVATE',
      'Only a private disk can be the default disk.',
    );
}

/**
 * Two local disks may not share files, or deleting from one would delete from the other. The built-in `local` disk is
 * left out: its directory, `storage`, holds every upload directory by design.
 */
async function assertOwnDirectory(
  app: AppPluginApplication,
  { name, definition }: PlannedChange,
): Promise<void> {
  if (definition.driver !== 'fs') return;
  const directory = await canonicalDirectory(definition.location);
  const disks = resolveAppDriveConfig(app.config, app.paths)?.disks ?? {};
  for (const [other, disk] of Object.entries(disks)) {
    if (other === name || other === 'local') continue;
    if (typeof disk === 'function' || disk.driver !== 'fs' || !disk.location)
      continue;
    const taken = await canonicalDirectory(
      path.resolve(app.paths.rootDir, disk.location),
    );
    if (contains(directory, taken) || contains(taken, directory))
      throw new ApiError({
        status: 'FAILED_PRECONDITION',
        reason: 'DISK_LOCATION_OVERLAPS',
        domain: DOMAIN,
        message: `The directory of disk "${name}" overlaps the one of disk "${other}".`,
        fieldViolations: [
          {
            field: 'name',
            description: `Its directory overlaps the one of disk "${other}".`,
          },
        ],
        metadata: { disk: other },
      });
  }
}

/** The directory with links resolved as far as it exists. Case is dropped, since some file systems ignore it. */
async function canonicalDirectory(directory: string): Promise<string> {
  const missing: string[] = [];
  let current = path.resolve(directory);
  for (;;) {
    try {
      return path.join(await realpath(current), ...missing).toLowerCase();
    } catch {
      const parent = path.dirname(current);
      if (parent === current) return path.resolve(directory).toLowerCase();
      missing.unshift(path.basename(current));
      current = parent;
    }
  }
}

function contains(parent: string, child: string): boolean {
  const relative = path.relative(parent, child);
  return (
    relative !== '..' &&
    !relative.startsWith(`..${path.sep}`) &&
    !path.isAbsolute(relative)
  );
}

// ---------------------------------------------------------------------------------------------------------------------
// Checking a change before it is saved

/** A few files each feature keeps on the disk; undefined when it holds none. */
async function existingFiles(
  app: AppPluginApplication,
  name: string,
): Promise<ExistingFiles | undefined> {
  const usages = await countUsages(app);
  const samples: string[][] = [];
  for (const usage of usages) {
    if (!usage.stats?.disks.some((item) => item.disk === name && item.files))
      continue;
    try {
      const keys = await app.container
        .resolve(serverFileRepositoryManagerToken)
        .sampleKeys(usage.id, name, SAMPLE_FILES);
      if (keys.length) samples.push(keys);
    } catch (error) {
      // The feature keeps its object keys in a column of its own and did not declare it.
      warnFile(app, `File storage could not sample files of "${usage.id}".`, {
        err: error,
        usage: usage.id,
      });
    }
  }
  const unknown = usages.some((usage) => usage.stats === null);
  return samples.length || unknown
    ? { samples, unknown, current: () => selectStorageDisk(app, name) }
    : undefined;
}

function checkPlanned(
  app: AppPluginApplication,
  { name, definition }: PlannedChange,
  existing?: ExistingFiles,
): Promise<CheckResult> {
  const drive: AppDriveConfig = {
    default: name,
    disks: { [name]: definition },
  };
  const [disk] = describeDisks({
    drive,
    rootDir: app.paths.rootDir,
    loaded: [name],
    drivers: diskDrivers(app),
  });
  return runCheck({
    disk,
    drive: createDriveManager(drive, { drivers: diskDrivers(app) }),
    log: logFailure(app),
    existing,
  });
}

function assertPassed(check: CheckResult): void {
  if (!check.ok)
    throw fail(
      'FAILED_PRECONDITION',
      'DISK_CHECK_FAILED',
      'The disk did not pass its check, so nothing was saved.',
      { check },
    );
}

async function save(
  app: AppPluginApplication,
  change: PlannedChange,
  revision: string,
  actor: string,
  existing?: () => Promise<ExistingFiles | undefined>,
): Promise<DiskChange> {
  const ops = namedEntryConfig(app.config, DISKS);
  const { name, plan } = change;
  let check: CheckResult | null = null;
  if (plan.changes.length) {
    // Everything the configuration refuses is reported before the storage is contacted.
    await ops.commit(plan, { expectedRevision: revision, actor, dryRun: true });
    check = await checkPlanned(app, change, await existing?.());
    assertPassed(check);
  }
  const result = await ops.commit(plan, { expectedRevision: revision, actor });
  // The files looked at were those of this moment; the disk's latest check keeps the steps every check has.
  if (check && result.takesEffect === 'now')
    storageRouteState(app).checks.remember(
      name,
      {
        ...check,
        steps: check.steps.filter((step) => step.step !== 'existing'),
      },
      diskDefinition(app, name),
    );
  return {
    disk: name,
    revision: result.revision,
    check,
    takesEffect: result.takesEffect,
  };
}

// ---------------------------------------------------------------------------------------------------------------------
// The operations

export async function createDisk(
  app: AppPluginApplication,
  { revision, ...values }: CreateDiskValues & { readonly revision: string },
  actor: string,
  text: RequestText = englishText,
): Promise<DiskChange> {
  await readLatest(app.config, revision);
  const change = planCreate(app, values, text);
  await assertOwnDirectory(app, change);
  return save(app, change, revision, actor);
}

export async function updateDisk(
  app: AppPluginApplication,
  name: string,
  { revision, ...changes }: DiskChanges & { readonly revision: string },
  actor: string,
  text: RequestText = englishText,
): Promise<DiskChange> {
  await readLatest(app.config, revision);
  const change = planUpdate(app, name, changes, text);
  return save(app, change, revision, actor, () => existingFiles(app, name));
}

/** Tries settings that are not saved: those of a new disk, or changes to a configured one with its saved secrets. */
export async function checkDiskSettings(
  app: AppPluginApplication,
  input: CreateDiskValues | (DiskChanges & { readonly disk: string }),
  text: RequestText = englishText,
): Promise<CheckResult> {
  await readLatest(app.config);
  if ('disk' in input) {
    const { disk, ...changes } = input;
    return checkPlanned(
      app,
      planUpdate(app, disk, changes, text),
      await existingFiles(app, disk),
    );
  }
  const change = planCreate(app, input, text);
  await assertOwnDirectory(app, change);
  return checkPlanned(app, change);
}

export async function setDefaultDisk(
  app: AppPluginApplication,
  { disk: name, revision }: { disk: string; revision: string },
  actor: string,
): Promise<DiskChange> {
  const { config } = app;
  await readLatest(config, revision);
  const disk = findDisk(app, name);
  assertPrivate(disk.visibility);
  const plan = planLeafPatch(config, 'drive', { default: name });
  const options = { expectedRevision: revision, actor };
  const ops = namedEntryConfig(config, DISKS);
  let check: CheckResult | null = null;
  if (plan.changes.length) {
    await ops.commit(plan, { ...options, dryRun: true });
    // Checked now rather than trusting an earlier result, which another instance may hold.
    check = await storageRouteState(app).check(disk);
    assertPassed(check);
  }
  const result = await ops.commit(plan, options);
  return {
    disk: name,
    revision: result.revision,
    check,
    takesEffect: result.takesEffect,
  };
}

export async function deleteDisk(
  app: AppPluginApplication,
  name: string,
  revision: string,
  actor: string,
): Promise<void> {
  // The files are counted and the disk is removed under one lock, from the settings read inside it.
  await withDiskLock(app, name, async () => {
    const { config } = app;
    await readLatest(config, revision);
    const disk = findDisk(app, name);
    const ops = namedEntryConfig(config, DISKS);
    const references = referencesTo(config, name);
    const refusal = deleteRefusalOf(
      disk,
      ops.inspectOne(name),
      references,
      await countUsages(app),
    );
    const plan = refusal ? undefined : ops.planDelete(name);
    if (!plan?.ok)
      throw fail(
        'FAILED_PRECONDITION',
        'DISK_NOT_DELETABLE',
        `Disk "${name}" cannot be deleted.`,
        { refusal: refusal ?? 'readonly', references },
      );
    await ops.commit(plan, { expectedRevision: revision, actor });
    storageRouteState(app).checks.delete(name);
  });
}

/** The signed-in user a change is recorded for. */
export function actorOf(context: Context): string {
  return (context.get('auth') as { user: { id: string } }).user.id;
}
