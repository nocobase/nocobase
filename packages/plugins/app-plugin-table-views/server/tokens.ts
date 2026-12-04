import {
  createServiceToken,
  type ServiceToken,
} from '@nocobase/service-provider';

import type { TableViewSourceRegistry } from './providers/table-views.js';

/**
 * The tables that support table settings. An application registers each of its tables in a ServiceProvider's `boot()`
 * and removes it in `shutdown()`; `/api/tableViewSettings` and `/api/tableViewDefaults` answer only for registered
 * tables.
 */
export const tableViewSourcesToken: ServiceToken<TableViewSourceRegistry> =
  createServiceToken<TableViewSourceRegistry>(
    '@nocobase/app-plugin-table-views/sources',
  );
