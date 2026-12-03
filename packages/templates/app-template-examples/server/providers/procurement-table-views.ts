import type { Application } from '@nocobase/app-server/application';
import { authorizationToken } from '@nocobase/app-plugin-authorization/server';
import {
  operationTableViewAccess,
  registerTableViewPermissions,
  tableViewSourcesToken,
} from '@nocobase/app-plugin-table-views/server';
import { ServiceProvider } from '@nocobase/service-provider';
import { PROCUREMENT_ACCESS } from '../../shared/procurement.js';
import { procurementTableSource } from '../../shared/procurement-table.js';

/**
 * Table settings for the procurement list, once the application registers `@nocobase/app-plugin-table-views` with
 * `pnpm nocobase plugin register table-views`. Without that registration this provider does nothing: no permission
 * item, no table and no route appear.
 */
export default class ProcurementTableViewsProvider extends ServiceProvider<Application> {
  readonly name = 'examples/procurement-table-views';
  private release?: () => void;

  override boot(): Promise<void> {
    if (!this.app.container.has(tableViewSourcesToken))
      return Promise.resolve();
    const authz = this.app.container.resolve(authorizationToken);
    // "Use table settings" and "Set everyone's table default" join Roles and permissions under Business.
    registerTableViewPermissions(authz);
    // Opening the settings needs what opening the list needs: the request or the review capability.
    const access = operationTableViewAccess({
      read: { resource: PROCUREMENT_ACCESS, action: 'request' },
    });
    this.release = this.app.container
      .resolve(tableViewSourcesToken)
      .register(procurementTableSource, {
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
    return Promise.resolve();
  }

  override shutdown(): Promise<void> {
    this.release?.();
    this.release = undefined;
    return Promise.resolve();
  }
}
