import type { Application } from '@nocobase/app-server/application';
import { authorizationToken } from '@nocobase/app-plugin-authorization/server';
import { ServiceProvider } from '@nocobase/service-provider';
import { PROCUREMENT_ACCESS } from '../../shared/procurement.js';
import {
  procurementTableSource,
  tableViewsRegistered,
} from '../../shared/procurement-table.js';
import { loadTableViews } from './table-views-loader.js';

/**
 * Table settings for the procurement list, once the application registers `@nocobase/app-plugin-table-views` with
 * `pnpm nocobase plugin register table-views`, which also moves the package to `dependencies`. Until then this provider
 * neither loads the plugin nor registers anything: no permission item, no table and no route appear, and a deployment
 * without the package starts as before.
 */
export default class ProcurementTableViewsProvider extends ServiceProvider<Application> {
  readonly name = 'examples/procurement-table-views';
  private release?: () => void;

  override async boot(): Promise<void> {
    if (!tableViewsRegistered(this.app)) return;
    const {
      defineTableSource,
      operationTableViewAccess,
      registerTableViewPermissions,
      tableViewSourcesToken,
    } = await loadTableViews();
    const authz = this.app.container.resolve(authorizationToken);
    // "Use table settings" and "Set everyone's table default" join Roles and permissions under Business.
    registerTableViewPermissions(authz);
    // Opening the settings needs what opening the list needs: the request or the review capability.
    const access = operationTableViewAccess({
      read: { resource: PROCUREMENT_ACCESS, action: 'request' },
    });
    this.release = this.app.container
      .resolve(tableViewSourcesToken)
      .register(defineTableSource(procurementTableSource), {
        ...access,
        canRead: async (reader) => {
          if (
            await reader.authz.can({
              resource: PROCUREMENT_ACCESS,
              action: 'review',
            })
          )
            return;
          await access.canRead(reader);
        },
      });
  }

  override shutdown(): Promise<void> {
    this.release?.();
    this.release = undefined;
    return Promise.resolve();
  }
}
