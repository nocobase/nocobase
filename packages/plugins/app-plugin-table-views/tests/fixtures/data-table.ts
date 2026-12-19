// The other side of the contract: the DataTable an application gets from the default template, which the UI Library
// keeps identical to its registry source, with the template's own translations. The plugin never imports it at run
// time; these tests spread `useTableViews`'s `tableProps` into it, so a change on either side that breaks the
// documented `views`, `conditions` and `searchBox` props fails here.
export {
  DataTable,
  DataTableColumnHeader,
} from '../../../../templates/app-template-default/client/components/data-table/index.js';
export { default as enUS } from '../../../../templates/app-template-default/client/locales/en-US.js';
export { default as zhCN } from '../../../../templates/app-template-default/client/locales/zh-CN.js';
