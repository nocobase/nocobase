import path from 'node:path';
import { describeMigration } from '@nocobase/app-testing/server';
import { expect } from 'vitest';

const sources = [
  {
    packageName: '@nocobase/app-plugin-table-views',
    directory: path.resolve(import.meta.dirname, '../../database/migrations'),
  },
];

describeMigration('202611240002_create_table_views', {
  sources,
  up: async ({ expectCollection }) => {
    const collection = await expectCollection('tableViews').toExist();
    expect(collection.primaryKey).toEqual(['id']);
  },
  down: async ({ expectCollection }) => {
    await expectCollection('tableViews').not.toExist();
  },
});

// Saved views as people left them before table settings: Ann has two personal views and no default; Bob's default view, the one the table
// opened for him, is older than another view he edited later and stays his settings; Cy has one view on each of two
// tables; Dee's two views changed at the same moment; a shared view must stay as it is.
const views = [
  ['ann-old', 'personal', 'ann', 'a.list', false, '2026-11-01T00:00:00Z'],
  ['ann-new', 'personal', 'ann', 'a.list', false, '2026-11-20T00:00:00Z'],
  ['bob-default', 'personal', 'bob', 'a.list', true, '2026-10-01T00:00:00Z'],
  ['bob-newer', 'personal', 'bob', 'a.list', false, '2026-11-25T00:00:00Z'],
  ['cy-a', 'personal', 'cy', 'a.list', false, '2026-11-02T00:00:00Z'],
  ['cy-b', 'personal', 'cy', 'b.list', false, '2026-11-03T00:00:00Z'],
  // Two views changed at the same moment: the smaller id wins, so the result does not depend on read order.
  ['dee-z', 'personal', 'dee', 'a.list', false, '2026-11-04T00:00:00Z'],
  ['dee-a', 'personal', 'dee', 'a.list', false, '2026-11-04T00:00:00Z'],
  ['shared', 'shared', 'ann', 'a.list', false, '2026-11-26T00:00:00Z'],
] as const;
const defaults = async (connection: {
  query: {
    selectFrom(table: string): {
      select(columns: string[]): {
        execute<T>(): Promise<T[]>;
      };
    };
  };
}) =>
  Object.fromEntries(
    (
      await connection.query
        .selectFrom('tableViews')
        .select(['id', 'isDefault'])
        .execute<{ id: string; isDefault: unknown }>()
    ).map((row) => [
      row.id,
      row.isDefault === true || row.isDefault === 1 || row.isDefault === '1',
    ]),
  );

describeMigration('202612010001_table_view_personal_settings', {
  sources,
  before: async ({ connection }) => {
    for (const [id, scope, ownerId, tableKey, isDefault, at] of views)
      await connection.query
        .insertInto('tableViews')
        .values({
          id,
          tableKey,
          name: id,
          scope,
          ownerId,
          audience: null,
          config: JSON.stringify({ version: 1 }),
          sort: 0,
          isDefault,
          createdAt: new Date(at),
          updatedAt: new Date(at),
        })
        .execute();
  },
  up: async ({ connection }) => {
    // Each person's most recently changed view becomes their settings where they had no default; nothing is deleted.
    expect(await defaults(connection)).toEqual({
      'ann-old': false,
      'ann-new': true,
      'bob-default': true,
      'bob-newer': false,
      'cy-a': true,
      'cy-b': true,
      'dee-a': true,
      'dee-z': false,
      shared: false,
    });
  },
  down: async ({ connection, expectCollection }) => {
    expect(await defaults(connection)).toEqual(
      Object.fromEntries(views.map(([id, , , , isDefault]) => [id, isDefault])),
    );
    await expectCollection('tableViewSettingsMarked').not.toExist();
  },
});

// Rows as saved views and the first table settings left them: Eve's settings and an older view that was hers before;
// Fay's settings, marked twice; Gus cleared his settings, so his view is no longer the default; a shared view; and
// two everyone defaults on one table, saved by different people, besides one on another table.
const legacy = [
  ['eve-settings', 'personal', 'eve', 'a.list', true, '2026-11-20T00:00:00Z'],
  ['eve-old', 'personal', 'eve', 'a.list', false, '2026-11-25T00:00:00Z'],
  ['fay-old', 'personal', 'fay', 'a.list', true, '2026-11-01T00:00:00Z'],
  ['fay-new', 'personal', 'fay', 'a.list', true, '2026-11-21T00:00:00Z'],
  ['fay-b', 'personal', 'fay', 'b.list', true, '2026-11-21T00:00:00Z'],
  ['gus-cleared', 'personal', 'gus', 'a.list', false, '2026-11-22T00:00:00Z'],
  ['shared-view', 'shared', 'eve', 'a.list', false, '2026-11-23T00:00:00Z'],
  ['a-default-old', 'default', 'eve', 'a.list', true, '2026-11-02T00:00:00Z'],
  ['a-default-new', 'default', 'fay', 'a.list', true, '2026-11-24T00:00:00Z'],
  ['b-default', 'default', 'fay', 'b.list', true, '2026-11-24T00:00:00Z'],
] as const;

type Connection = Parameters<
  NonNullable<Parameters<typeof describeMigration>[1]['before']>
>[0]['connection'];

const insert = (
  connection: Connection,
  [id, scope, ownerId, tableKey, isDefault, at]: readonly [
    string,
    string,
    string,
    string,
    boolean,
    string,
  ],
) =>
  connection.query
    .insertInto('tableViews')
    .values({
      id,
      tableKey,
      name: id,
      scope,
      ownerId,
      audience: null,
      config: JSON.stringify({ version: 1 }),
      sort: 0,
      isDefault,
      createdAt: new Date(at),
      updatedAt: new Date(at),
    })
    .execute();

const remaining = async (connection: Connection) =>
  (
    await connection.query
      .selectFrom('tableViews')
      .select(['id', 'scope', 'ownerId'])
      .execute<{ id: string; scope: string; ownerId: string }>()
  ).sort((a, b) => a.id.localeCompare(b.id));

describeMigration('202612030001_table_views_one_per_person', {
  sources,
  before: async ({ connection }) => {
    for (const row of legacy) await insert(connection, row);
  },
  up: async ({ connection }) => {
    // Each person keeps the settings in effect and each table its newest everyone default, owned by no one.
    expect(await remaining(connection)).toEqual([
      { id: 'a-default-new', scope: 'default', ownerId: '*' },
      { id: 'b-default', scope: 'default', ownerId: '*' },
      { id: 'eve-settings', scope: 'personal', ownerId: 'eve' },
      { id: 'fay-b', scope: 'personal', ownerId: 'fay' },
      { id: 'fay-new', scope: 'personal', ownerId: 'fay' },
    ]);
    // A second record of a person's settings, or a second everyone default, is refused on every database.
    await expect(
      insert(connection, [
        'eve-again',
        'personal',
        'eve',
        'a.list',
        true,
        '2026-12-01T00:00:00Z',
      ]),
    ).rejects.toThrow();
    await expect(
      insert(connection, [
        'a-default-again',
        'default',
        '*',
        'a.list',
        true,
        '2026-12-01T00:00:00Z',
      ]),
    ).rejects.toThrow();
  },
  down: async ({ connection }) => {
    // The deleted rows are gone for good; only the unique index is replaced, so a second record is accepted again.
    // The reapplied migration deletes it, as it is not the person's settings in effect.
    await insert(connection, [
      'eve-again',
      'personal',
      'eve',
      'a.list',
      false,
      '2026-12-01T00:00:00Z',
    ]);
    expect((await remaining(connection)).map((row) => row.id)).toContain(
      'eve-again',
    );
  },
});
