import {
  applyConfigStoreChanges,
  configStoreValue,
  ConfigRevisionConflictError,
  ConfigStoreError,
  ConfigStoreUnavailableError,
  maxConfigStoreEntries,
  type ConfigStore,
  type ConfigStoreSnapshot,
  type ConfigStoreUnsealableEntry,
  type ConfigStoreUnsealableReason,
  type ConfigStoreValue,
} from '@nocobase/config';
import {
  isSecretsError,
  type SecretsService,
} from '@nocobase/app-server/secrets';
import type { ConfigSensitivityContext } from '@nocobase/app-server/config';
import type { DatabaseConnection } from '@nocobase/db';

export const configEntriesTable = 'configEntries';
export const configSealingPurpose = '@nocobase/app-plugin-config/entry';

interface StoredEntry {
  readonly path: string;
  readonly value: ConfigStoreValue;
  readonly sealedValue: string | null;
}

interface StoreOptions {
  readonly connection: () => DatabaseConnection;
  readonly secrets: () => SecretsService | undefined;
  /**
   * Whether a value is sealed. Writes seal by it and reads expect a sealed value by it, so the two always agree: a
   * sensitive path or a connection string with a credential, never a mere copy of a secret held elsewhere.
   */
  readonly isSensitive: (
    path: string,
    value?: unknown,
    context?: ConfigSensitivityContext,
  ) => boolean;
}

export function createDatabaseConfigStore(options: StoreOptions): ConfigStore {
  const readRevision = async (db: DatabaseConnection): Promise<number> => {
    const meta = await db.query
      .selectFrom('configMeta')
      .select(['revision'])
      .where('id', '=', 'store')
      .executeTakeFirst<{ revision: number }>();
    if (!meta)
      throw new ConfigStoreUnavailableError(
        'The configuration store migration has not been applied.',
      );
    return meta.revision;
  };

  const readRows = (db: DatabaseConnection): Promise<StoredEntry[]> =>
    db.query
      .selectFrom(configEntriesTable)
      .select(['path', 'value', 'sealedValue'])
      .limit(maxConfigStoreEntries + 1)
      .execute<StoredEntry>();

  /** Decodes every row; an entry that cannot be used as stored is reported and left out instead of failing. */
  const decode = (
    rows: readonly StoredEntry[],
  ): Pick<ConfigStoreSnapshot, 'entries' | 'unsealable'> => {
    if (rows.length > maxConfigStoreEntries) {
      throw new ConfigStoreError(
        'CONFIG_STORE_FULL',
        'The configuration store is limited to 2000 entries.',
      );
    }
    const entries: Record<string, ConfigStoreValue> = {};
    const plainEntries = Object.fromEntries(
      rows
        .filter((row) => row.sealedValue === null)
        .map((row) => [row.path, row.value]),
    );
    const unsealable: ConfigStoreUnsealableEntry[] = [];
    for (const { path, value, sealedValue } of rows) {
      if (
        sealedValue === null &&
        !options.isSensitive(path, value, { entries: plainEntries })
      ) {
        // A damaged plain row, such as one edited by hand, falls back alone so startup and its removal still work.
        try {
          entries[path] = configStoreValue(value);
        } catch {
          unsealable.push({ path, reason: 'corrupted' });
        }
        continue;
      }
      // Plain text where a sealed value belongs, as after a migration moved a value to a path that is now secret, is
      // never used as a secret; only that entry falls back.
      if (sealedValue === null) {
        unsealable.push({ path, reason: 'plaintext' });
        continue;
      }
      const secrets = options.secrets();
      // Without keys nothing sealed can be read or written; that stays a store-wide error.
      if (!secrets?.ready) throw sealedStoreError();
      // An empty sealed value holds nothing to open.
      if (sealedValue === '') {
        unsealable.push({ path, reason: 'corrupted' });
        continue;
      }
      const reason = openEntry(secrets, path, sealedValue, (opened) => {
        entries[path] = opened;
      });
      if (reason) unsealable.push({ path, reason });
    }
    return unsealable.length ? { entries, unsealable } : { entries };
  };

  return {
    name: 'database',
    get supportsSecrets() {
      return options.secrets()?.ready === true;
    },
    shared: true,
    read: () =>
      accessStore(async () => {
        const db = options.connection();
        // A writer commits the revision and entries together. Check that the rows are from the revision we return.
        for (let attempt = 0; attempt < 3; attempt++) {
          const revision = await readRevision(db);
          const rows = await readRows(db);
          if (revision === (await readRevision(db)))
            return { revision: String(revision), ...decode(rows) };
        }
        throw new ConfigRevisionConflictError();
      }),
    write: (changes, { expectedRevision, actor }) =>
      accessStore(() => {
        const revision = Number(expectedRevision);
        if (
          !Number.isSafeInteger(revision) ||
          revision < 0 ||
          String(revision) !== expectedRevision
        ) {
          throw new ConfigRevisionConflictError();
        }
        const updatedAt = new Date().toISOString();
        return options.connection().transaction(async (db) => {
          const result = await db.query
            .updateTable('configMeta')
            .set({ revision: revision + 1, updatedAt })
            .where('id', '=', 'store')
            .where('revision', '=', revision)
            .execute();
          if (result.updatedCount !== 1)
            throw new ConfigRevisionConflictError();

          const rows = await readRows(db);
          const existing = new Set(rows.map(({ path }) => path));
          const { entries: before, unsealable } = decode(rows);
          const next = applyConfigStoreChanges(before, changes);
          const latest = new Map(
            changes.map((change) => [change.path, change]),
          );
          // Entries that could not be decoded still occupy rows, so count the rows the write leaves, not the entries.
          const kept = new Set(existing);
          for (const [path, change] of latest) {
            if (change.op === 'unset') kept.delete(path);
            else kept.add(path);
          }
          if (kept.size > maxConfigStoreEntries)
            throw new ConfigStoreError(
              'CONFIG_STORE_FULL',
              'The configuration store is limited to 2000 entries.',
            );
          for (const [path, change] of latest) {
            if (change.op === 'unset') {
              await db.query
                .deleteFrom(configEntriesTable)
                .where('path', '=', path)
                .execute();
              continue;
            }
            const value = next[path];
            const sensitive = options.isSensitive(path, value, {
              entries: next,
            });
            const secrets = sensitive ? options.secrets() : undefined;
            if (sensitive && !secrets?.ready) throw sealedStoreError();
            const data = {
              value: sensitive ? null : value,
              sealedValue:
                secrets?.seal(JSON.stringify(value), {
                  purpose: configSealingPurpose,
                  aad: [path],
                }) ?? null,
              updatedAt,
              updatedBy: actor ?? null,
            };
            // The revision row serializes all writers, so both branches work on every supported SQL dialect.
            if (existing.has(path)) {
              await db.query
                .updateTable(configEntriesTable)
                .set(data)
                .where('path', '=', path)
                .execute();
            } else {
              await db.query
                .insertInto(configEntriesTable)
                .values({ path, ...data })
                .execute();
            }
          }
          // A change replaces or removes an entry that could not be decrypted, without opening it.
          const left = unsealable?.filter(({ path }) => !latest.has(path));
          return {
            revision: String(revision + 1),
            entries: next,
            ...(left?.length ? { unsealable: left } : {}),
          };
        });
      }),
  };
}

