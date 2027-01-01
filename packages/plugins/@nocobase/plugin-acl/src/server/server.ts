/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { Context, utils as actionUtils } from '@nocobase/actions';
import { Cache } from '@nocobase/cache';
import { Collection, Model, RelationField, Transaction } from '@nocobase/database';
import { Plugin } from '@nocobase/server';
import lodash from 'lodash';
import { resolve } from 'path';
import { availableActionResource } from './actions/available-actions';
import { applyDataPermissions } from './actions/apply-data-permissions';
import {
  guardRolesDataSourceResourcesCreate,
  guardRolesDataSourceResourcesGet,
  guardRolesDataSourceResourcesUpdate,
  guardRolesDataSourcesCollectionsList,
} from './actions/data-source-compat';
import { checkAction } from './actions/role-check';
import { roleCollectionsResource } from './actions/role-collections';
import { setDefaultRole } from './actions/user-setDefaultRole';
import { setCurrentRole } from './middlewares/setCurrentRole';
import { createWithACLMetaMiddleware } from './middlewares/with-acl-meta';
import { RoleModel } from './model/RoleModel';
import { RoleResourceActionModel } from './model/RoleResourceActionModel';
import { RoleResourceModel } from './model/RoleResourceModel';
import { setSystemRoleMode } from './actions/union-role';
import { setPluginPermissions, setSystemSnippet } from './actions/set-system-snippet';
import { checkAssociationOperate } from './middlewares/check-association-operate';
import {
  SanitizeAssociationValuesOptions,
  checkChangesWithAssociation,
  sanitizeAssociationValues,
} from './middlewares/check-change-with-association';
import type { ACL } from '@nocobase/acl';
import { checkQueryPermission } from './middlewares/check-query-permission';

export class PluginACLServer extends Plugin {
  get acl() {
    return this.app.acl;
  }

  async sanitizeAssociationValues(options: SanitizeAssociationValuesOptions & { acl?: ACL }) {
    return sanitizeAssociationValues({
      ...options,
      acl: options.acl ?? this.acl,
    });
  }

  async writeResourceToACL(resourceModel: RoleResourceModel, transaction: Transaction) {
    await resourceModel.writeToACL({
      acl: this.acl,
      transaction: transaction,
    });
  }

  async writeActionToACL(actionModel: RoleResourceActionModel, transaction: Transaction) {
    const resource = actionModel.get('resource') as RoleResourceModel;
    const role = this.acl.getRole(resource.get('roleName') as string);
    await actionModel.writeToACL({
      acl: this.acl,
      role,
      resourceName: resource.get('name') as string,
    });
  }

  private removeRoleFromACLs(roleName: string) {
    for (const source of this.app.dataSourceManager.dataSources.values()) {
      source.acl.removeRole(roleName);
    }
  }

  async handleSyncMessage(message) {
    const { type } = message;
    if (type === 'syncRole' || type === 'removeRole') {
      const { roleName } = message;
      if (type === 'removeRole') {
        this.removeRoleFromACLs(roleName);
      }
      const role = await this.app.db.getRepository('roles').findOne({
        filter: {
          name: roleName,
        },
      });

      if (!role) {
        return;
      }

      await this.writeRoleToACL(role, {
        withOutResources: true,
      });

      // The UID may have been reused in the same transaction or before another node received the deletion.
      if (type === 'removeRole') {
        const strategies = await this.db.getRepository('dataSourcesRoles').find({ filter: { roleName } });
        for (const strategy of strategies) {
          const source = this.app.dataSourceManager.get(strategy.get('dataSourceKey'));
          if (source) {
            await strategy.writeToAcl({ acl: source.acl });
          }
        }
        return;
      }

      await this.app.emitAsync('acl:writeResources', {
        roleName: role.get('name'),
      });
    }
  }

