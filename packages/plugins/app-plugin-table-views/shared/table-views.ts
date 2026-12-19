/**
 * Table settings: the table declaration (which fields may be filtered and sorted), a configuration and the records the
 * `/api/tableViewSettings` and `/api/tableViewDefaults` endpoints answer. Shared by the browser and the server, so a list
 * endpoint and the settings drawer apply one allow list.
 */

/**
 * The filter operators a view can use. `contains` is for text, `gte` and `lte` for numbers and dates; `empty` and
 * `notEmpty` take no value; `within` is a range of days relative to today (`today`, `thisWeek`, `thisMonth`, or a number
 * of days ending today), which the browser turns into `gte` and `lte` bounds of its own time zone before asking a list.
 */
export const TABLE_VIEW_FILTER_OPS = [
  'eq',
  'ne',
  'contains',
  'gte',
  'lte',
  'empty',
  'notEmpty',
  'within',
] as const;
export type TableViewFilterOp = (typeof TABLE_VIEW_FILTER_OPS)[number];

/** The named ranges of `within`; a number instead means that many days ending today. */
export const TABLE_VIEW_RELATIVE_RANGES = [
  'today',
  'thisWeek',
  'thisMonth',
] as const;
export type TableViewRelativeRange =
  (typeof TABLE_VIEW_RELATIVE_RANGES)[number];
/** Longest "last N days" a `within` condition may name. */
export const MAX_RELATIVE_DAYS = 366;
/** The value of a `user` condition that means whoever is signed in. */
export const CURRENT_USER = 'me';

/**
 * The field types follow the Collection's own temporal types, because each compares differently:
 *
 * - `date`: a calendar day (a `date` field), values `YYYY-MM-DD`.
 * - `datetime`: a wall-clock time without a zone (a `datetime` field), values `YYYY-MM-DDTHH:mm:ss[.sss]` and never an
 *   offset — the Repository would read an offset in the server's zone, so a day picked in another zone would select
 *   the wrong rows.
 * - `datetimeTz`: an instant (a `datetimeTz` field), values `YYYY-MM-DDTHH:mm:ss[.sss]` with `Z` or `±hh:mm`.
 *
 * Years run from 1000 to 9999, as the Repository stores them. A time has no "equals" a person could type, so both time
 * types are filtered by range only, both bounds inclusive.
 */
export type TableFieldType =
  'string' | 'enum' | 'number' | 'date' | 'datetime' | 'datetimeTz' | 'user';

/**
 * Which operators each field type accepts at all; a field declares the subset it allows. A `user` field holds a user's
 * id; its value may also be `me` (`CURRENT_USER`), which the browser replaces with the signed-in person's id.
 */
const OPS_BY_TYPE: Readonly<
  Record<TableFieldType, readonly TableViewFilterOp[]>
> = {
  string: ['eq', 'ne', 'contains', 'empty', 'notEmpty'],
  enum: ['eq', 'ne', 'empty', 'notEmpty'],
  number: ['eq', 'ne', 'gte', 'lte', 'empty', 'notEmpty'],
  date: ['eq', 'ne', 'gte', 'lte', 'within', 'empty', 'notEmpty'],
  datetime: ['gte', 'lte', 'within', 'empty', 'notEmpty'],
  datetimeTz: ['gte', 'lte', 'within', 'empty', 'notEmpty'],
  user: ['eq', 'ne', 'empty', 'notEmpty'],
};

const isDayType = (
  type: TableFieldType,
): type is 'date' | 'datetime' | 'datetimeTz' =>
  type === 'date' || type === 'datetime' || type === 'datetimeTz';

/**
 * The operators a field can be filtered with: the ones it declares, and with any of them also `empty` and `notEmpty`;
 * a day field that allows both `gte` and `lte` also allows `within`, which is only a pair of those bounds.
 */
export function fieldFilterOps(
  field: TableSourceField | undefined,
): readonly TableViewFilterOp[] {
  const declared = field?.filter ?? [];
  if (!field || !declared.length) return [];
  const ops = new Set<TableViewFilterOp>(declared);
  ops.add('empty');
  ops.add('notEmpty');
  if (isDayType(field.type) && ops.has('gte') && ops.has('lte'))
    ops.add('within');
  return OPS_BY_TYPE[field.type].filter((op) => ops.has(op));
}

/** Whether the operator compares with no value. */
export const takesNoValue = (op: TableViewFilterOp): boolean =>
  op === 'empty' || op === 'notEmpty';