/** Opens one sealed entry and hands its value to `accept`; answers why it could not be opened otherwise. */
function openEntry(
  secrets: SecretsService,
  path: string,
  sealedValue: string,
  accept: (value: ConfigStoreValue) => void,
): ConfigStoreUnsealableReason | undefined {
  let plaintext: string;
  try {
    plaintext = secrets.open(sealedValue, {
      purpose: configSealingPurpose,
      aad: [path],
    });
  } catch (error) {
    if (!isSecretsError(error)) throw error;
    // A key version the keyring lacks, or a tag that fails under the configured key, means another key sealed it.
    return error.code === 'SECRETS_MALFORMED' ? 'corrupted' : 'keyMismatch';
  }
  try {
    accept(configStoreValue(JSON.parse(plaintext) as unknown));
    return undefined;
  } catch {
    return 'corrupted';
  }
}

function sealedStoreError(): ConfigStoreError {
  return new ConfigStoreError(
    'CONFIG_SECRET_REQUIRES_SEALED_STORE',
    'Configure the application secrets keys before storing sensitive values.',
  );
}

async function accessStore<T>(run: () => Promise<T>): Promise<T> {
  try {
    return await run();
  } catch (error) {
    if (error instanceof ConfigStoreError) throw error;
    // Driver messages may contain query bindings. Keep the store error free of values and driver diagnostics.
    throw new ConfigStoreUnavailableError(
      'Could not access the database configuration store. Verify the default database and apply outstanding migrations.',
    );
  }
}
