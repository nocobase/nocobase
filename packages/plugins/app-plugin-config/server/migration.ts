import {
  checkConfigStorePath,
  ConfigStoreError,
  type ConfigStoreValue,
} from '@nocobase/config';
import {
  isSecretsError,
  secretsServiceToken,
  type SecretsService,
} from '@nocobase/app-server/secrets';
import type { MigrationContext } from '@nocobase/db';

import { configEntriesTable, configSealingPurpose } from './store.js';

/**
 * What a store migration did: `renamed` or `removed` changed the store, `skipped` left both entries because the new
 * path already has a value, and `missing` found nothing to move (no entry, or no store tables yet).
 */
export type ConfigStoreMigrationResult =
  'renamed' | 'removed' | 'skipped' | 'missing';

export interface RenameConfigStoreEntryOptions {
  /** Replace a value already stored at the new path. By default that value is kept and the rename is skipped. */
  readonly overwrite?: boolean;
}

interface EntryRow {
  readonly path: string;
  readonly value: unknown;
  readonly sealedValue: string | null;
  readonly updatedBy: string | null;
}

type MigrationQuery = Pick<MigrationContext, 'builder' | 'container' | 'query'>;

/**
 * Moves the value an operator stored for a writable configuration path to its new path, from a plugin's own migration.
 *
 * Call it in the same change that renames a writable field, so the stored value keeps applying instead of becoming an
 * ignored orphan. It works on the store tables directly and needs no configuration declaration. A sealed value is
 * opened with the old path and sealed again for the new one, which needs the application's secrets keys; without them
 * the migration fails and both entries stay as they were. Running instances reload once the store revision changes.
 */
export async function renameConfigStoreEntry(
  context: MigrationQuery,
  oldPath: string,
  newPath: string,
  { overwrite = false }: RenameConfigStoreEntryOptions = {},
): Promise<Exclude<ConfigStoreMigrationResult, 'removed'>> {
  checkConfigStorePath(oldPath);
  checkConfigStorePath(newPath);
  if (oldPath === newPath)
    throw new ConfigStoreError(
      'CONFIG_PATH_INVALID',
      'Rename a configuration store entry to a different path.',
    );
  if (!(await context.builder.hasCollection(configEntriesTable)))
    return 'missing';
  const { query } = context;
  const read = async () => {
    const rows = await query
      .selectFrom(configEntriesTable)
      .select(['path', 'value', 'sealedValue', 'updatedBy'])
      .where('path', 'in', [oldPath, newPath])
      .execute<EntryRow>();
    return {
      source: rows.find(({ path }) => path === oldPath),
      target: rows.find(({ path }) => path === newPath),
    };
  };
  // Nothing to move, or nothing to change, needs no lock: both answers leave the entries as they are.
  const unlocked = await read();
  if (!unlocked.source) return 'missing';
  if (unlocked.target && !overwrite) return 'skipped';

  const updatedAt = new Date().toISOString();
  // Lock the revision row first, as a store write does, then read again: a value another instance saved before the lock
  // is the one moved, and a save after it waits and then fails its revision check instead of being lost.
  await lockRevision(context, updatedAt);
  const { source, target } = await read();
  if (!source) return 'missing';
  if (target && !overwrite) return 'skipped';
  const data = {
    value: source.sealedValue === null ? source.value : null,
    sealedValue:
      source.sealedValue === null
        ? null
        : reseal(context, source.sealedValue, oldPath, newPath),
    updatedAt,
    updatedBy: source.updatedBy,
  };
  if (target)
    await query
      .updateTable(configEntriesTable)
      .set(data)
      .where('path', '=', newPath)
      .execute();
  else
    await query
      .insertInto(configEntriesTable)
      .values({ path: newPath, ...data })
      .execute();
  await query
    .deleteFrom(configEntriesTable)
    .where('path', '=', oldPath)
    .execute();
  return 'renamed';
}