export interface TableSourceField {
  readonly type: TableFieldType;
  /** The operators this field may be filtered with; omitted or empty means it cannot be filtered. */
  readonly filter?: readonly TableViewFilterOp[];
  /** Whether the list may be sorted by this field. */
  readonly sort?: boolean;
  /** The allowed values of an `enum` field. */
  readonly values?: readonly string[];
}

/**
 * A table that supports table settings. `key` is unique across the application and starts with the area that owns the
 * table (`procurement.requests`); `fields` is the allow list: a field the list endpoint filters or sorts by must be named here,
 * with each operator it accepts. Field names are the Collection's field names.
 */
export interface TableSource {
  readonly key: string;
  readonly fields: Readonly<Record<string, TableSourceField>>;
}

const TABLE_KEY = /^[a-z][a-zA-Z0-9-]*(\.[a-zA-Z][a-zA-Z0-9-]*)+$/u;

/** Declares a table once for the browser and the server; refuses an operator its field type cannot use. */
export function defineTableSource<const S extends TableSource>(source: S): S {
  if (!TABLE_KEY.test(source.key) || source.key.length > 128)
    throw new Error(
      `Table key "${source.key}" must look like "<area>.<table>".`,
    );
  for (const [name, field] of Object.entries(source.fields)) {
    const allowed = OPS_BY_TYPE[field.type];
    for (const op of field.filter ?? [])
      if (!allowed.includes(op))
        throw new Error(
          `Field "${name}" of table "${source.key}" (${field.type}) cannot use "${op}".`,
        );
    if (field.type === 'enum' && !field.values?.length)
      throw new Error(
        `Enum field "${name}" of table "${source.key}" needs its values.`,
      );
  }
  return source;
}

export interface TableViewFilter {
  readonly field: string;
  readonly op: TableViewFilterOp;
  readonly value: string | number;
}

export interface TableViewSort {
  readonly id: string;
  readonly desc: boolean;
}

export interface TableViewColumn {
  readonly id: string;
  readonly visible: boolean;
  /** A display name of the view's own; omitted shows the column's own name. */
  readonly label?: string;
  /** A width in pixels dragged on the table's header; omitted lets the table size the column. */
  readonly width?: number;
}

/** Narrowest and widest a dragged column may be, in pixels. */
export const MIN_COLUMN_WIDTH = 48;
export const MAX_COLUMN_WIDTH = 1200;
/** Most leading columns that may be frozen. */
export const MAX_FROZEN_COLUMNS = 5;

export const TABLE_VIEW_DENSITIES = [
  'compact',
  'standard',
  'comfortable',
] as const;
export type TableViewDensity = (typeof TABLE_VIEW_DENSITIES)[number];

export const TABLE_VIEW_PAGE_SIZES = [10, 20, 50, 100] as const;

/** Most filters and sort fields one view or one list request may carry. */
export const MAX_VIEW_FILTERS = 20;
/**
 * Most conditions one list request may carry: a view's default conditions, each `within` sent as two bounds, and the
 * table's own temporary conditions on top.
 */
export const MAX_LIST_FILTERS = 60;
/** Most temporary conditions the table's own filter may add. */
export const MAX_TEMPORARY_FILTERS = 10;
/** Longest keyword the table's search box sends. */
export const MAX_SEARCH_LENGTH = 100;
export const MAX_VIEW_SORTS = 5;
/** Largest stored configuration, in characters of its JSON. */
export const MAX_VIEW_CONFIG_LENGTH: number = 16 * 1024;

export interface TableViewConfig {
  readonly version: 1;
  /** Column order and visibility; a column the view does not list keeps its place and shows. */
  readonly columns: readonly TableViewColumn[];
  /** Whether the first column is frozen; kept for configurations saved before `freezeCount`. */
  readonly freezeFirst: boolean;
  /** How many leading visible columns stay in place while the table scrolls sideways; wins over `freezeFirst`. */
  readonly freezeCount?: number;
  readonly sort: readonly TableViewSort[];
  readonly filters: readonly TableViewFilter[];
  readonly density: TableViewDensity;
  readonly pageSize: number;
}

/**
 * `personal` is one person's settings of a table, at most one per person and table; `default` is the one setting of a
 * table that applies to everyone without settings of their own, at most one per table.
 */
export type TableViewScope = 'personal' | 'default';

/** The owner of every `default` row: the everyone default belongs to no one, which keeps it to one per table. */
export const EVERYONE = '*';

