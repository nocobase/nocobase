import { definePermissionSet } from '@nocobase/authorization/permission-sets';
import {
  actionAccess,
  pageAccess,
  encodeAuthorizationTitle,
  type PermissionGrant,
  type DataScopeValue,
} from '@nocobase/authorization/core';
import {
  projectReference,
  quoteReference,
  orderReference,
} from '../../server/sales-resources.js';
import { label } from '../../catalog.js';
import { timestamps, type SalesSeedContext } from './context.js';

const projects = projectReference.id;
const quotes = quoteReference.id;
const orders = orderReference.id;

// Submission applies separate selections to the quote and its parent project.
export function submitGrant(
  scopes: Record<string, DataScopeValue>,
): PermissionGrant {
  return {
    resource: quoteReference,
    actions: [{ action: 'submit', policy: { type: 'composite', scopes } }],
  };
}

export const permissionSets = [
  definePermissionSet('example-sales-assistant')
    .title(label('roles.assistant'))
    .grant(pageAccess(projects))
    .grant(pageAccess(quotes))
    .grant(pageAccess(orders))
    .grant(actionAccess(projects, 'view'))
    .grant(actionAccess(quotes, 'view'))
    .grant(actionAccess(orders, 'view'))
    .build(),
  definePermissionSet('example-sales-engineer')
    .title(label('roles.engineer'))
    .grant(pageAccess(projects))
    .grant(pageAccess(quotes))
    .grant(pageAccess(orders))
    .grant(actionAccess(projects, 'view'), { scope: 'example.sales.region' })
    .grant(actionAccess(projects, 'edit'), { scope: 'example.sales.region' })
    .grant(actionAccess(quotes, 'view'), { scope: 'allRecords' })
    .grant(actionAccess(quotes, 'edit'), { scope: 'example.sales.prepared' })
    .grant(
      submitGrant({
        quotes: 'example.sales.prepared',
        projects: 'example.sales.region',
      }),
    )
    .grant(actionAccess(orders, 'view'))
    .build(),
  definePermissionSet('example-sales-manager')
    .title(label('roles.manager'))
    .grant(pageAccess(projects))
    .grant(pageAccess(quotes))
    .grant(pageAccess(orders))
    .grant(actionAccess(projects, 'view'), { scope: 'recordsIOwn' })
    .grant(actionAccess(projects, 'edit'), { scope: 'recordsIOwn' })
    .grant(actionAccess(quotes, 'view'), { scope: 'example.sales.own' })
    .grant(actionAccess(orders, 'view'))
    .build(),
  definePermissionSet('example-sales-delivery')
    .title(label('roles.delivery'))
    .grant(pageAccess(orders))
    .grant(actionAccess(orders, 'view'))
    .grant(actionAccess(orders, 'deliver'))
    .grant(actionAccess(orders, 'manageRelations'))
    .build(),
];
export function permissionSetRows(context: SalesSeedContext) {
  return permissionSets.map((set) => ({
    id: set.key,
    key: set.key,
    title: encodeAuthorizationTitle(set.title),
    grants: JSON.stringify(set.grants),
    ...timestamps(context),
  }));
}
