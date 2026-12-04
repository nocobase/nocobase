// An in-memory stand-in for `/api/tableViewSettings`, `/api/tableViewDefaults` and one list endpoint, for the client test and the browser fixture. It
// applies the same allow list as the server (`checkViewQuery`) and filters, sorts and pages its rows itself; the real
// server behavior is covered by tests/server/table-views.test.ts.
import {
  checkViewQuery,
  defineTableSource,
  parseOrderBy,
  type TableView,
  type TableViewConfig,
  type TableViewFilter,
  type TableViewSettings,
} from '../../shared/table-views.js';
import type {
  TableViewColumnSpec,
  TableViewPage,
  TableViewRequest,
  TableViewStore,
} from '../../client/index.js';

export const deviceSource = defineTableSource({
  key: 'fixture.devices',
  fields: {
    code: { type: 'string', filter: ['eq', 'ne', 'contains'], sort: true },
    name: { type: 'string', filter: ['contains'], sort: true },
    status: {
      type: 'enum',
      values: ['active', 'repair', 'retired'],
      filter: ['eq', 'ne'],
    },
    price: { type: 'number', filter: ['gte', 'lte'], sort: true },
    purchasedAt: { type: 'date', filter: ['gte', 'lte'], sort: true },
  },
});

export interface Device {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly status: 'active' | 'repair' | 'retired';
  readonly price: number;
  readonly purchasedAt: string;
  readonly location: string;
}

export const deviceColumns: readonly TableViewColumnSpec<Device>[] = [
  { id: 'code', label: 'Code' },
  { id: 'name', label: 'Name' },
  {
    id: 'status',
    label: 'Status',
    options: [
      { value: 'active', label: 'Active' },
      { value: 'repair', label: 'Under repair' },
      { value: 'retired', label: 'Retired' },
    ],
  },
  { id: 'price', label: 'Price' },
  {
    id: 'purchasedAt',
    label: 'Purchased',
    exportValue: (row) => row.purchasedAt.slice(0, 10),
  },
  { id: 'location', label: 'Location', hidden: true },
];

const STATUSES = ['active', 'repair', 'retired'] as const;
const NAMES = ['Centrifuge', 'Microscope', 'Incubator', 'Spectrometer'];

/** 45 deterministic devices. */
export const devices: readonly Device[] = Array.from(
  { length: 45 },
  (_, index) => ({
    id: `device-${index + 1}`,
    code: `EQ-${String(index + 1).padStart(3, '0')}`,
    name: `${NAMES[index % NAMES.length]} ${Math.floor(index / NAMES.length) + 1}`,
    status: STATUSES[index % STATUSES.length]!,
    price: 1000 + ((index * 37) % 50) * 100,
    // A date column: `YYYY-MM-DD`, as the Repository reads and writes a `date` field.
    purchasedAt: `2025-${String((index % 12) + 1).padStart(2, '0')}-${String((index % 27) + 1).padStart(2, '0')}`,
    location: `Building ${String.fromCharCode(65 + (index % 3))}`,
  }),
);

export class HttpError extends Error {
  constructor(
    readonly status: number,
    readonly reason: string,
  ) {
    super(reason);
  }
}

interface Options {
  readonly userId?: string;
  readonly canCustomize?: boolean;
  readonly canPublish?: boolean;
  /** The person's settings and the table's everyone default before the page opens. */
  readonly personal?: TableViewConfig;
  readonly tableDefault?: TableViewConfig;
  /** Keep the settings in this browser's local storage, so a reload finds them (the browser fixture). */
  readonly persistKey?: string;
  /** Answer list pages of at most this many rows, reporting it as `meta.pageSize` (an endpoint with a smaller cap). */
  readonly maxPageSize?: number;
}

function matches(row: Device, filter: TableViewFilter): boolean {
  const value = row[filter.field as keyof Device];
  const type = deviceSource.fields[filter.field as 'code']?.type;
  if (filter.op === 'empty') return value === '' || value == null;
  if (filter.op === 'notEmpty') return !(value === '' || value == null);
  const left =
    type === 'date'
      ? Date.parse(String(value))
      : type === 'number'
        ? Number(value)
        : String(value);
  const right =
    type === 'date'
      ? Date.parse(String(filter.value))
      : type === 'number'
        ? Number(filter.value)
        : String(filter.value);
  switch (filter.op) {
    case 'eq':
      return left === right;
    case 'ne':
      return left !== right;
    case 'contains':
      return String(left).toLowerCase().includes(String(right).toLowerCase());
    case 'gte':
      return left >= right;
    case 'lte':
      return left <= right;
    default:
      return false;
  }
}

const asView = (
  id: string,
  scope: TableView['scope'],
  config: TableViewConfig,
): TableView => ({
  id,
  tableKey: deviceSource.key,
  scope,
  ownerId: scope === 'default' ? '*' : 'me',
  config,
  updatedAt: new Date().toISOString(),
});

