import { createHash } from 'node:crypto';
import { secretsServiceToken } from '@nocobase/app-server/secrets';
import {
  defineMigration,
  type MigrationContext,
  type MigrationDefinition,
} from '@nocobase/db';

const prefix = 'userSync.sources.';
const purpose = '@nocobase/app-plugin-config/entry';
type Fields = Record<string, unknown>;

async function lockStore({ query }: MigrationContext) {
  const meta = await query
    .selectFrom('configMeta')
    .select(['revision'])
    .where('id', '=', 'store')
    .executeTakeFirstOrThrow<{ revision: number }>();
  const result = await query
    .updateTable('configMeta')
    .set({ revision: Number(meta.revision) + 1, updatedAt: new Date() })
    .where('id', '=', 'store')
    .where('revision', '=', meta.revision)
    .execute();
  if (result.updatedCount !== 1)
    throw new Error('Configuration changed during user sync migration.');
}

function put(fields: Fields, keys: string[], value: unknown) {
  const [key, ...rest] = keys;
  if (!key || ['__proto__', 'constructor', 'prototype'].includes(key))
    throw new Error('Invalid user sync source path.');
  if (rest.length) put((fields[key] ??= {}) as Fields, rest, value);
  else fields[key] = value;
}

function flatten(fields: Fields, base: string): [string, unknown][] {
  return Object.entries(fields).flatMap(([key, value]): [string, unknown][] => {
    const path = base + '.' + key;
    return value && typeof value === 'object' && !Array.isArray(value)
      ? flatten(value as Fields, path)
      : [[path, value]];
  });
}

// MySQL commits DDL immediately. Validate and seal every legacy source before creating the table.
async function prepareSources(context: MigrationContext) {
  const { builder, query, container } = context;
  if (!(await builder.hasCollection('configEntries')))
    return { prepared: [], ids: [] };
  await lockStore(context);
  const rows = await query
    .selectFrom('configEntries')
    .select(['path', 'value', 'sealedValue'])
    .where('path', 'like', prefix + '%')
    .execute<{ path: string; value: unknown; sealedValue: string | null }>();
  const sources = new Map<string, Fields>();
  for (const { path, value, sealedValue } of rows) {
    if (!path.startsWith(prefix)) continue;
    const [id, ...keys] = path.slice(prefix.length).split('.');
    if (!/^[a-z0-9]{1,32}$/.test(id))
      throw new Error('Invalid user sync source ID.');
    const fields = sources.get(id) ?? {};
    sources.set(id, fields);
    if (keys[0] !== 'confirmedRunId')
      put(
        fields,
        keys,
        sealedValue === null
          ? value
          : JSON.parse(
              container
                .resolve(secretsServiceToken)
                .open(sealedValue, { purpose, aad: [path] }),
            ),
      );
  }
  const prepared = [];
  for (const [id, { connection, options, ...settings }] of sources) {
    // A sync of a file-only source could leave just its confirmation marker in the store.
    if (!connection && !options && !Object.keys(settings).length) continue;
    if (
      typeof settings.name !== 'string' ||
      !settings.sourceType ||
      !settings.connectionMode
    )
      throw new Error(
        'Incomplete stored source. Save the complete source before upgrading.',
      );
    const sealedSettings =
      connection || options
        ? container
            .resolve(secretsServiceToken)
            .seal(JSON.stringify({ connection, options }), {
              purpose: 'userSync.source',
              aad: [id],
            })
        : null;
    const nameKey = createHash('sha256')
      .update(settings.name.trim().normalize('NFKC').toLowerCase())
      .digest('hex');
    prepared.push({
      id,
      settings,
      sealedSettings,
      nameKey,
      authenticator: settings.authenticator ?? null,
    });
  }
  return { prepared, ids: sources.keys() };
}

const migration: MigrationDefinition = defineMigration({
  name: '202612310001_create_user_sync_sources',
  async up(context: MigrationContext) {
    const { builder, query } = context;
    const { prepared, ids } = await prepareSources(context);
    await builder.createCollection('userSyncSources', (c) => {
      c.string('id', { length: 32 }).notNull().primary();
      c.string('nameKey', { length: 64 }).notNull();
      c.unique('nameKey');
      c.string('authenticator', { length: 300 }).nullable();
      c.unique('authenticator');
      c.json('settings').notNull();
      c.text('sealedSettings').nullable();
      c.string('lockToken', { length: 36 }).nullable();
    });
    for (const row of prepared)
      await query.insertInto('userSyncSources').values(row).execute();
    // Do not remove an old entry until every source has been opened and saved.
    for (const id of ids)
      await query
        .deleteFrom('configEntries')
        .where('path', 'like', prefix + id + '.%')
        .execute();
  },
  async down(context: MigrationContext) {
    const { query, builder, container } = context;
    const rows = await query
      .selectFrom('userSyncSources')
      .select(['id', 'settings', 'sealedSettings'])
      .execute<{
        id: string;
        settings: Fields;
        sealedSettings: string | null;
      }>();
    if (rows.length) {
      await lockStore(context);
      const existing = await query
        .selectFrom('configEntries')
        .select(['path'])
        .execute<{ path: string }>();
      let count = existing.length;
      if (existing.some(({ path }) => path.startsWith(prefix)))
        throw new Error('Existing source settings prevent rollback.');
      for (const { id, settings, sealedSettings } of rows) {
        const privateFields = sealedSettings
          ? (JSON.parse(
              container.resolve(secretsServiceToken).open(sealedSettings, {
                purpose: 'userSync.source',
                aad: [id],
              }),
            ) as Fields)
          : {};
        for (const [path, value] of flatten(
          { ...settings, ...privateFields },
          prefix + id,
        )) {
          if (++count > 2000)
            throw new Error('Too many configuration entries for rollback.');
          const hidden =
            /^userSync[.]sources[.][^.]+[.](connection|options)[.]/.test(path);
          await query
            .insertInto('configEntries')
            .values({
              path,
              value: hidden ? null : value,
              sealedValue: hidden
                ? container
                    .resolve(secretsServiceToken)
                    .seal(JSON.stringify(value), { purpose, aad: [path] })
                : null,
              updatedAt: new Date(),
              updatedBy: null,
            })
            .execute();
        }
      }
    }
    await builder.dropCollection('userSyncSources');
  },
});
export default migration;
