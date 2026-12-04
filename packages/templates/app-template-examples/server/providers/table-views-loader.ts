import type * as TableViews from '@nocobase/app-plugin-table-views/server';
import { TABLE_VIEWS_PLUGIN } from '../../shared/procurement-table.js';

/**
 * Loads the table settings server plugin, for code that runs only once the application registered it.
 *
 * The package stays a devDependency, as in Default, until `pnpm nocobase plugin register table-views` registers it and
 * moves it to `dependencies`, which is what a deployment installs. Callers check `tableViewsRegistered(app)` first, so
 * an unregistered build and deployment never reach this import. The specifier is assembled at run time so that the
 * build's server dependency check, which reads literal imports, does not demand the package of an application that
 * has not turned table settings on.
 */
export function loadTableViews(): Promise<typeof TableViews> {
  const specifier = `${TABLE_VIEWS_PLUGIN}/server`;
  return import(specifier) as Promise<typeof TableViews>;
}
