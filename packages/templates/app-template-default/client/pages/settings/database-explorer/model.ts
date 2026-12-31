import {
  MAX_PAGE_SIZE,
  type CollectionDetail,
  type CollectionEntry,
  type DatabaseExplorerClient,
  type PhysicalCollectionDetail,
} from '@nocobase/app-plugin-database-explorer/client';
import type { ReadContext } from './read.js';

/** The page's browsing context, all of it in the URL so a refresh, a shared link or Back restores it. */
export const PARAM = {
  connection: 'connection',
  table: 'table',
  tableSearch: 'q',
  fieldSearch: 'fieldQ',
  /** `physical` shows the table as the database stores it; absent for the logical definition. */
  view: 'view',
} as const;
/** Bounds the walk so a connection that keeps issuing tokens cannot hold the page open forever (10,000 tables). */
const MAX_PAGES = 100;

export interface TableListing {
  readonly items: readonly CollectionEntry[];
  /** More tables exist than the page reads. */
  readonly truncated: boolean;
  /** A later page failed: `items` holds what was read before it. */
  readonly error?: unknown;
}

/**
 * Reads a connection's whole table list, reporting progress per page.
 *
 * Search filters in the browser, which is only honest over the whole list, so
 * a failure after the first page is kept beside what was read instead of being
 * dropped: the page can say the list is incomplete rather than hiding tables.
 */
export async function readTables(
  client: DatabaseExplorerClient,
  connection: string,
  { signal, refresh }: ReadContext,
  onProgress: (count: number) => void,
): Promise<TableListing> {
  const items: CollectionEntry[] = [];
  let pageToken: string | undefined;
  for (let page = 0; page < MAX_PAGES; page += 1) {
    // Someone moved on to another connection: stop walking this one's pages.
    signal.throwIfAborted();
    let result;
    try {
      result = await client.collections(
        connection,
        {
          pageSize: MAX_PAGE_SIZE,
          ...(pageToken === undefined ? {} : { pageToken }),
          // Only the first page: the cache is dropped once, before the walk starts.
          ...(refresh && page === 0 ? { refresh: true } : {}),
        },
        { signal },
      );
    } catch (error) {
      // A cancelled walk is abandoned whole, never reported as a partial list.
      if (page === 0 || signal.aborted) throw error;
      return { items, truncated: false, error };
    }
    items.push(...result.items);
    pageToken = result.nextPageToken;
    if (pageToken === undefined) return { items, truncated: false };
    onProgress(items.length);
  }
  return { items, truncated: true };
}

/**
 * Pairs each item with a key built from what it says, numbering repeats. Names
 * of indexes, constraints and foreign keys are optional and need not be
 * unique, so a list of them cannot key on the name alone.
 */
export function withKeys<T>(
  items: readonly T[],
  keyOf: (item: T) => string,
): { readonly key: string; readonly item: T }[] {
  const seen = new Map<string, number>();
  return items.map((item) => {
    const base = keyOf(item);
    const count = (seen.get(base) ?? 0) + 1;
    seen.set(base, count);
    return { key: count === 1 ? base : `${base}#${count}`, item };
  });
}

/** Case-insensitive match of every whitespace-separated term against any of the values. */
export function matches(
  query: string,
  values: readonly (string | undefined)[],
): boolean {
  const terms = query.trim().toLocaleLowerCase().split(/\s+/u).filter(Boolean);
  if (!terms.length) return true;
  const text = values.filter(Boolean).join('\n').toLocaleLowerCase();
  return terms.every((term) => text.includes(term));
}

export function tableMatches(query: string, table: CollectionEntry): boolean {
  return matches(query, [table.name, table.tableName, table.title]);
}

type Definition = CollectionDetail['collection']['collection'];
type FieldDefinition = NonNullable<Definition['fields']>[number];
type Constraint = NonNullable<Definition['constraints']>[number];

export type RelationType = 'belongsTo' | 'hasOne' | 'hasMany' | 'belongsToMany';
const RELATION_TYPES: ReadonlySet<string> = new Set<RelationType>([
  'belongsTo',
  'hasOne',
  'hasMany',
  'belongsToMany',
]);

export interface FieldReference {
  readonly collection: string;
  readonly fields?: readonly string[];
  /** The relation type for a relation field; absent for a foreign key constraint. */
  readonly relation?: string;
}

/** One property of a field worth a glance, shown as a short tag beside its type. */
export type FieldAttribute =
  | { readonly kind: 'default'; readonly value: string }
  | { readonly kind: 'autoIncrement' }
  | { readonly kind: 'unique' }
  | { readonly kind: 'length'; readonly value: number }
  | { readonly kind: 'precision'; readonly value: string }
  | { readonly kind: 'values'; readonly values: readonly string[] };

