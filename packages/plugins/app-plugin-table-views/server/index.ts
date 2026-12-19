// The plugin's public server surface. The default export is the registration an application lists in its
// server/plugins.ts; the rest is what an application needs to register a table and run its list with the settings.
export { default } from './plugin.js';
export { tableViewSourcesToken } from './tokens.js';
export {
  TableViewsService,
  TableViewSourceRegistry,
  type RegisteredTableSource,
  type TableViewAccess,
  type TableViewReader,
} from './providers/table-views.js';
export {
  TABLE_VIEWS_RESOURCE,
  TABLE_VIEWS_SECTION,
  operationTableViewAccess,
  registerTableViewPermissions,
  tableViewOperations,
  type TableViewOperation,
} from './access.js';
export {
  parseViewQuery,
  viewFilter,
  viewQueryError,
  viewSort,
  type ViewQuery,
} from './query.js';
export {
  defineTableSource,
  type TableSource,
  type TableSourceField,
} from '../shared/table-views.js';