/**
 * Deletes the value stored for a writable configuration path, from a plugin's own migration, when the field is removed
 * or its old value no longer applies. Sealed values are deleted without being opened.
 */
export async function removeConfigStoreEntry(
  context: MigrationQuery,
  path: string,
): Promise<Extract<ConfigStoreMigrationResult, 'removed' | 'missing'>> {
  checkConfigStorePath(path);
  if (!(await context.builder.hasCollection(configEntriesTable)))
    return 'missing';
  const exists = async () =>
    (await context.query
      .selectFrom(configEntriesTable)
      .select(['path'])
      .where('path', '=', path)
      .executeTakeFirst()) !== undefined;
  if (!(await exists())) return 'missing';
  await lockRevision(context, new Date().toISOString());
  const { deletedCount } = await context.query
    .deleteFrom(configEntriesTable)
    .where('path', '=', path)
    .execute();
  return deletedCount ? 'removed' : 'missing';
}

/** One value a migration seeds: a full application path, its value and who set it, when that is known. */
export interface ConfigStoreSeedEntry {
  readonly path: string;
  /** Seal this value with the application keys and the full path before writing it. */
  readonly secret?: boolean;
  /** A value; `null` cannot be stored, because the store reads it as no override. */
  readonly value: Exclude<ConfigStoreValue, null>;
  /** The user who set the value where it was kept before, recorded as the entry's author. */
  readonly updatedBy?: string | null;
}

export interface SeedConfigStoreEntriesOptions {
  /** Replace values already stored at these paths. By default a stored value is kept and its seed skipped. */
  readonly overwrite?: boolean;
}

/**
 * What a seed did: `seeded` wrote at least one entry, `skipped` found every path already stored and left them, and
 * `missing` found no store tables, so nothing was written.
 */
export type ConfigStoreSeedResult = 'seeded' | 'skipped' | 'missing';

/**
 * Stores values for writable configuration paths from a plugin's own migration, such as settings that move out of a
 * plugin table into the configuration store. Each value then applies as if an administrator had saved it from the
 * settings page, above `config.yml` and below the environment.
 *
 * Paths that already hold a value keep it unless `overwrite` is set, so running the migration again, or after someone
 * saved the setting, changes nothing. Mark every secret path with `secret: true` because migrations run without
 * the configuration declarations. The store revision is raised once when
 * something is written, so running instances reload after the migration commits.
 */
export async function seedConfigStoreEntries(
  context: MigrationQuery,
  entries: readonly ConfigStoreSeedEntry[],
  { overwrite = false }: SeedConfigStoreEntriesOptions = {},
): Promise<ConfigStoreSeedResult> {
  const paths = new Set<string>();
  for (const { path, value } of entries) {
    checkConfigStorePath(path);
    if (paths.has(path))
      throw new ConfigStoreError(
        'CONFIG_PATH_INVALID',
        `Seed the configuration store path ${path} once.`,
      );
    if (value === null || value === undefined)
      throw new ConfigStoreError(
        'CONFIG_PATH_INVALID',
        `Seed a value for the configuration store path ${path}; leave the path out to keep no override.`,
      );
    paths.add(path);
  }
  if (!paths.size) return 'skipped';
  if (!(await context.builder.hasCollection(configEntriesTable)))
    return 'missing';
  const { query } = context;
  const stored = async () =>
    new Set(
      (
        await query
          .selectFrom(configEntriesTable)
          .select(['path'])
          .where('path', 'in', [...paths])
          .execute<{ path: string }>()
      ).map(({ path }) => path),
    );
  const pending = (existing: ReadonlySet<string>) =>
    entries.filter(({ path }) => overwrite || !existing.has(path));
  // Nothing to write needs no lock.
  if (!pending(await stored()).length) return 'skipped';

  const updatedAt = new Date().toISOString();
  // Lock the revision row first, as a store write does, then read again: a value saved before the lock is kept.
  await lockRevision(context, updatedAt);
  const existing = await stored();
  const writes = pending(existing);
  for (const { path, value, updatedBy, secret } of writes) {
    const data = {
      value: secret ? null : value,
      sealedValue: secret ? sealSeed(context, path, value) : null,
      updatedAt,
      updatedBy: updatedBy ?? null,
    };
    if (existing.has(path))
      await query
        .updateTable(configEntriesTable)
        .set(data)
        .where('path', '=', path)
        .execute();
    else
      await query
        .insertInto(configEntriesTable)
        .values({ path, ...data })
        .execute();
  }
  return writes.length ? 'seeded' : 'skipped';
}

