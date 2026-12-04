import type { TableSource } from '@nocobase/app-plugin-table-views/shared';
import { ProcurementState } from './procurement.js';

/** The package `pnpm nocobase plugin register table-views` registers; nothing here loads it before that. */
export const TABLE_VIEWS_PLUGIN = '@nocobase/app-plugin-table-views';

/**
 * The procurement list's table settings, used only when the application registers `@nocobase/app-plugin-table-views`.
 * The allow list is what the list already filtered and sorted by: the title search, one state and the creation time.
 * The server checks it with `defineTableSource` when it registers the table.
 */
export const procurementTableSource = {
  key: 'procurement.requests',
  fields: {
    title: { type: 'string', filter: ['contains'] },
    status: { type: 'enum', values: ProcurementState.options, filter: ['eq'] },
    createdAt: { type: 'datetime', sort: true },
  },
} as const satisfies TableSource;

/** The list endpoint the table reads and exports through. */
export const PROCUREMENT_TABLE_PATH = 'procurementTable';

/** Whether the application registered the table settings server plugin, read without loading the plugin. */
export function tableViewsRegistered(app: {
  readonly registeredServerPlugins: readonly { readonly packageName: string }[];
}): boolean {
  return app.registeredServerPlugins.some(
    (plugin) => plugin.packageName === TABLE_VIEWS_PLUGIN,
  );
}
