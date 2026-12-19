import { randomUUID } from 'node:crypto';

import type { AuthorizationContext } from '@nocobase/app-plugin-authorization/server';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { ApiError } from '@nocobase/app-server/router';
import type { DatabaseConnection } from '@nocobase/db';
import { ServiceProvider } from '@nocobase/service-provider';

import {
  EVERYONE,
  allowedViewConfig,
  type TableSource,
  type TableView,
  type TableViewConfig,
  type TableViewScope,
  type TableViewSettings,
} from '../../shared/table-views.js';
import { tableViewSourcesToken } from '../tokens.js';

/** Who is asking about a table's settings. */
export interface TableViewReader {
  readonly app: AppPluginApplication;
  readonly userId: string;
  /** The request's authorization, for a table to check the reader's own grants. */
  readonly authz: AuthorizationContext;
}

/**
 * How a table guards its settings. `canRead` throws (403) unless the reader may open the table at all, with the same
 * check as the table's own list. A person's own settings and the everyone default use separate grants.
 */
export interface TableViewAccess {
  readonly canRead: (reader: TableViewReader) => Promise<void>;
  readonly canCustomize: (reader: TableViewReader) => Promise<boolean>;
  readonly canPublish: (reader: TableViewReader) => Promise<boolean>;
}

export interface RegisteredTableSource {
  readonly source: TableSource;
  readonly access: TableViewAccess;
}

/**
 * The tables that support table settings. An application registers each of its tables in a ServiceProvider's `boot()`;
 * `register` returns what removes it, for `shutdown()`.
 */
export class TableViewSourceRegistry {
  private readonly sources = new Map<string, RegisteredTableSource>();

  register(source: TableSource, access: TableViewAccess): () => void {
    if (this.sources.has(source.key))
      throw new Error(`Table "${source.key}" is already registered.`);
    const entry = { source, access };
    this.sources.set(source.key, entry);
    return () => {
      if (this.sources.get(source.key) === entry)
        this.sources.delete(source.key);
    };
  }

  get(key: string): RegisteredTableSource | undefined {
    return this.sources.get(key);
  }
}

export class TableViewsProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name: string = '@nocobase/app-plugin-table-views';

  public override register(): void {
    this.app.container.singleton(
      tableViewSourcesToken,
      () => new TableViewSourceRegistry(),
    );
  }
}

export function tableViewError(
  reason:
    | 'TABLE_NOT_FOUND'
    | 'TABLE_VIEW_CUSTOMIZE_DENIED'
    | 'TABLE_VIEW_PUBLISH_DENIED',
): ApiError {
  const map = {
    TABLE_NOT_FOUND: ['NOT_FOUND', 'This table has no table settings.'],
    TABLE_VIEW_CUSTOMIZE_DENIED: [
      'PERMISSION_DENIED',
      'Changing your own settings of this table requires the customize permission.',
    ],
    TABLE_VIEW_PUBLISH_DENIED: [
      'PERMISSION_DENIED',
      "Changing everyone's default of this table requires the publish permission.",
    ],
  } as const;
  const [status, message] = map[reason];
  return new ApiError({ domain: 'tableViews', status, reason, message });
}

interface TableViewRow {
  id: string;
  tableKey: string;
  scope: string;
  ownerId: string;
  config: unknown;
  updatedAt: Date | string;
}

const json = (value: unknown): unknown =>
  typeof value === 'string' ? JSON.parse(value) : value;

export function toTableView(row: TableViewRow): TableView {
  return {
    id: row.id,
    tableKey: row.tableKey,
    scope: row.scope as TableViewScope,
    ownerId: row.ownerId,
    config: json(row.config) as TableViewConfig,
    updatedAt: new Date(row.updatedAt).toISOString(),
  };
}

/** A detached JSON copy of a configuration, as the Repository stores it. */
const plain = (value: TableViewConfig): Record<string, unknown> =>
  JSON.parse(JSON.stringify(value)) as Record<string, unknown>;

/** The names the two kinds of row are stored with; the column predates table settings and nothing reads it. */
const STORED_NAMES: Readonly<Record<TableViewScope, string>> = {
  personal: 'Table settings',
  default: 'Default for everyone',
};

/**
 * Reads and writes the `tableViews` rows: at most one `personal` row per person and table and one `default` row per
 * table, which the unique index on `(tableKey, scope, ownerId)` holds. It checks no permission: the route decides who
 * may see and change what before calling it.
 */
export class TableViewsService {
  constructor(private readonly connection: DatabaseConnection) {}

  private get repository() {
    return this.connection.repository('tableViews');
  }

  private async find(
    tableKey: string,
    scope: TableViewScope,
    ownerId: string,
  ): Promise<TableView | undefined> {
    const row = await this.repository.findOne({
      filter: { tableKey, scope, ownerId },
    });
    return row ? toTableView(row as unknown as TableViewRow) : undefined;
  }

  /**
   * Creates the row, or replaces its configuration. Two first saves at once both find no row; the second insert then
   * meets the unique index and the Repository updates the row the first one created.
   */
  private async save(
    tableKey: string,
    scope: TableViewScope,
    ownerId: string,
    config: TableViewConfig,
  ): Promise<TableView> {
    const now = new Date();
    const result = await this.repository.upsertOne({
      filter: { tableKey, scope, ownerId },
      create: {
        id: randomUUID(),
        tableKey,
        scope,
        ownerId,
        name: STORED_NAMES[scope],
        audience: null,
        config: plain(config),
        sort: 0,
        isDefault: true,
        createdAt: now,
        updatedAt: now,
      },
      update: { config: plain(config), updatedAt: now },
    });
    return toTableView(result.record as unknown as TableViewRow);
  }

  /** Deletes the row; answers it as it was, or null when there was none. */
  private async remove(
    tableKey: string,
    scope: TableViewScope,
    ownerId: string,
  ): Promise<TableView | null> {
    const existing = await this.find(tableKey, scope, ownerId);
    if (existing)
      await this.repository.deleteMany({
        filter: { tableKey, scope, ownerId },
      });
    return existing ?? null;
  }

  /** The person's table settings and the table's everyone default, as the table allows them now. Two indexed reads. */
  async settings(
    source: TableSource,
    userId: string,
    access: Pick<TableViewSettings, 'canCustomize' | 'canPublish'>,
  ): Promise<TableViewSettings> {
    const current = (view: TableView | undefined): TableView | null =>
      view ? { ...view, config: allowedViewConfig(source, view.config) } : null;
    const [personal, tableDefault] = await Promise.all([
      this.find(source.key, 'personal', userId),
      this.find(source.key, 'default', EVERYONE),
    ]);
    return {
      personal: current(personal),
      tableDefault: current(tableDefault),
      ...access,
    };
  }

  /** Saves the person's own settings of the table. */
  saveSettings(
    tableKey: string,
    userId: string,
    config: TableViewConfig,
  ): Promise<TableView> {
    return this.save(tableKey, 'personal', userId, config);
  }

  /** Deletes the person's own settings, so the table's default applies to them again. */
  resetSettings(tableKey: string, userId: string): Promise<TableView | null> {
    return this.remove(tableKey, 'personal', userId);
  }

  /** Makes a configuration everyone's default on the table, replacing an earlier one. */
  saveTableDefault(
    tableKey: string,
    config: TableViewConfig,
  ): Promise<TableView> {
    return this.save(tableKey, 'default', EVERYONE, config);
  }

  /** Deletes the table's everyone default, so the table's own default applies again. */
  resetTableDefault(tableKey: string): Promise<TableView | null> {
    return this.remove(tableKey, 'default', EVERYONE);
  }
}