export interface TableView {
  readonly id: string;
  readonly tableKey: string;
  readonly scope: TableViewScope;
  /** The person whose settings these are; `*` for a table's everyone default. */
  readonly ownerId: string;
  readonly config: TableViewConfig;
  readonly updatedAt: string;
}

/** What `GET /api/tableViewSettings?table=` answers for the signed-in person. */
export interface TableViewSettings {
  /** The person's own table settings, or null when they use the table's default. */
  readonly personal: TableView | null;
  /** The setting an administrator made everyone's default, or null for the table's own default. */
  readonly tableDefault: TableView | null;
  /** Whether this person may change their own table settings. */
  readonly canCustomize: boolean;
  /** Whether this person may make a setting everyone's default, and restore the table's own. */
  readonly canPublish: boolean;
}

/** How many leading columns a configuration freezes. */
export function frozenCount(config: TableViewConfig): number {
  return Math.min(
    MAX_FROZEN_COLUMNS,
    Math.max(0, config.freezeCount ?? (config.freezeFirst ? 1 : 0)),
  );
}

/** Why a filter or sort was refused. */
export interface TableViewQueryProblem {
  readonly field: string;
  readonly reason: 'notAllowed' | 'invalidValue' | 'duplicateSort';
}

// These checks mirror the Repository's temporal value contract (`normalizeTemporalValue` in `@nocobase/db`), so a value
// a view saves is always one the list query can run; `tests/shared.test.ts` holds the two together.
const DATE = /^(\d{4})-(\d{2})-(\d{2})$/u;
const DATETIME =
  /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d{1,3})?(Z|[+-]\d{2}:\d{2})?$/u;