  async writeRolesToACL(options) {
    const roles = (await this.app.db.getRepository('roles').find({
      appends: ['resources', 'resources.actions'],
    })) as RoleModel[];

    for (const role of roles) {
      await this.writeRoleToACL(role, options);
    }
  }

  async writeRoleToACL(role: RoleModel, options: any = {}) {
    const transaction = options?.transaction;

    role.writeToAcl({ acl: this.acl, withOutStrategy: true });

    if (options.withOutResources) {
      return;
    }

    let resources = role.get('resources') as RoleResourceModel[];

    if (!resources) {
      resources = await role.getResources({ transaction });
    }

    for (const resource of resources as RoleResourceModel[]) {
      await this.writeResourceToACL(resource, transaction);
    }
  }

  async beforeLoad() {
    this.db.addMigrations({
      namespace: this.name,
      directory: resolve(__dirname, './migrations'),
      context: {
        plugin: this,
      },
    });

    this.app.db.registerModels({
      RoleResourceActionModel,
      RoleResourceModel,
      RoleModel,
    });

    this.app.acl.registerSnippet({
      name: `pm.${this.name}.roles`,
      actions: [
        'roles:*',
        'roles.snippets:*',
        'availableActions:list',
        'roles.collections:list',
        'roles.resources:*',
        'uiSchemas:getProperties',
        'roles.menuUiSchemas:*',
        'roles.users:*',
        'dataSources.roles:*',
        'dataSources:list',
        'dataSources.rolesResourcesScopes:*',
        'roles.dataSourcesCollections:*',
        'roles.dataSourceResources:*',
        'dataSourcesRolesResourcesScopes:*',
        'dataSourcesRolesResourcesActions:*',
        'rolesResourcesScopes:*',
      ],
    });

    // change resource fields to association fields
    this.app.acl.beforeGrantAction((ctx) => {
      const actionName = this.app.acl.resolveActionAlias(ctx.actionName);
      const collection = this.app.db.getCollection(ctx.resourceName);

      if (!collection) {
        return;
      }

      const fieldsParams = ctx.params.fields;

      if (!fieldsParams) {
        return;
      }

      if (actionName == 'view' || actionName == 'export') {
        const associationsFields = fieldsParams.filter((fieldName) => {
          const field = collection.getField(fieldName);
          return field instanceof RelationField;
        });

        ctx.params = {
          ...ctx.params,
          fields: lodash.difference(fieldsParams, associationsFields),
          appends: associationsFields,
        };
      }
    });

    this.app.resourcer.define(availableActionResource);
    this.app.resourcer.define(roleCollectionsResource);

    this.app.resourcer.registerActionHandler('roles:setSystemRoleMode', setSystemRoleMode);
    this.app.resourcer.registerActionHandler('roles:setSystemSnippet', setSystemSnippet);
    this.app.resourcer.registerActionHandler('roles:setPluginPermissions', setPluginPermissions);
    this.app.resourcer.registerActionHandler('roles:applyDataPermissions', applyDataPermissions);

    this.app.resourcer.registerActionHandler('roles:check', checkAction);
    this.app.resourcer.registerPreActionHandler(
      'roles.dataSourcesCollections:list',
      guardRolesDataSourcesCollectionsList,
    );
    this.app.resourcer.registerPreActionHandler(
      'roles.dataSourceResources:create',
      guardRolesDataSourceResourcesCreate,
    );
    this.app.resourcer.registerPreActionHandler('roles.dataSourceResources:get', guardRolesDataSourceResourcesGet);
    this.app.resourcer.registerPreActionHandler(
      'roles.dataSourceResources:update',
      guardRolesDataSourceResourcesUpdate,
    );
    this.app.resourcer.registerActionHandler(`users:setDefaultRole`, setDefaultRole);

    this.db.on('users.afterCreateWithAssociations', async (model, options) => {
      const { transaction } = options;
      const repository = this.app.db.getRepository('roles');
      const defaultRole = await repository.findOne({
        filter: {
          default: true,
        },
        transaction,
      });

      if (defaultRole && (await model.countRoles({ transaction })) == 0) {
        await model.addRoles(defaultRole, { transaction });
      }
    });

    this.app.on('acl:writeRoleToACL', async (roleModel: RoleModel) => {
      await this.writeRoleToACL(roleModel, {
        withOutResources: true,
      });

      await this.app.db.getRepository('dataSourcesRoles').updateOrCreate({
        values: {
          roleName: roleModel.get('name'),
          dataSourceKey: 'main',
          strategy: roleModel.get('strategy'),
        },
        filterKeys: ['roleName', 'dataSourceKey'],
      });
    });

    this.app.db.on('roles.afterSaveWithAssociations', async (model, options) => {
      const { transaction } = options;

      await this.writeRoleToACL(model, {
        withOutResources: true,
      });

      // this will update or create a record in dataSourcesRoles
      await this.app.db.getRepository('dataSourcesRoles').updateOrCreate({
        values: {
          roleName: model.get('name'),
          dataSourceKey: 'main',
          strategy: model.get('strategy'),
        },
        filterKeys: ['roleName', 'dataSourceKey'],
        transaction,
      });

      await this.app.emitAsync('acl:writeResources', {
        roleName: model.get('name'),
        transaction,
      });

      //  role is default
      if (model.get('default')) {
        await this.app.db.getRepository('roles').update({
          values: {
            default: false,
          },
          filter: {
            'name.$ne': model.get('name'),
          },
          hooks: false,
          transaction,
        });
      }

      this.sendSyncMessage(
        {
          type: 'syncRole',
          roleName: model.get('name'),
        },
        {
          transaction: options.transaction,
        },
      );
    });

    this.app.db.on('roles.beforeDestroy', async (model, { transaction }) => {
      // Delete grants in bulk, including those for data sources that are not loaded.
      const resources = this.db.getModel('dataSourcesRolesResources');
      const rows = await resources.findAll({ attributes: ['id'], where: { roleName: model.get('name') }, transaction });
      if (!rows.length) {
        return;
      }
      const ids = rows.map((row) => row.get('id'));
      await this.db
        .getModel('dataSourcesRolesResourcesActions')
        .destroy({ where: { rolesResourceId: ids }, transaction });
      await resources.destroy({ where: { id: ids }, transaction });
    });

    this.app.db.on('roles.afterDestroy', (model, { transaction }) => {
      const roleName = model.get('name');
      const invalidate = async () => {
        const message = { type: 'removeRole', roleName };
        await Promise.all([this.handleSyncMessage(message), this.sendSyncMessage(message)]);
      };
      if (transaction) {
        transaction.afterCommit(invalidate);
      } else {
        return invalidate();
      }
    });

    this.app.db.on('rolesResources.afterSaveWithAssociations', async (model: RoleResourceModel, options) => {
      await this.writeResourceToACL(model, options.transaction);
    });

    this.app.db.on('rolesResourcesActions.afterUpdateWithAssociations', async (model, options) => {
      const { transaction } = options;
      const resource = await model.getResource({
        transaction,
      });

      await this.writeResourceToACL(resource, transaction);
    });

    this.app.db.on('collections.afterDestroy', async (model, options) => {
      const { transaction } = options;
      await this.app.db.getRepository('dataSourcesRolesResources').destroy({
        filter: {
          name: model.get('name'),
          dataSourceKey: 'main',
        },
        transaction,
      });
    });

    this.app.db.on('fields.afterCreate', async (model, options) => {
      const { transaction } = options;

      const collectionName = model.get('collectionName');

      const fieldName = model.get('name');

      const resourceActions = await this.app.db.getRepository('dataSourcesRolesResourcesActions').find({
        filter: {
          'resource.name': collectionName,
          'resource.dataSourceKey': 'main',
        },
        transaction,
        appends: ['resource'],
      });

      for (const resourceAction of resourceActions) {
        const fields = resourceAction.get('fields') as string[];
        const newFields = [...fields, fieldName];

        await this.app.db.getRepository('dataSourcesRolesResourcesActions').update({
          filterByTk: resourceAction.get('id'),
          values: {
            fields: newFields,
          },
          transaction,
        });
      }
    });

    this.app.db.on('fields.afterDestroy', async (model, options) => {
      const lockKey = `${this.name}:fields.afterDestroy:${model.get('collectionName')}:${model.get('name')}`;
      await this.app.lockManager.runExclusive(lockKey, async () => {
        const collectionName = model.get('collectionName');
        const fieldName = model.get('name');

        const resourceActions = await this.app.db.getRepository('dataSourcesRolesResourcesActions').find({
          filter: {
            'resource.name': collectionName,
            'fields.$anyOf': [fieldName],
            'resource.dataSourceKey': 'main',
          },
          transaction: options.transaction,
        });

        for (const resourceAction of resourceActions) {
          const fields = resourceAction.get('fields') as string[];
          const newFields = fields.filter((field) => field != fieldName);

          await this.app.db.getRepository('dataSourcesRolesResourcesActions').update({
            filterByTk: resourceAction.get('id') as number,
            values: {
              fields: newFields,
            },
            transaction: options.transaction,
          });
        }
      });
    });

    // Delete cache when the roles of a user changed
    this.app.db.on('rolesUsers.afterSave', async (model) => {
      const cache = this.app.cache as Cache;
      await cache.del(`roles:${model.get('userId')}`);
      await cache.del(`roles:${model.get('userId')}:defaultRole`);
    });
    this.app.db.on('systemSettings.afterSave', async (model) => {
      const cache = this.app.cache as Cache;
      await cache.del(`app:systemSettings`);
    });
    this.app.db.on('rolesUsers.afterDestroy', async (model) => {
      const cache = this.app.cache as Cache;
      await cache.del(`roles:${model.get('userId')}`);
      await cache.del(`roles:${model.get('userId')}:defaultRole`);
    });

    const writeRolesToACL = async (app, options) => {
      const exists = await this.app.db.collectionExistsInDb('roles');
      if (exists) {
        this.log.info('write roles to ACL', { method: 'writeRolesToACL' });
        await this.writeRolesToACL(options);
      }
    };

    // sync database role data to acl
    this.app.on('afterStart', async () => {
      await writeRolesToACL(this.app, {
        withOutResources: true,
      });
    });

    // this.app.on('afterInstall', writeRolesToACL);

    this.app.on('afterInstallPlugin', async (plugin) => {
      if (plugin.getName() !== 'users') {
        return;
      }
      const User = this.db.getCollection('users');
      const user = await User.repository.findOne();
      await User.repository.update({
        values: {
          roles: ['root', 'admin', 'member'],
        },
        forceUpdate: true,
      });

      const RolesUsers = this.db.getCollection('rolesUsers');
      await RolesUsers.repository.update({
        filter: {
          userId: user.id,
          roleName: 'root',
        },
        values: {
          default: true,
        },
      });
    });

    this.app.on('beforeInstallPlugin', async (plugin) => {
      if (plugin.getName() !== 'users') {
        return;
      }
      const roles = this.app.db.getRepository('roles');
      await roles.createMany({
        records: [
          {
            name: 'root',
            title: '{{t("Root")}}',
            hidden: true,
            snippets: ['ui.*', 'pm', 'pm.*'],
          },
          {
            name: 'admin',
            title: '{{t("Admin")}}',
            allowConfigure: true,
            allowNewMenu: true,
            strategy: { actions: ['create', 'view', 'update', 'destroy'] },
            snippets: ['ui.*', 'pm', 'pm.*'],
          },
          {
            name: 'member',
            title: '{{t("Member")}}',
            allowNewMenu: true,
            strategy: { actions: ['view:own'] },
            default: true,
            snippets: ['!ui.*', '!pm', '!pm.*'],
          },
        ],
      });

      const rolesResourcesScopes = this.app.db.getRepository('dataSourcesRolesResourcesScopes');
      await rolesResourcesScopes.createMany({
        records: [
          {
            key: 'all',
            name: '{{t("All records")}}',
            scope: {},
          },
          {
            key: 'own',
            name: '{{t("Own records")}}',
            scope: {
              createdById: '{{ ctx.state.currentUser.id }}',
            },
          },
        ],
      });
    });

    this.app.on('afterStart', async (app) => {
      app.db.on('rolesUsers.beforeSave', async (model: Model) => {
        if (!model._changed.has('roleName')) {
          return;
        }
        if (model.roleName === 'root') {
          throw new Error('No permissions');
        }
      });
    });

    this.app.on('cache:del:roles', ({ userId, clearDefaultRole }) => {
      const clearRoles = this.app.cache.del(`roles:${userId}`);
      if (clearDefaultRole) {
        return Promise.all([clearRoles, this.app.cache.del(`roles:${userId}:defaultRole`)]);
      }
    });
    this.app.resourceManager.use(setCurrentRole, { tag: 'setCurrentRole', before: 'acl', after: 'auth' });

    this.app.acl.allow('users', 'setDefaultRole', 'loggedIn');
    this.app.acl.allow('roles', 'check', 'loggedIn');

    this.app.acl.allow('*', '*', (ctx) => {
      return ctx.state.currentRoles?.includes('root');
    });

    this.app.acl.addFixedParams('collections', 'destroy', () => {
      return {
        filter: {
          $and: [{ 'name.$ne': 'roles' }, { 'name.$ne': 'rolesUsers' }],
        },
      };
    });

    this.app.acl.addFixedParams('rolesResourcesScopes', 'destroy', () => {
      return {
        filter: {
          $and: [{ 'key.$ne': 'all' }, { 'key.$ne': 'own' }],
        },
      };
    });

    this.app.acl.addFixedParams('rolesResourcesScopes', 'update', () => {
      return {
        filter: {
          $and: [{ 'key.$ne': 'all' }, { 'key.$ne': 'own' }],
        },
      };
    });

    this.app.acl.addFixedParams('roles', 'destroy', () => {
      return {
        filter: {
          $and: [{ 'name.$ne': 'root' }, { 'name.$ne': 'admin' }, { 'name.$ne': 'member' }],
        },
      };
    });

    this.app.resourceManager.use(async function showAnonymous(ctx, next) {
      const { actionName, resourceName, params } = ctx.action;
      const { showAnonymous } = params || {};
      if (actionName === 'list' && resourceName === 'roles') {
        if (!showAnonymous) {
          ctx.action.mergeParams({
            filter: {
              'name.$ne': 'anonymous',
            },
          });
        }
      }

      if (actionName === 'update' && resourceName === 'roles.resources') {
        ctx.action.mergeParams({
          updateAssociationValues: ['actions'],
        });
      }

      await next();
    });

    this.app.acl.use(async (ctx: Context, next) => {
      const { actionName, resourceName } = ctx.action;
      if (actionName === 'get' || actionName === 'list') {
        if (!Array.isArray(ctx?.permission?.can?.params?.fields)) {
          return next();
        }
        let collection: Collection;
        if (resourceName.includes('.')) {
          const [collectionName, associationName] = resourceName.split('.');
          const field = ctx.db.getCollection(collectionName)?.getField?.(associationName);
          if (field.target) {
            collection = ctx.db.getCollection(field.target);
          }
        } else {
          collection = ctx.db.getCollection(resourceName);
        }

        const fields = ctx.permission.can.params.fields;
        if (collection && collection.hasField('createdById') && !fields.includes('createdById')) {
          fields.push('createdById');
        }
      }
      return next();
    });

    this.app.acl.beforeGrantAction(async (ctx) => {
      const actionName = this.app.acl.resolveActionAlias(ctx.actionName);

      if (lodash.isPlainObject(ctx.params)) {
        if (actionName === 'view' && ctx.params.fields) {
          const appendFields = [];

          const collection = this.app.db.getCollection(ctx.resourceName);

          if (!collection) {
            return;
          }

          if (collection.model.primaryKeyAttribute) {
            appendFields.push(collection.model.primaryKeyAttribute);
          }

          if (collection.model.rawAttributes['createdAt']) {
            appendFields.push('createdAt');
          }

          if (collection.model.rawAttributes['updatedAt']) {
            appendFields.push('updatedAt');
          }

          ctx.params = {
            ...lodash.omit(ctx.params, 'fields'),
            fields: [...ctx.params.fields, ...appendFields],
          };
        }
      }
    });

    this.app.acl.use(
      async (ctx: any, next) => {
        const action = ctx.permission?.can?.action;

        if (action == 'destroy' && !ctx.action.resourceName.includes('.')) {
          const repository = actionUtils.getRepositoryFromParams(ctx);

          if (!repository) {
            await next();
            return;
          }

          const hasFilterByTk = (params) => {
            return JSON.stringify(params).includes('filterByTk');
          };

          if (!hasFilterByTk(ctx.permission.mergedParams) || !hasFilterByTk(ctx.permission.rawParams)) {
            await next();
            return;
          }

          // params after merge with fixed params
          const filteredCount = await repository.count(ctx.permission.mergedParams);

          // params user requested
          const queryCount = await repository.count(ctx.permission.rawParams);

          if (queryCount > filteredCount) {
            ctx.throw(403, 'No permissions');
            return;
          }
        }

        await next();
      },
      {
        after: 'core',
        group: 'after',
      },
    );

    const withACLMeta = createWithACLMetaMiddleware();

    // append allowedActions to list & get response
    this.app.use(
      async function withACLMetaMiddleware(ctx, next) {
        try {
          await withACLMeta(ctx, next);
        } catch (error) {
          ctx.logger.error(error);
        }
      },
      { after: 'dataSource', group: 'with-acl-meta' },
    );

    this.app.dataSourceManager.afterAddDataSource((dataSource) => {
      dataSource.acl.use(checkAssociationOperate, {
        before: 'core',
      });
      if (dataSource.options.acl !== false && dataSource.options.useACL !== false) {
        dataSource.resourceManager.registerPreActionHandler('query', checkQueryPermission);
        dataSource.resourceManager.registerPreActionHandler('create', checkChangesWithAssociation);
        dataSource.resourceManager.registerPreActionHandler('firstOrCreate', checkChangesWithAssociation);
        dataSource.resourceManager.registerPreActionHandler('updateOrCreate', checkChangesWithAssociation);
        dataSource.resourceManager.registerPreActionHandler('update', checkChangesWithAssociation);
      }
    });

    this.db.on('afterUpdateCollection', async (collection) => {
      if (collection.options.loadedFromCollectionManager || collection.options.asStrategyResource) {
        this.app.acl.appendStrategyResource(collection.name);
      }
    });

    this.db.on('afterDefineCollection', async (collection) => {
      if (collection.options.loadedFromCollectionManager || collection.options.asStrategyResource) {
        this.app.acl.appendStrategyResource(collection.name);
      }
    });

    this.db.on('afterRemoveCollection', (collection) => {
      this.app.acl.removeStrategyResource(collection.name);
    });
  }

  async install() {
    const repo = this.db.getRepository<any>('collections');

    if (repo) {
      await repo.db2cm('roles');
    }
  }

  async load() {
    await this.importCollections(resolve(__dirname, 'collections'));

    this.db.extendCollection({
      name: 'rolesUischemas',
      dumpRules: 'required',
      origin: this.options.packageName,
    });
  }
}

export default PluginACLServer;
