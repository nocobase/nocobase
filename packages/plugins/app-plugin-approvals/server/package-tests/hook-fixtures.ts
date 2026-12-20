import type { DatabaseConnection } from '@nocobase/db';
import { z } from 'zod';

import { dataName } from '../../shared/definition/access.js';
import type { JsonObject } from './cases.js';
import { approvalCollections, HOOK_RECEIPTS } from '../code/hook-data.js';

export const RECORDS_FILE = 'tests/fixtures/records.json';
export const FUNCTIONS_FILE = 'tests/fixtures/functions.json';

const row = z.record(dataName, z.json());
const table = z.union([
  z
    .array(row)
    .transform((rows) => ({ rows, fields: {}, primaryKey: undefined })),
  z.strictObject({
    rows: z.array(row).default([]),
    fields: z
      .record(
        dataName,
        z.enum(['string', 'integer', 'number', 'boolean', 'json']),
      )
      .default({}),
    primaryKey: dataName.optional(),
  }),
]);
const tables = z.record(dataName, table);
export const recordsFixture: z.ZodType<RecordsFixture> = z.strictObject({
  collections: tables.default({}),
  connections: z.record(dataName, tables).default({}),
});
interface FixtureTable {
  rows: JsonObject[];
  fields: Record<string, 'string' | 'integer' | 'number' | 'boolean' | 'json'>;
  primaryKey?: string | undefined;
}

export interface RecordsFixture {
  collections: Record<string, FixtureTable>;
  connections: Record<string, Record<string, FixtureTable>>;
}

export type FunctionStubs = Record<
  string,
  { result: unknown } | { error: string }
>;
export const functionsFixture: z.ZodType<FunctionStubs> = z.record(
  z.string().regex(/^[A-Za-z][\w-]*(\.[\w-]+)+$/),
  z.union([
    z.strictObject({ result: z.json() }),
    z.strictObject({ error: z.string().min(1) }),
  ]),
);

function inferredType(value: unknown): FixtureTable['fields'][string] {
  if (typeof value === 'number')
    return Number.isInteger(value) ? 'integer' : 'number';
  if (typeof value === 'boolean') return 'boolean';
  return value !== null && typeof value === 'object' ? 'json' : 'string';
}

export async function seedHookTables(
  db: DatabaseConnection,
  fixtures: Readonly<Record<string, FixtureTable>>,
): Promise<void> {
  for (const [name, fixture] of Object.entries(fixtures)) {
    if (approvalCollections.has(name))
      throw new Error(`Collection "${name}" is reserved.`);

    const fields = new Map<string, FixtureTable['fields'][string]>();
    const collect = (values: object) => {
      for (const [key, value] of Object.entries(values))
        if (!fields.has(key) && value !== null)
          fields.set(key, inferredType(value));
    };
    for (const row of fixture.rows ?? []) collect(row);
    for (const [field, kind] of Object.entries(fixture.fields ?? {}))
      fields.set(field, kind);
    const primary = fixture.primaryKey ?? (fields.has('id') ? 'id' : undefined);
    if (primary && !fields.has(primary)) fields.set(primary, 'string');
    const synthetic = primary ? undefined : 'fixtureRowId';
    if (synthetic && fields.has(synthetic))
      throw new Error(`Fixture field "${synthetic}" is reserved.`);
    await db.builder.createCollection(name, (builder) => {
      if (synthetic)
        builder.integer(synthetic).primary().autoIncrement().notNull();
      for (const [field, kind] of fields) {
        const column =
          kind === 'number' ? builder.double(field) : builder[kind](field);
        if (field === primary) column.primary().notNull();
      }
    });
    const repo = db.repository(name);
    for (const values of fixture.rows ?? []) await repo.createOne({ values });
  }
}

export async function seedHookReceipts(db: DatabaseConnection): Promise<void> {
  await db.builder.createCollection(HOOK_RECEIPTS, (builder) => {
    builder.string('id', { length: 64 }).primary().notNull();
    builder.integer('affectedRows').notNull();
  });
}