function isCalendarDay(year: number, month: number, day: number): boolean {
  if (year < 1000 || year > 9999) return false;
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

/** `Z` or a real zone offset: at most `±14:00`, minutes below 60, and never `-00:00`. */
function isOffset(offset: string): boolean {
  if (offset === 'Z') return true;
  if (offset === '-00:00') return false;
  const hours = Number(offset.slice(1, 3));
  const minutes = Number(offset.slice(4));
  return !(hours > 14 || minutes > 59 || (hours === 14 && minutes !== 0));
}

/** A calendar day as `YYYY-MM-DD` that exists, in the years 1000 to 9999. */
export function isDateOnly(value: unknown): value is string {
  const match = typeof value === 'string' ? DATE.exec(value) : null;
  return (
    !!match &&
    isCalendarDay(Number(match[1]), Number(match[2]), Number(match[3]))
  );
}

/**
 * A time of the given type: `datetime` is a wall-clock `YYYY-MM-DDTHH:mm:ss[.sss]` without an offset; `datetimeTz` is
 * the same with an offset, and the instant it names also falls in the years 1000 to 9999.
 */
export function isTimeValue(
  type: 'datetime' | 'datetimeTz',
  value: unknown,
): value is string {
  const match = typeof value === 'string' ? DATETIME.exec(value) : null;
  if (!match) return false;
  const [, year, month, day, hours, minutes, seconds, offset] = match;
  if (
    !isCalendarDay(Number(year), Number(month), Number(day)) ||
    Number(hours) > 23 ||
    Number(minutes) > 59 ||
    Number(seconds) > 59
  )
    return false;
  if (type === 'datetime') return offset === undefined;
  if (offset === undefined || !isOffset(offset)) return false;
  const instant = new Date(value as string);
  const utcYear = instant.getUTCFullYear();
  return (
    Number.isFinite(instant.getTime()) && utcYear >= 1000 && utcYear <= 9999
  );
}

/**
 * The bound a picked calendar day becomes for a filter, `undefined` when it cannot be one. A `date` field takes the day
 * itself. A time field takes the day's first moment for "is at least" and its last for "is at most", so both bounds
 * include the whole day: for `datetime` as the wall clock itself (no zone is involved), for `datetimeTz` as the
 * instants that begin and end that day in the browser's zone.
 */
export function dayBound(
  type: 'date' | 'datetime' | 'datetimeTz',
  op: TableViewFilterOp,
  day: { readonly year: number; readonly month: number; readonly day: number },
): string | undefined {
  const pad = (n: number, width = 2) => String(n).padStart(width, '0');
  const date = `${pad(day.year, 4)}-${pad(day.month)}-${pad(day.day)}`;
  if (type === 'date') return isDateOnly(date) ? date : undefined;
  const clock = op === 'lte' ? 'T23:59:59.999' : 'T00:00:00.000';
  if (type === 'datetime') {
    const value = `${date}${clock}`;
    return isTimeValue(type, value) ? value : undefined;
  }
  if (!isDateOnly(date)) return undefined;
  // Both bounds come from local midnights, never from a local clock reading: when the clock is turned back before
  // midnight, "23:59:59.999" happens twice and reading it picks the earlier one, losing the repeated hour. The day
  // ends 1 ms before the next day starts, whatever its length; a midnight that does not exist (clocks turned forward)
  // starts the day at its first existing moment.
  const value = new Date(
    op === 'lte'
      ? localMidnight(day.year, day.month, day.day + 1).getTime() - 1
      : localMidnight(day.year, day.month, day.day).getTime(),
  ).toISOString();
  return isTimeValue(type, value) ? value : undefined;
}

/** The first moment of a local calendar day; `day` may run past the month's end into the next. */
function localMidnight(year: number, month: number, day: number): Date {
  const at = new Date(2000, 0, 1);
  // `setFullYear` keeps years below 100 as written, unlike the `Date` constructor.
  at.setFullYear(year, month - 1, day);
  at.setHours(0, 0, 0, 0);
  return at;
}

/** The calendar day a filter bound shows in a day picker: the day it names as written, or, for an instant, locally. */
export function boundDay(
  type: 'date' | 'datetime' | 'datetimeTz',
  value: unknown,
): { year: number; month: number; day: number } | undefined {
  const valid = type === 'date' ? isDateOnly(value) : isTimeValue(type, value);
  if (!valid) return undefined;
  if (type === 'datetimeTz') {
    const at = new Date(value as string);
    return {
      year: at.getFullYear(),
      month: at.getMonth() + 1,
      day: at.getDate(),
    };
  }
  const [year, month, day] = (value as string)
    .slice(0, 10)
    .split('-')
    .map(Number);
  return { year, month, day };
}

/** Checks filters and sort against the table's allow list; the first problem found, or undefined. */
export function checkViewQuery(
  source: TableSource,
  query: {
    readonly filters: readonly TableViewFilter[];
    readonly sort: readonly TableViewSort[];
  },
): TableViewQueryProblem | undefined {
  const sorted = new Set<string>();
  for (const { id } of query.sort) {
    if (!Object.hasOwn(source.fields, id) || !source.fields[id].sort)
      return { field: id, reason: 'notAllowed' };
    // One direction per field, as the `orderBy` parameter allows.
    if (sorted.has(id)) return { field: id, reason: 'duplicateSort' };
    sorted.add(id);
  }
  for (const { field: name, op, value } of query.filters) {
    const field = Object.hasOwn(source.fields, name)
      ? source.fields[name]
      : undefined;
    if (!fieldFilterOps(field).includes(op))
      return { field: name, reason: 'notAllowed' };
    if (!field) return { field: name, reason: 'notAllowed' };
    if (takesNoValue(op)) continue;
    if (op === 'within') {
      const relative =
        typeof value === 'number'
          ? Number.isInteger(value) && value >= 1 && value <= MAX_RELATIVE_DAYS
          : (TABLE_VIEW_RELATIVE_RANGES as readonly string[]).includes(value);
      if (!relative) return { field: name, reason: 'invalidValue' };
      continue;
    }
    const valid =
      field.type === 'number'
        ? typeof value === 'number' && Number.isFinite(value)
        : field.type === 'date'
          ? isDateOnly(value)
          : field.type === 'datetime' || field.type === 'datetimeTz'
            ? isTimeValue(field.type, value)
            : field.type === 'enum'
              ? typeof value === 'string' && field.values!.includes(value)
              : field.type === 'user'
                ? typeof value === 'string' &&
                  value.length > 0 &&
                  value.length <= 64
                : typeof value === 'string' &&
                  value.length > 0 &&
                  value.length <= 200;
    if (!valid) return { field: name, reason: 'invalidValue' };
  }
  return undefined;
}

/** The `orderBy` query parameter: `field` or `field desc`, comma separated (the format `useTableUrlState` writes). */
export function formatOrderBy(sort: readonly TableViewSort[]): string {
  return sort.map(({ id, desc }) => (desc ? `${id} desc` : id)).join(',');
}

/** Reads `orderBy`; undefined when it is malformed. */
export function parseOrderBy(text: string): TableViewSort[] | undefined {
  if (!text.trim()) return [];
  const result: TableViewSort[] = [];
  for (const part of text.split(',')) {
    const [id, direction = 'asc', ...rest] = part.trim().split(/\s+/u);
    if (!id || rest.length || (direction !== 'asc' && direction !== 'desc'))
      return undefined;
    if (result.some((sort) => sort.id === id)) return undefined;
    result.push({ id, desc: direction === 'desc' });
  }
  return result;
}

/** The fields a keyword search looks in: every field that may be filtered with `contains`. */
export function searchFields(source: TableSource): string[] {
  return Object.entries(source.fields)
    .filter(([, field]) => field.filter?.includes('contains'))
    .map(([name]) => name);
}

/** The `filter` query parameter: the view's filters as a JSON array. */
export function formatViewFilters(filters: readonly TableViewFilter[]): string {
  return JSON.stringify(
    filters.map(({ field, op, value }) => ({ field, op, value })),
  );
}

/** The table's own default configuration, from its columns. */
export function systemViewConfig(
  columns: readonly { readonly id: string; readonly hidden?: boolean }[],
  defaults: {
    readonly sort?: readonly TableViewSort[];
    readonly pageSize?: number;
    readonly density?: TableViewDensity;
  } = {},
): TableViewConfig {
  return {
    version: 1,
    columns: columns.map((column) => ({
      id: column.id,
      visible: !column.hidden,
    })),
    freezeFirst: false,
    freezeCount: 0,
    sort: [...(defaults.sort ?? [])],
    filters: [],
    density: defaults.density ?? 'standard',
    pageSize: defaults.pageSize ?? 20,
  };
}

/**
 * The part of a saved configuration the table still allows: sort fields and conditions it no longer accepts are
 * dropped (a view saved before the allow list changed), so a copy or a list request never carries them.
 */
export function allowedViewConfig(
  source: TableSource,
  config: TableViewConfig,
): TableViewConfig {
  const sort: TableViewSort[] = [];
  for (const item of config.sort)
    if (!checkViewQuery(source, { filters: [], sort: [...sort, item] }))
      sort.push(item);
  return {
    ...config,
    sort,
    filters: config.filters.filter(
      (item) => !checkViewQuery(source, { filters: [item], sort: [] }),
    ),
  };
}

/** The first and last calendar day of a `within` range, from the given local day. */
export function relativeDays(
  range: TableViewRelativeRange | number,
  today: Date,
): {
  readonly from: { year: number; month: number; day: number };
  readonly to: { year: number; month: number; day: number };
} {
  const day = (at: Date) => ({
    year: at.getFullYear(),
    month: at.getMonth() + 1,
    day: at.getDate(),
  });
  const shifted = (days: number) => {
    const at = new Date(today.getTime());
    at.setDate(at.getDate() + days);
    return at;
  };
  if (range === 'today') return { from: day(today), to: day(today) };
  if (range === 'thisWeek') {
    // Weeks start on Monday.
    const sinceMonday = (today.getDay() + 6) % 7;
    return {
      from: day(shifted(-sinceMonday)),
      to: day(shifted(6 - sinceMonday)),
    };
  }
  if (range === 'thisMonth') {
    const first = new Date(today.getFullYear(), today.getMonth(), 1);
    const last = new Date(today.getFullYear(), today.getMonth() + 1, 0);
    return { from: day(first), to: day(last) };
  }
  return { from: day(shifted(1 - range)), to: day(today) };
}

/**
 * The conditions a list endpoint receives: a `within` condition becomes its two inclusive day bounds in the browser's
 * time zone, and `me` in a `user` condition becomes the signed-in person's id. Conditions already in list form pass
 * through unchanged.
 */
export function resolveViewFilters(
  source: TableSource,
  filters: readonly TableViewFilter[],
  context: { readonly today?: Date; readonly userId?: string } = {},
): TableViewFilter[] {
  const today = context.today ?? new Date();
  const result: TableViewFilter[] = [];
  for (const filter of filters) {
    const type = Object.hasOwn(source.fields, filter.field)
      ? source.fields[filter.field].type
      : undefined;
    if (filter.op === 'within' && type && isDayType(type)) {
      const range = relativeDays(
        filter.value as TableViewRelativeRange | number,
        today,
      );
      const from = dayBound(type, 'gte', range.from);
      const to = dayBound(type, 'lte', range.to);
      if (from !== undefined)
        result.push({ field: filter.field, op: 'gte', value: from });
      if (to !== undefined)
        result.push({ field: filter.field, op: 'lte', value: to });
      continue;
    }
    if (
      type === 'user' &&
      filter.value === CURRENT_USER &&
      context.userId !== undefined
    ) {
      result.push({ ...filter, value: context.userId });
      continue;
    }
    result.push(filter);
  }
  return result;
}
