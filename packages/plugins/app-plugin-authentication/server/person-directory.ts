import type { DatabaseConnection } from '@nocobase/db';
import type { Knex } from 'knex';

export interface PersonName {
  readonly id: string;
  readonly name: string;
}

export interface DirectoryPerson extends PersonName {
  readonly username?: string;
  readonly email: string;
}

export interface PersonFilter {
  readonly excludeUserIds?: readonly string[];
  readonly search?: string;
}

export interface ListPeopleInput extends PersonFilter {
  readonly page?: number;
  readonly pageSize?: number;
}

export interface PersonPage {
  readonly items: readonly DirectoryPerson[];
  readonly total: number;
  readonly page: number;
  readonly pageSize: number;
}

type PersonRow = PersonName & { username: string | null; email: string };
const personColumns = ['id', 'name', 'username', 'email'] as const;

function person({ id, name, username, email }: PersonRow): DirectoryPerson {
  return { id, name, ...(username == null ? {} : { username }), email };
}

// Leave room for the kind predicate below both the traditional 999-bind
// ceiling and the 1,000-expression IN limit.
const batchSize = 900;

export async function readPeople(
  connection: DatabaseConnection,
  userIds: readonly string[],
  mode: 'current',
): Promise<DirectoryPerson[]>;
export async function readPeople(
  connection: DatabaseConnection,
  userIds: readonly string[],
  mode: 'history',
): Promise<PersonName[]>;
export async function readPeople(
  connection: DatabaseConnection,
  userIds: readonly string[],
  mode: 'current' | 'history',
): Promise<PersonName[]> {
  const ids = [...new Set(userIds)];
  const found = new Map<string, PersonName>();
  for (let start = 0; start < ids.length; start += batchSize) {
    const query = connection.query
      .selectFrom('user')
      .where('id', 'in', ids.slice(start, start + batchSize));
    if (mode === 'history') {
      const rows = await query.select(['id', 'name']).execute<PersonName>();
      for (const row of rows) found.set(row.id, { id: row.id, name: row.name });
    } else {
      const rows = await query
        .select(personColumns)
        .where('kind', '=', 'person')
        .where('deletedAt', 'is', null)
        .execute<PersonRow>();
      for (const row of rows) found.set(row.id, person(row));
    }
  }
  return ids.flatMap((id) => found.get(id) ?? []);
}

// Exclusions must apply to the entire result before ordering and pagination.
// Splitting NOT IN into several clauses in one statement still exceeds the
// driver's total bind limit. Pass a single collection on supported drivers.
export async function candidates(
  connection: DatabaseConnection,
  input: PersonFilter,
): Promise<{
  query: Knex.QueryBuilder<PersonRow, PersonRow[]>;
  excluded?: Set<string>;
}> {
  const collection = await connection.collections.getPhysical('user');
  if (!collection) throw new Error('User schema is unavailable');
  const knex = await connection.client<Knex>();
  // Physical field names derive from the logical names and underscoring.
  const deletedAt = collection.columns.find(
    (c) => c.columnName.replaceAll('_', '').toLowerCase() === 'deletedat',
  )?.columnName;
  if (!deletedAt) throw new Error('User deletion column is unavailable');
  const query = knex<PersonRow>(collection.tableName)
    .where('kind', 'person')
    .whereNull(deletedAt);
  if (collection.schema) query.withSchema(collection.schema);
  const search = input.search?.trim();
  if (search) {
    const pattern =
      '%' +
      search.replace(
        connection.dialect === 'mssql' ? /[!%_[]/gu : /[!%_]/gu,
        '!$&',
      ) +
      '%';
    query.where((group) => {
      for (const field of ['name', 'username', 'email'])
        group.orWhereRaw("lower(??) like lower(?) escape '!'", [
          field,
          pattern,
        ]);
    });
  }
  const excluded = [...new Set(input.excludeUserIds)];
  if (
    excluded.length <= batchSize ||
    (connection.dialect === 'mysql' && excluded.length <= 20000)
  ) {
    if (excluded.length) query.whereNotIn('id', excluded);
  } else if (connection.dialect === 'mssql') {
    query.whereRaw('?? not in (select [value] from openjson(?))', [
      'id',
      JSON.stringify(excluded),
    ]);
  } else if (connection.dialect === 'sqlite') {
    query.whereRaw('?? not in (select value from json_each(?))', [
      'id',
      JSON.stringify(excluded),
    ]);
  } else if (connection.dialect === 'postgres') {
    query.whereRaw('?? not in (select unnest(?::text[]))', ['id', excluded]);
  } else {
    // Portable fallback for drivers without a collection bind. Project IDs
    // only, preserving the database collation, then hydrate just the page.
    return { query, excluded: new Set(excluded) };
  }
  return { query };
}

export async function countPeople(
  connection: DatabaseConnection,
  input: PersonFilter,
): Promise<number> {
  const { query, excluded } = await candidates(connection, input);
  if (!excluded) return count(query);
  const ids: string[] = await query.pluck('id');
  return ids.filter((id) => !excluded.has(id)).length;
}

async function count(query: Knex.QueryBuilder): Promise<number> {
  const [row] = await query
    .clone()
    .count<{ total: number | string }[]>({ total: '*' });
  return Number(row.total);
}

export async function listPeople(
  connection: DatabaseConnection,
  input: ListPeopleInput,
): Promise<PersonPage> {
  const page = positiveInteger(input.page, 1);
  const pageSize = Math.min(positiveInteger(input.pageSize, 20), 100);
  const offset = (page - 1) * pageSize;
  const { query, excluded } = await candidates(connection, input);
  const ordered = query.clone().orderBy('name').orderBy('id');
  if (excluded) {
    const ids: string[] = await ordered.pluck('id');
    const matches = ids.filter((id) => !excluded.has(id));
    const items = await readPeople(
      connection,
      matches.slice(offset, offset + pageSize),
      'current',
    );
    return { items, total: matches.length, page, pageSize };
  }
  const total = await count(query);
  const rows: PersonRow[] =
    offset >= total
      ? []
      : await ordered
          .select(...personColumns)
          .limit(pageSize)
          .offset(offset);
  return { items: rows.map(person), total, page, pageSize };
}

export function positiveInteger(
  value: number | undefined,
  fallback: number,
): number {
  return Number.isSafeInteger(value) && (value ?? 0) > 0 ? value! : fallback;
}
