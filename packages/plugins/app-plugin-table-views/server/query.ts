import { ApiError } from '@nocobase/app-server/router';
import type {
  FilterBuilder,
  FilterNode,
  SortBuilder,
  SortExpression,
} from '@nocobase/repository-input';
import { z } from 'zod';
import {
  MAX_LIST_FILTERS,
  MAX_SEARCH_LENGTH,
  MAX_VIEW_SORTS,
  TABLE_VIEW_FILTER_OPS,
  checkViewQuery,
  dayBound,
  parseOrderBy,
  relativeDays,
  searchFields,
  type TableViewRelativeRange,
  type TableSource,
  type TableViewFilter,
  type TableViewQueryProblem,
  type TableViewSort,
} from '../shared/table-views.js';

/** The refusal for a filter or sort outside the table's allow list, or a value its field cannot take. */
export function viewQueryError(problem: TableViewQueryProblem): ApiError {
  if (problem.reason === 'duplicateSort')
    return new ApiError({
      domain: 'tableViews',
      status: 'INVALID_ARGUMENT',
      reason: 'TABLE_VIEW_QUERY_INVALID',
      message: `Field "${problem.field}" is sorted more than once.`,
      metadata: { field: problem.field },
    });
  return problem.reason === 'notAllowed'
    ? new ApiError({
        domain: 'tableViews',
        status: 'INVALID_ARGUMENT',
        reason: 'TABLE_VIEW_FIELD_NOT_ALLOWED',
        message: `Field "${problem.field}" cannot be filtered or sorted this way on this table.`,
        metadata: { field: problem.field },
      })
    : new ApiError({
        domain: 'tableViews',
        status: 'INVALID_ARGUMENT',
        reason: 'TABLE_VIEW_FILTER_VALUE_INVALID',
        message: `The filter value for "${problem.field}" does not fit the field.`,
        metadata: { field: problem.field },
      });
}

const invalidQuery = (message: string) =>
  new ApiError({
    domain: 'tableViews',
    status: 'INVALID_ARGUMENT',
    reason: 'TABLE_VIEW_QUERY_INVALID',
    message,
  });

/** One filter as stored in a view and sent in the `filter` parameter. */
export const ViewFilterSchema: z.ZodType<TableViewFilter> = z.strictObject({
  field: z.string().min(1).max(100),
  op: z.enum(TABLE_VIEW_FILTER_OPS),
  value: z.union([z.string().max(200), z.number()]),
});
const FiltersSchema = z.array(ViewFilterSchema).max(MAX_LIST_FILTERS);

export interface ViewQuery {
  readonly filters: readonly TableViewFilter[];
  readonly sort: readonly TableViewSort[];
  /** The table's search box: rows where any text field that allows `contains` contains it. */
  readonly search?: string;
}

/**
 * Reads a list endpoint's `filter` (a JSON array of `{ field, op, value }`) and `orderBy` (`a,b desc`) parameters and
 * checks them against the table's allow list. A field or operator the table does not allow is refused with 400
 * `TABLE_VIEW_FIELD_NOT_ALLOWED`, never silently ignored.
 */
export function parseViewQuery(
  source: TableSource,
  query: {
    readonly filter?: string;
    readonly orderBy?: string;
    readonly search?: string;
  },
): ViewQuery {
  let filters: TableViewFilter[] = [];
  if (query.filter?.trim()) {
    let raw: unknown;
    try {
      raw = JSON.parse(query.filter);
    } catch {
      throw invalidQuery('The filter parameter is not JSON.');
    }
    const parsed = FiltersSchema.safeParse(raw);
    if (!parsed.success)
      throw invalidQuery('The filter parameter is not a list of filters.');
    filters = parsed.data;
  }
  const sort = parseOrderBy(query.orderBy ?? '');
  if (!sort || sort.length > MAX_VIEW_SORTS)
    throw invalidQuery('The orderBy parameter is malformed.');
  const problem = checkViewQuery(source, { filters, sort });
  if (problem) throw viewQueryError(problem);
  const search = query.search?.trim();
  if (search && search.length > MAX_SEARCH_LENGTH)
    throw invalidQuery('The search parameter is too long.');
  return { filters, sort, ...(search ? { search } : {}) };
}

