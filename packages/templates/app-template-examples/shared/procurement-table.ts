import { defineTableSource } from '@nocobase/app-plugin-table-views/shared';
import { ProcurementState } from './procurement.js';

/**
 * The procurement list's table settings, used only when the application registers `@nocobase/app-plugin-table-views`.
 * The allow list is what the list already filtered and sorted by: the title search, one state and the creation time.
 */
export const procurementTableSource = defineTableSource({
  key: 'procurement.requests',
  fields: {
    title: { type: 'string', filter: ['contains'] },
    status: { type: 'enum', values: ProcurementState.options, filter: ['eq'] },
    createdAt: { type: 'datetime', sort: true },
  },
});

/** The list endpoint the table reads and exports through. */
export const PROCUREMENT_TABLE_PATH = 'procurementTable';
