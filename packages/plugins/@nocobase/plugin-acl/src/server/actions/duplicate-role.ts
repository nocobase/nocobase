/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import type { ACL } from '@nocobase/acl';
import type { Context, Next } from '@nocobase/actions';
import type { Database, Transaction } from '@nocobase/database';
import type { RoleResourceModel } from '../model/RoleResourceModel';
import type { RoleResourceActionModel } from '../model/RoleResourceActionModel';

// Copy only permission links. Users and departments belong to the original role.
const permissionLinks = {
  rolesUischemas: 'uiSchemaXUid',
  rolesDesktopRoutes: 'desktopRouteId',
  rolesMobileRoutes: 'mobileRouteId',
  uiButtonSchemasRoles: 'uid',
  customRequestsRoles: 'customRequestKey',
  rolesAiEmployees: 'aiEmployee',
  rolesAiKnowledgeBases: 'knowledgeBaseKey',
};

async function copyPermissionLinks(db: Database, source: string, target: string, transaction: Transaction) {
  for (const [collection, key] of Object.entries(permissionLinks)) {
    if (!db.hasCollection(collection)) {
      continue;
    }
    const links = db.getModel(collection);
    const rows = await links.findAll({ attributes: [key], where: { roleName: source }, transaction });
    // New roles may already have AI employees assigned by the plugin.
    if (collection === 'rolesAiEmployees') {
      await links.destroy({ where: { roleName: target }, transaction });
    }
    // Preserve the exact tab selection without applying new-route defaults.
    await links.bulkCreate(
      rows.map((row) => ({ roleName: target, [key]: row.get(key) })),
      {
        transaction,
        hooks: collection !== 'rolesDesktopRoutes' && collection !== 'rolesMobileRoutes',
      },
    );
  }
}

async function copyResources(
  db: Database,
  source: string,
  target: string,
  transaction: Transaction,
  acls: Map<string, ACL>,
) {
  const resources = await db.getRepository('dataSourcesRolesResources').find({
    filter: { roleName: source },
    appends: ['actions', 'actions.scope'],
    transaction,
  });
  const copies = await db.getModel<RoleResourceModel>('dataSourcesRolesResources').bulkCreate(
    resources.map((resource) => ({
      roleName: target,
      dataSourceKey: resource.get('dataSourceKey'),
      name: resource.get('name'),
      usingActionsConfig: resource.get('usingActionsConfig'),
    })),
    { transaction },
  );
  const grants = resources.map((resource) => resource.get('actions') as RoleResourceActionModel[]);
  const actions = grants.flatMap((items, index) =>
    items.map((action) => ({
      rolesResourceId: copies[index].get('id'),
      name: action.get('name'),
      fields: action.get('fields'),
      scopeId: action.get('scopeId'),
    })),
  );
  await db.getModel('dataSourcesRolesResourcesActions').bulkCreate(actions, { transaction });

  for (const [index, resource] of copies.entries()) {
    const acl = acls.get(resource.get('dataSourceKey'));
    if (acl) {
      await resource.writeToACL({ acl, transaction, actionsWithScopes: grants[index] });
    }
  }
}

export async function duplicateRole(ctx: Context, next: Next) {
  const { filterByTk, values } = ctx.action.params;
  const name = typeof values?.name === 'string' ? values.name.trim() : '';
  const title = typeof values?.title === 'string' ? values.title.trim() : '';
  if (!title || !/^[A-Za-z0-9_][A-Za-z0-9_-]*$/.test(name)) {
    ctx.throw(400, ctx.t('Invalid role name or UID', { ns: 'acl' }));
  }
  if (typeof filterByTk !== 'string' || !filterByTk) {
    ctx.throw(404, ctx.t('Role not found', { ns: 'acl' }));
  }

  const { db } = ctx;
  const acls = new Map<string, ACL>();
  try {
    ctx.body = await db.sequelize.transaction(async (transaction) => {
      const roles = db.getRepository('roles');
      const source = await roles.findOne({ filterByTk, transaction });
      if (!source || source.get('name') === 'root') {
        ctx.throw(404, ctx.t('Role not found', { ns: 'acl' }));
      }

      await roles.model.create({ name, title }, { transaction });
      const sourceName = source.get('name') as string;
      await copyPermissionLinks(db, sourceName, name, transaction);

      // Save strategies before inserting resources so the normal save hooks don't reload each action and scope.
      acls.set('main', ctx.app.acl);
      const strategies = db.getRepository('dataSourcesRoles');
      const sources = await strategies.find({ filter: { roleName: sourceName }, transaction });
      const main = sources.find((row) => row.get('dataSourceKey') === 'main');
      for (const row of sources) {
        const dataSourceKey = row.get('dataSourceKey');
        if (dataSourceKey === 'main') {
          continue;
        }
        const values = { roleName: name, dataSourceKey, strategy: row.get('strategy') };
        const dataSource = ctx.app.dataSourceManager.dataSources.get(dataSourceKey);
        if (dataSource) {
          acls.set(dataSourceKey, dataSource.acl);
          await strategies.create({ values, transaction });
        } else {
          // A disabled data source loads its stored permissions when enabled.
          await strategies.model.bulkCreate([values], { transaction });
        }
      }

      // Save the main strategy last. Data source hooks also write to roles.strategy.
      const [role] = await roles.update({
        filterByTk: name,
        values: {
          strategy: main ? main.get('strategy') : source.get('strategy'),
          snippets: source.get('snippets'),
          allowConfigure: source.get('allowConfigure'),
          allowNewMenu: source.get('allowNewMenu'),
          allowNewMobileMenu: source.get('allowNewMobileMenu'),
          allowNewAiEmployee: source.get('allowNewAiEmployee'),
          allowNewKnowledgeBase: source.get('allowNewKnowledgeBase'),
        },
        transaction,
        context: ctx,
      });
      await copyResources(db, sourceName, name, transaction, acls);
      return role;
    });
  } catch (error) {
    // Save hooks populate in-memory ACLs before commit. The map stays empty on a UID conflict.
    for (const acl of acls.values()) {
      acl.removeRole(name);
    }
    throw error;
  }
  await next();
}