/**
 * A checked view query as a Repository `filter`; undefined when it has no filters and no search. Pass the whole
 * `ViewQuery` so the table's search applies too; a list of filters alone is still accepted.
 */
export function viewFilter(
  source: TableSource,
  query: ViewQuery | readonly TableViewFilter[],
): ((f: FilterBuilder) => FilterNode) | undefined {
  const filters = 'filters' in query ? query.filters : query;
  const search = 'filters' in query ? query.search : undefined;
  const searched = search ? searchFields(source) : [];
  if (!filters.length && !searched.length) return undefined;
  return (f) =>
    f.and([
      ...filters.flatMap((filter) => condition(f, source, filter)),
      ...(searched.length
        ? [
            f.or(
              searched.map((field) =>
                f.string(field).includes(search!, { mode: 'insensitive' }),
              ),
            ),
          ]
        : []),
    ]);
}

function condition(
  f: FilterBuilder,
  source: TableSource,
  { field, op, value }: TableViewFilter,
): FilterNode[] {
  const type = source.fields[field]?.type;
  const day = type === 'date' || type === 'datetime' || type === 'datetimeTz';
  if (op === 'empty' || op === 'notEmpty') {
    const operators =
      type === 'number'
        ? f.number(field)
        : day
          ? f.date(field)
          : f.string(field);
    return [op === 'empty' ? operators.empty() : operators.notEmpty()];
  }
  if (op === 'within' && day) {
    // The browser sends its own day bounds; a request that still carries `within` is answered in the server's zone.
    const range = relativeDays(
      value as TableViewRelativeRange | number,
      new Date(),
    );
    const from = dayBound(type, 'gte', range.from);
    const to = dayBound(type, 'lte', range.to);
    const d = f.date(field);
    return [
      ...(from === undefined ? [] : [d.notBefore(from)]),
      ...(to === undefined ? [] : [d.notAfter(to)]),
    ];
  }
  if (type === 'number') {
    const n = f.number(field);
    return [
      op === 'gte'
        ? n.gte(value)
        : op === 'lte'
          ? n.lte(value)
          : op === 'ne'
            ? n.ne(value)
            : n.eq(value),
    ];
  }
  // A `date` field compares calendar days (`YYYY-MM-DD`), a `datetime` field wall-clock times without an offset
  // and a `datetimeTz` field instants; the two time types are only ever filtered by range, both bounds
  // inclusive. `checkViewQuery` already held each value to the shape the Repository accepts for its type.
  if (day) {
    const d = f.date(field);
    const at = String(value);
    return [
      op === 'gte'
        ? d.notBefore(at)
        : op === 'lte'
          ? d.notAfter(at)
          : op === 'ne'
            ? d.notOn(at)
            : d.on(at),
    ];
  }
  const s = f.string(field);
  const text = String(value);
  // The Repository escapes LIKE wildcards itself, so `%` and `_` match literally.
  return [
    op === 'contains'
      ? s.includes(text, { mode: 'insensitive' })
      : op === 'ne'
        ? s.ne(text)
        : s.eq(text),
  ];
}

/**
 * A checked view sort as a Repository `sort`, ending with `tiebreak` ascending (unless already sorted by it) so pages
 * never overlap or skip rows; `fallback` applies when the view has no sort.
 */
export function viewSort(
  sort: readonly TableViewSort[],
  options: {
    readonly tiebreak?: string;
    readonly fallback?: readonly TableViewSort[];
  } = {},
): (builder: SortBuilder) => readonly SortExpression[] {
  const tiebreak = options.tiebreak ?? 'id';
  const effective = sort.length ? sort : (options.fallback ?? []);
  return (builder) => [
    ...effective.map(({ id, desc }) =>
      desc ? builder.field(id).desc() : builder.field(id).asc(),
    ),
    ...(effective.some((item) => item.id === tiebreak)
      ? []
      : [builder.field(tiebreak).asc()]),
  ];
}