export function createTableViewsBackend(options: Options = {}) {
  const canCustomize = options.canCustomize ?? true;
  const canPublish = options.canPublish ?? false;
  const stored = options.persistKey
    ? (JSON.parse(localStorage.getItem(options.persistKey) ?? 'null') as {
        personal: TableView | null;
        tableDefault: TableView | null;
      } | null)
    : null;
  let personal: TableView | null =
    stored?.personal ??
    (options.personal
      ? asView('settings', 'personal', options.personal)
      : null);
  let tableDefault: TableView | null =
    stored?.tableDefault ??
    (options.tableDefault
      ? asView('default', 'default', options.tableDefault)
      : null);
  const persist = () => {
    if (options.persistKey)
      localStorage.setItem(
        options.persistKey,
        JSON.stringify({ personal, tableDefault }),
      );
  };
  const calls: {
    readonly method: string;
    readonly path: string;
    readonly key?: string;
    readonly config?: TableViewConfig;
  }[] = [];
  // Operation receipts: a write sent again with the same key answers its first result without writing again.
  const receipts = new Map<string, TableView | null>();
  let loseResponses = 0;
  let refuseWrites = false;
  const receipt = async <T extends TableView | null>(
    method: string,
    path: string,
    key: string,
    execute: () => T,
    config?: TableViewConfig,
  ): Promise<T> => {
    calls.push({ method, path, key, ...(config ? { config } : {}) });
    if (receipts.has(key)) return receipts.get(key) as T;
    if (refuseWrites) throw new HttpError(403, 'TABLE_VIEW_CUSTOMIZE_DENIED');
    const result = execute();
    receipts.set(key, result);
    if (loseResponses > 0) {
      loseResponses -= 1;
      throw new Error('The connection closed before the answer arrived.');
    }
    return result;
  };
  const check = (config: TableViewConfig) => {
    if (checkViewQuery(deviceSource, config))
      throw new HttpError(400, 'TABLE_VIEW_FIELD_NOT_ALLOWED');
  };

  const store: TableViewStore = {
    settings: async (): Promise<TableViewSettings> => {
      calls.push({ method: 'GET', path: 'tableViewSettings' });
      return {
        personal: canCustomize ? personal : null,
        tableDefault,
        canCustomize,
        canPublish,
      };
    },
    saveSettings: (_table, config, op) =>
      receipt(
        'PUT',
        'tableViewSettings',
        op.key,
        () => {
          if (!canCustomize)
            throw new HttpError(403, 'TABLE_VIEW_CUSTOMIZE_DENIED');
          check(config);
          personal = { ...asView('settings', 'personal', config) };
          persist();
          return personal;
        },
        config,
      ),
    resetSettings: (_table, op) =>
      receipt('DELETE', 'tableViewSettings', op.key, () => {
        const was = personal;
        personal = null;
        persist();
        return was;
      }),
    saveDefault: (_table, config, op) =>
      receipt(
        'PUT',
        'tableViewDefaults',
        op.key,
        () => {
          if (!canPublish)
            throw new HttpError(403, 'TABLE_VIEW_PUBLISH_DENIED');
          check(config);
          tableDefault = asView('default', 'default', config);
          persist();
          return tableDefault;
        },
        config,
      ),
    resetDefault: (_table, op) =>
      receipt('DELETE', 'tableViewDefaults', op.key, () => {
        if (!canPublish) throw new HttpError(403, 'TABLE_VIEW_PUBLISH_DENIED');
        const was = tableDefault;
        tableDefault = null;
        persist();
        return was;
      }),
    page: async (_path, request) => devicePage(request, options.maxPageSize),
  };

  return {
    store,
    calls,
    personal: () => personal,
    tableDefault: () => tableDefault,
    /** The next `count` writes commit but their answers are lost, as after a dropped connection. */
    loseNextResponses: (count = 1) => {
      loseResponses = count;
    },
    /** Refuse every following write, as after the person's permission was withdrawn. */
    refuseWrites: () => {
      refuseWrites = true;
    },
  };
}

/** One page of devices, filtered and sorted the way the server's view query does. */
export function devicePage(
  request: TableViewRequest,
  maxPageSize?: number,
): TableViewPage & {
  readonly data: readonly Device[];
  readonly meta: { readonly total: number; readonly pageSize?: number };
} {
  const pageSize =
    maxPageSize === undefined
      ? request.pageSize
      : Math.min(request.pageSize, maxPageSize);
  const filters = request.filter
    ? (JSON.parse(request.filter) as TableViewFilter[])
    : [];
  const sort = parseOrderBy(request.orderBy ?? '') ?? [];
  const problem = checkViewQuery(deviceSource, { filters, sort });
  if (problem) throw new HttpError(400, 'TABLE_VIEW_FIELD_NOT_ALLOWED');
  const search = request.search?.toLowerCase();
  const rows = devices
    .filter((row) => filters.every((filter) => matches(row, filter)))
    .filter(
      (row) =>
        !search ||
        [row.code, row.name].some((text) =>
          text.toLowerCase().includes(search),
        ),
    )
    .sort((a, b) => {
      for (const { id, desc } of sort) {
        const left = a[id as keyof Device];
        const right = b[id as keyof Device];
        if (left === right) continue;
        return (left < right ? -1 : 1) * (desc ? -1 : 1);
      }
      return a.id.localeCompare(b.id);
    });
  const start = (request.page - 1) * pageSize;
  return {
    data: rows.slice(start, start + pageSize),
    meta: {
      total: rows.length,
      ...(pageSize === request.pageSize ? {} : { pageSize }),
    },
  };
}