export interface FieldRow {
  readonly name: string;
  readonly title?: string;
  readonly description?: string;
  readonly type: string;
  /** The column type the database reported, such as `NUMERIC(12,2)`. */
  readonly nativeType?: string;
  /** `undefined` when the definition does not say. */
  readonly nullable?: boolean;
  readonly primaryKey: boolean;
  /** A relation to another table rather than a column of this one, so nullability does not apply. */
  readonly relation: boolean;
  readonly references: readonly FieldReference[];
  readonly attributes: readonly FieldAttribute[];
}

/** A default as the database states it, or as the definition resolved it when the database text is absent. */
function defaultText(field: FieldDefinition): string | undefined {
  const expression = field.db?.defaultExpression;
  if (typeof expression === 'string' && expression) return expression;
  const value = field.defaultValue;
  if (value === undefined || value === null) return undefined;
  return typeof value === 'string' ? `'${value}'` : JSON.stringify(value);
}

function attributesOf(
  field: FieldDefinition,
  uniqueFields: ReadonlySet<string>,
): FieldAttribute[] {
  const attributes: FieldAttribute[] = [];
  const value = defaultText(field);
  if (value !== undefined) attributes.push({ kind: 'default', value });
  if (field.autoIncrement === true) attributes.push({ kind: 'autoIncrement' });
  if (field.unique === true || uniqueFields.has(field.name))
    attributes.push({ kind: 'unique' });
  if (typeof field.length === 'number')
    attributes.push({ kind: 'length', value: field.length });
  if (typeof field.precision === 'number')
    attributes.push({
      kind: 'precision',
      value:
        typeof field.scale === 'number'
          ? `${field.precision},${field.scale}`
          : String(field.precision),
    });
  if ('values' in field && Array.isArray(field.values) && field.values.length)
    attributes.push({ kind: 'values', values: field.values });
  return attributes;
}

/**
 * Flattens a resolved definition into what the field table shows.
 *
 * Primary keys, single-field unique keys and foreign keys are usually declared
 * as table constraints rather than on the field, so both places are read;
 * anything the definition does not state stays `undefined` instead of being
 * guessed.
 */
export function fieldRows(definition: Definition): FieldRow[] {
  const constraints = definition.constraints ?? [];
  const primary = new Set(
    constraints.flatMap((constraint) =>
      constraint.type === 'primary' ? constraint.fields : [],
    ),
  );
  const unique = new Set(
    constraints.flatMap((constraint) =>
      constraint.type === 'unique' && constraint.fields.length === 1
        ? constraint.fields
        : [],
    ),
  );
  return (definition.fields ?? []).map((field: FieldDefinition) => {
    const references: FieldReference[] = [];
    const relation = 'target' in field && typeof field.target === 'string';
    if (relation)
      references.push({ collection: field.target, relation: field.type });
    for (const constraint of constraints) {
      if (constraint.type !== 'foreignKey') continue;
      const position = constraint.fields.indexOf(field.name);
      if (position === -1) continue;
      const target = constraint.references.fields?.[position];
      references.push({
        collection: constraint.references.collection,
        ...(target === undefined ? {} : { fields: [target] }),
      });
    }
    const nativeType = field.db?.nativeType;
    return {
      name: field.name,
      ...(field.title ? { title: field.title } : {}),
      ...(field.description ? { description: field.description } : {}),
      type: field.type,
      ...(typeof nativeType === 'string' && nativeType ? { nativeType } : {}),
      ...(typeof field.nullable === 'boolean'
        ? { nullable: field.nullable }
        : {}),
      primaryKey: field.primaryKey === true || primary.has(field.name),
      relation,
      references,
      attributes: relation ? [] : attributesOf(field, unique),
    };
  });
}

/** Whether a reference's relation type is one the page has words for. */
export function isRelationType(value: string): value is RelationType {
  return RELATION_TYPES.has(value);
}

export function fieldMatches(query: string, field: FieldRow): boolean {
  return matches(query, [
    field.name,
    field.title,
    field.description,
    field.type,
    field.nativeType,
    ...field.references.map((reference) => reference.collection),
  ]);
}

/** A filter or expression as text: a string as written, anything else as compact JSON. */
export function expressionText(value: unknown): string | undefined {
  if (value === undefined || value === null) return undefined;
  if (typeof value === 'string') return value || undefined;
  return JSON.stringify(value);
}

export interface IndexRow {
  readonly name?: string;
  /** Access method such as `btree`, when the database reports one. */
  readonly method?: string;
  readonly unique: boolean;
  readonly partial: boolean;
  /** Indexed fields, or expressions for an expression index. */
  readonly keys: readonly string[];
  readonly predicate?: string;
}

type IndexDefinition = NonNullable<Definition['indexes']>[number];

/**
 * An index's keys in index order. The resolved `db.keys` keeps the order the
 * database reported, mixing fields and expressions; `fields` and `expressions`
 * are split apart, so they are only the fallback when `db.keys` is absent.
 */
