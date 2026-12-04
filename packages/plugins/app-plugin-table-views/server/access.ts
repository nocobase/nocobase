import type { AppAuthorization } from '@nocobase/app-plugin-authorization/server';
import {
  ResourceItems,
  type AuthorizationCheckRequest,
} from '@nocobase/authorization/core';

import type { TableViewAccess } from './providers/table-views.js';

/** One permission check, as `AuthorizationContext.can` takes it. */
export type TableViewOperation = AuthorizationCheckRequest;

/** This plugin's translation namespace, which the permission titles use. */
const NS = '@nocobase/app-plugin-table-views';

/** The resource the two table settings operations belong to, for an application without operations of its own. */
export const TABLE_VIEWS_RESOURCE: {
  readonly type: string;
  readonly id: string;
} = { type: 'tableViews', id: 'tableViews' };

/** "Use table settings" and "Set everyone's table default", as `registerTableViewPermissions` registers them. */
export const tableViewOperations: {
  readonly customize: TableViewOperation;
  readonly publish: TableViewOperation;
} = {
  customize: { resource: TABLE_VIEWS_RESOURCE, action: 'customize' },
  publish: { resource: TABLE_VIEWS_RESOURCE, action: 'publish' },
};

/** The permission workspace subsection, under Business, that lists table settings unless the application names one. */
export const TABLE_VIEWS_SECTION: string = 'tableViews';

/**
 * Lists "Use table settings" and "Set everyone's table default" in the application's permission workspace ("Roles and
 * permissions"), as the `tableViews` resource type with one item, so an administrator can grant them to roles. Call it
 * once from a provider's `boot()` in an application that turns table settings on without operations of its own; a
 * portal application that grants table settings through its own operations does not. Registration grants nothing.
 */
export function registerTableViewPermissions(
  authz: AppAuthorization,
  options: { readonly section?: string } = {},
): void {
  const section = options.section ?? TABLE_VIEWS_SECTION;
  if (options.section === undefined)
    authz.ui.sections.add({
      name: TABLE_VIEWS_SECTION,
      title: { key: 'tableViews.permissions.section', ns: NS },
      parent: 'business',
    });
  const items = new ResourceItems();
  items.add({
    id: TABLE_VIEWS_RESOURCE.id,
    title: { key: 'tableViews.permissions.title', ns: NS },
    description: { key: 'tableViews.permissions.description', ns: NS },
    actions: [
      {
        name: 'customize',
        title: { key: 'tableViews.permissions.customize', ns: NS },
      },
      {
        name: 'publish',
        title: { key: 'tableViews.permissions.publish', ns: NS },
      },
    ],
  });
  authz.resourceTypes.add({ type: TABLE_VIEWS_RESOURCE.type, items });
  authz.ui.place(TABLE_VIEWS_RESOURCE, { section });
}

/**
 * A table's access from permission checks: `read` is the check the table's own list makes (opening the table), and
 * `customize` and `publish` default to the operations `registerTableViewPermissions` registers. Reading is refused
 * with the authorization plugin's own 403.
 */
export function operationTableViewAccess(operations: {
  readonly read: TableViewOperation;
  readonly customize?: TableViewOperation;
  readonly publish?: TableViewOperation;
}): TableViewAccess {
  const customize = operations.customize ?? tableViewOperations.customize;
  const publish = operations.publish ?? tableViewOperations.publish;
  return {
    async canRead({ authz }) {
      // `can` accepts a check that limits records, as a list's read does; `require` reports the refusal.
      if (!(await authz.can(operations.read)))
        await authz.require(operations.read);
    },
    canCustomize: ({ authz }) => authz.can(customize),
    canPublish: ({ authz }) => authz.can(publish),
  };
}