function sealSeed(
  { container }: MigrationQuery,
  path: string,
  value: ConfigStoreSeedEntry['value'],
): string {
  try {
    const secrets = container.has(secretsServiceToken)
      ? container.resolve(secretsServiceToken)
      : undefined;
    if (secrets?.ready)
      return secrets.seal(JSON.stringify(value), {
        purpose: configSealingPurpose,
        aad: [path],
      });
  } catch {
    // Serialization and provider errors may contain input. Never propagate their message or cause.
  }
  throw new ConfigStoreError(
    'CONFIG_SECRET_REQUIRES_SEALED_STORE',
    `Cannot seal the configuration value at ${path}. Check the value and application secrets keys.`,
  );
}

/** A sealed value names its path as additional data, so a moved value is sealed again for its new path. */
function reseal(
  { container }: MigrationQuery,
  sealedValue: string,
  oldPath: string,
  newPath: string,
): string {
  const secrets: SecretsService | undefined = container.has(secretsServiceToken)
    ? container.resolve(secretsServiceToken)
    : undefined;
  if (!secrets?.ready)
    throw new ConfigStoreError(
      'CONFIG_SECRET_REQUIRES_SEALED_STORE',
      `Cannot move the sealed configuration value at ${oldPath} without the application secrets keys. Configure the keys that sealed it and run the migration again.`,
    );
  let plaintext: string;
  try {
    plaintext = secrets.open(sealedValue, {
      purpose: configSealingPurpose,
      aad: [oldPath],
    });
  } catch (error) {
    if (!isSecretsError(error)) throw error;
    throw new ConfigStoreError(
      'CONFIG_STORE_UNSEALABLE',
      `Cannot decrypt the sealed configuration value at ${oldPath} with the configured secrets keys. Configure the keys that sealed it, or remove the entry with removeConfigStoreEntry, and run the migration again.`,
    );
  }
  return secrets.seal(plaintext, {
    purpose: configSealingPurpose,
    aad: [newPath],
  });
}

/**
 * Raises the store revision before the migration reads the entries it changes, which takes the revision row's lock for
 * the rest of the migration's transaction, the same order a store write follows. A write that committed meanwhile
 * changed the revision, so the revision is read again; a write that starts later waits and then fails its revision
 * check. Running instances reload once the migration commits.
 */
async function lockRevision(
  { query }: MigrationQuery,
  updatedAt: string,
): Promise<void> {
  for (let attempt = 0; attempt < 3; attempt++) {
    const meta = await query
      .selectFrom('configMeta')
      .select(['revision'])
      .where('id', '=', 'store')
      .executeTakeFirst<{ revision: number }>();
    if (!meta)
      throw new ConfigStoreError(
        'CONFIG_STORE_UNAVAILABLE',
        'The configuration store migration has not been applied.',
      );
    const { updatedCount } = await query
      .updateTable('configMeta')
      .set({ revision: meta.revision + 1, updatedAt })
      .where('id', '=', 'store')
      .where('revision', '=', meta.revision)
      .execute();
    if (updatedCount === 1) return;
  }
  throw new ConfigStoreError(
    'CONFIG_REVISION_CONFLICT',
    'The configuration store kept changing during the migration. Run it again.',
  );
}
