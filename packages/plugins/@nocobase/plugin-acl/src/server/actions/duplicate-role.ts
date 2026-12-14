/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import type { Context, Next } from '@nocobase/actions';
import type { Database, Model, Transaction } from '@nocobase/database';

// Copy only permission links. Users and departments belong to the original role.
const permissionLinks = {
  rolesUischemas: 'uiSchemaXUid',
  rolesDesktopRoutes: 'desktopRouteId',
  rolesMobileRoutes: 'mobileRouteId',
  uiButtonSchemasRoles: 'uid',
  customRequestsRoles: 'customRequestKey',
  rolesAiEmployees: 'aiEmployee',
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
        hooks: false,
      },
    );
  }
}

async function copyResources(db: Database, source: string, target: string, transaction: Transaction) {
  const resources = await db.getRepository('dataSourcesRolesResources').find({
    filter: { roleName: source },
    appends: ['actions'],
    transaction,
  });
  const copies = await db.getModel('dataSourcesRolesResources').bulkCreate(
    resources.map((resource) => ({
      roleName: target,
      dataSourceKey: resource.get('dataSourceKey'),
      name: resource.get('name'),
      usingActionsConfig: resource.get('usingActionsConfig'),
    })),
    { transaction },
  );
  const actions = resources.flatMap((resource, index) =>
    (resource.get('actions') as Model[]).map((action) => ({
      rolesResourceId: copies[index].get('id'),
      name: action.get('name'),
      fields: action.get('fields'),
      scopeId: action.get('scopeId'),
    })),
  );
  await db.getModel('dataSourcesRolesResourcesActions').bulkCreate(actions, { transaction });
}

export async function duplicateRole(ctx: Context, next: Next) {
  const { filterByTk, values } = ctx.action.params;
  const name = typeof values?.name === 'string' ? values.name.trim() : '';
  const title = typeof values?.title === 'string' ? values.title.trim() : '';
  if (!title || !/^[a-zA-Z][a-zA-Z0-9_]*$/.test(name)) {
    ctx.throw(400, ctx.t('Invalid role name or UID', { ns: 'acl' }));
  }
  if (typeof filterByTk !== 'string' || !filterByTk) {
    ctx.throw(404, ctx.t('Role not found', { ns: 'acl' }));
  }

  const { db } = ctx;
  ctx.body = await db.sequelize.transaction(async (transaction) => {
    const roles = db.getRepository('roles');
    const source = await roles.findOne({ filterByTk, transaction });
    if (!source || source.get('name') === 'root') {
      ctx.throw(404, ctx.t('Role not found', { ns: 'acl' }));
    }

    // Defer the role repository's ACL refresh until all permission rows are in place.
    await roles.model.create({ name, title }, { transaction });
    const sourceName = source.get('name') as string;
    await copyPermissionLinks(db, sourceName, name, transaction);
    await copyResources(db, sourceName, name, transaction);

    const strategies = db.getRepository('dataSourcesRoles');
    const sources = await strategies.find({ filter: { roleName: sourceName }, transaction });
    const main = sources.find((row) => row.get('dataSourceKey') === 'main');
    for (const row of sources) {
      const dataSourceKey = row.get('dataSourceKey');
      if (dataSourceKey === 'main') {
        continue;
      }
      const values = { roleName: name, dataSourceKey, strategy: row.get('strategy') };
      if (ctx.app.dataSourceManager.dataSources.has(dataSourceKey)) {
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
      },
      transaction,
      context: ctx,
    });
    return role;
  });
  await next();
}
