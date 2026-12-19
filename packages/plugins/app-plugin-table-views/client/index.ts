// The plugin's public client surface. The default export is the registration factory an application lists in its
// client/plugins.ts; it loads this plugin's translations. A table turns table settings on with `useTableViews` and
// spreads its `tableProps` into a data table that accepts the `views`, `conditions` and `searchBox` props.
export { default } from './plugin.js';
export {
  listQuery,
  reconcileConfig,
  useApiTableViewStore,
  useTableViews,
  useTableViewsWith,
  type TableSettingsSaveState,
  type TableSettingsTab,
  type TableViewColumnSpec,
  type TableViewConditions,
  type TableViewPage,
  type TableViewRequest,
  type TableViewStore,
  type TableViewsController,
  type TableViewWrite,
  type TemporaryCondition,
  type UseTableViewsOptions,
  type UseTableViewsResult,
} from './components/table-views/table-views.js';
export { TableSettingsToolbar } from './components/table-views/toolbar.js';
export { TableViewSettings } from './components/table-views/view-settings.js';
export { TABLE_VIEWS_NS } from './locales/namespace.js';