function indexKeys(index: IndexDefinition, ordered: unknown): string[] {
  if (Array.isArray(ordered) && ordered.length) {
    return ordered.flatMap((key: unknown) => {
      if (typeof key !== 'object' || key === null) return [];
      const { field, expression, order } = key as Record<string, unknown>;
      const text =
        typeof field === 'string' ? field : expressionText(expression);
      if (text === undefined) return [];
      return [order === 'desc' ? `${text} DESC` : text];
    });
  }
  return [
    ...(index.fields ?? []).map((field) =>
      index.order?.[field] === 'desc' ? `${field} DESC` : field,
    ),
    ...(index.expressions ?? []).flatMap((expression) => {
      const text = expressionText(expression);
      return text === undefined ? [] : [text];
    }),
  ];
}

/** The secondary indexes a definition declares. Keys behind constraints are listed with the constraints instead. */
export function indexRows(definition: Definition): IndexRow[] {
  return (definition.indexes ?? []).map((index) => {
    const db = index.db ?? {};
    const predicate =
      expressionText(index.predicate) ?? expressionText(db.predicate);
    return {
      ...(index.name ? { name: index.name } : {}),
      ...(index.type ? { method: index.type } : {}),
      unique: db.unique === true,
      partial: db.partial === true || predicate !== undefined,
      keys: indexKeys(index, db.keys),
      ...(predicate === undefined ? {} : { predicate }),
    };
  });
}

export interface ConstraintRow {
  readonly kind: 'unique' | 'check';
  readonly name?: string;
  /** The fields a unique key covers, or a check's expression. */
  readonly detail: string;
}

/**
 * The unique and check constraints a definition declares. Primary and foreign
 * keys already show on their fields, as a badge and a reference.
 */
export function constraintRows(definition: Definition): ConstraintRow[] {
  return (definition.constraints ?? []).flatMap(
    (constraint: Constraint): ConstraintRow[] => {
      const name = constraint.name ? { name: constraint.name } : {};
      if (constraint.type === 'unique')
        return [
          {
            kind: 'unique',
            ...name,
            detail: `(${constraint.fields.join(', ')})`,
          },
        ];
      if (constraint.type === 'check')
        return [
          {
            kind: 'check',
            ...name,
            detail: expressionText(constraint.expression) ?? '',
          },
        ];
      return [];
    },
  );
}

/** The SQL behind a view, when the database reported it. */
export function viewSql(definition: Definition): string | undefined {
  return definition.view?.asRaw?.sql || undefined;
}

type Warning = CollectionDetail['collection']['warnings'][number];

/** One inspection note, in terms the page translates rather than the server's English message. */
export interface WarningNote {
  /** Translation key under `databaseExplorer.warning`, or undefined for a note only the server can word. */
  readonly kind?: 'partial' | 'unsupported' | 'incomplete' | 'jsonDefault';
  readonly aspect?: string;
  readonly message: string;
}

const WARNING_KINDS: Readonly<Record<string, WarningNote['kind']>> = {
  COLLECTION_INSPECTION_PARTIAL: 'partial',
  COLLECTION_INSPECTION_UNSUPPORTED: 'unsupported',
  COLLECTION_INSPECTION_WARNING: 'incomplete',
  COLLECTION_JSON_DEFAULT_INVALID: 'jsonDefault',
};

/**
 * The warnings the server attached to a definition, one per distinct thing
 * they say. A dialect often reports an aspect as partial and then explains
 * why in a second warning about the same aspect; the page says it once.
 */
export function warningNotes(warnings: readonly Warning[]): WarningNote[] {
  const notes = new Map<string, WarningNote>();
  for (const warning of warnings) {
    const kind = WARNING_KINDS[warning.code];
    const aspect = warning.aspect;
    const note: WarningNote = {
      ...(kind ? { kind } : {}),
      ...(aspect ? { aspect } : {}),
      message: warning.message || warning.code,
    };
    const id =
      kind === 'partial' || kind === 'incomplete'
        ? `partial:${aspect ?? ''}`
        : kind
          ? `${kind}:${aspect ?? ''}`
          : note.message;
    if (!notes.has(id)) notes.set(id, note);
  }
  return [...notes.values()];
}

export type PhysicalSchema = PhysicalCollectionDetail['schema']['physical'];

/**
 * Splits an identifier where a line may break: after `_`, `-`, `.` or `/`, and
 * before an upper-case letter that follows a lower-case letter or digit, so a
 * long camelCase or snake_case name wraps between words instead of mid-word.
 */
export function wordBreaks(
  name: string,
): { readonly text: string; readonly start: number }[] {
  const parts: { text: string; start: number }[] = [];
  let start = 0;
  for (const text of name.split(
    /(?<=[_\-./])|(?<=[\p{Ll}\p{Nd}])(?=\p{Lu})/u,
  )) {
    parts.push({ text, start });
    start += text.length;
  }
  return parts;
}
