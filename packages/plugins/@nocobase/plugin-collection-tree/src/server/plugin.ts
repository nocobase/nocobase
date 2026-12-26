/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { DataSource, SequelizeCollectionManager } from '@nocobase/data-source-manager';
import { Collection, DestroyOptions, Model, SyncOptions } from '@nocobase/database';
import { Plugin } from '@nocobase/server';
import lodash from 'lodash';
import { Transaction } from 'sequelize';
import { findCyclePath, formatTreeCycleError, TreeNodeKey } from './cycle-detection';
import { TreeCollection } from './tree-collection';

class PluginCollectionTreeServer extends Plugin {
  async beforeLoad() {
    const condition = (options) => {
      return options.tree;
    };

    this.app.db.collectionFactory.registerCollectionType(TreeCollection, {
      condition,
    });

    this.app.dataSourceManager.afterAddDataSource((dataSource: DataSource) => {
      const collectionManager = dataSource.collectionManager;
      if (collectionManager instanceof SequelizeCollectionManager) {
        collectionManager.db.on('afterDefineCollection', (collection: Collection, eventOptions) => {
          if (!condition(collection.options)) {
            return;
          }
          const name = `${dataSource.name}_${collection.name}_path`;

          //always define tree path collection
          const options = {};

          options['mainCollection'] = collection.name;

          if (collection.options.schema) {
            options['schema'] = collection.options.schema;
          }

          let nodePkType = 'bigInt';
          if (eventOptions.fieldModels) {
            const pk = eventOptions.fieldModels.find((x) => x.options.primaryKey === true);
            if (pk) {
              nodePkType = pk.type;
            }
          }

          this.defineTreePathCollection(name, {
            ...options,
            nodePkType,
          });

          //afterSync
          collectionManager.db.on(`${collection.name}.afterSync`, async ({ transaction }) => {
            // trigger tree path collection create logic
            await this.db.getCollection(name).sync({ transaction } as SyncOptions);
          });

          //afterCreate
          this.db.on(`${collection.name}.afterCreate`, async (model: Model, options) => {
            const { transaction } = options;
            const tk = collection.filterTargetKey as string;
            let path = `/${model.get(tk)}`;
            path = await this.getTreePath(model, path, collection, name, transaction);
            const rootPk = path.split('/')[1];
            await this.app.db.getRepository(name).create({
              values: {
                nodePk: model.get(tk),
                path: path,
                rootPk: rootPk ? rootPk : null,
              },
              transaction,
            });
          });

          //afterBulkCreate
          this.db.on(`${collection.name}.afterBulkCreate`, async (instances: Model[], options) => {
            const { transaction } = options;
            const tk = collection.filterTargetKey as string;
            const records = [];
            for (const model of instances) {
              let path = `/${model.get(tk)}`;
              path = await this.getTreePath(model, path, collection, name, transaction);
              const rootPk = path.split('/')[1] || null;
              records.push({
                nodePk: model.get(tk),
                path,
                rootPk,
              });
            }
            await this.app.db.getModel(name).bulkCreate(records, {
              transaction,
            });
          });

          //afterUpdate
          this.db.on(`${collection.name}.afterUpdate`, async (model: Model, options) => {
            const tk = collection.filterTargetKey;
            const parentForeignKey = collection.treeParentField?.foreignKey || 'parentId';
            // only update parentId and filterTargetKey
            if (!(model._changed.has(tk) || model._changed.has(parentForeignKey))) {
              return;
            }
            const { transaction } = options;
            await this.updateTreePath(model, collection, name, transaction);
          });

          // after remove
          this.db.on(`${collection.name}.afterBulkUpdate`, async (options) => {
            const tk = collection.filterTargetKey as string;
            if (!(options.where && options.where[tk])) {
              return;
            }
            const instances = await this.db.getRepository(collection.name).find({
              where: {
                [tk]: options.where[tk],
              },
              transaction: options.transaction,
            });
            for (const model of instances) {
              await this.updateTreePath(model, collection, name, options.transaction);
            }
          });

          // Scope the check to this tree and transaction. Descendants of a checked node need no ancestor queries.
          const deleting = new WeakMap<Transaction, Set<string>>();
          collection.model.beforeDestroy(async (model, { transaction }) => {
            const foreignKey = collection.treeParentField?.foreignKey || 'parentId';
            const cascade = collection.db.referenceMap
              .getReferences(collection.name)
              ?.find(
                (ref) =>
                  ref.sourceCollectionName === collection.name &&
                  ref.sourceField === foreignKey &&
                  ref.onDelete === 'CASCADE',
              );
            if (!cascade) {
              return;
            }

            const nodePrimaryKey = model.get(cascade.targetField) as TreeNodeKey;
            const parentPrimaryKey = model.get(foreignKey) as TreeNodeKey | null | undefined;
            // A partial instance cannot establish that its descendants are safe.
            if (nodePrimaryKey == null || parentPrimaryKey === undefined) {
              return;
            }

            let checked = transaction && deleting.get(transaction);
            if (transaction && !checked) {
              checked = new Set<string>();
              deleting.set(transaction, checked);
            }
            if (parentPrimaryKey !== null && !checked?.has(String(parentPrimaryKey))) {
              const cycle = await this.findParentCycle({
                collection,
                targetKey: cascade.targetField,
                nodePrimaryKey,
                parentPrimaryKey,
                transaction,
              });
              // A subtree below a cycle can still be removed safely.
              if (cycle && String(cycle[0]) === String(nodePrimaryKey)) {
                throw new Error(formatTreeCycleError(collection.name, cycle));
              }
            }
            checked?.add(String(nodePrimaryKey));
          });

          //afterDestroy
          this.db.on(`${collection.name}.afterDestroy`, async (model: Model, options: DestroyOptions) => {
            const tk = collection.filterTargetKey as string;
            deleting.get(options.transaction)?.delete(String(model.get(collection.treeParentField?.targetKey || tk)));
            await this.app.db.getRepository(name).destroy({
              filter: {
                nodePk: model.get(tk),
              },
              transaction: options.transaction,
            });
          });

          this.db.on(`${collection.name}.beforeSave`, async (model: Model, options?: { transaction?: Transaction }) => {
            const tk = collection.filterTargetKey as string;
            const parentForeignKey = collection.treeParentField?.foreignKey || 'parentId';
            const nodePrimaryKey = model.get(tk) as TreeNodeKey | null;
            const parentPrimaryKey = model.get(parentForeignKey) as TreeNodeKey | null;
            if (
              nodePrimaryKey !== null &&
              nodePrimaryKey !== undefined &&
              parentPrimaryKey !== null &&
              parentPrimaryKey !== undefined &&
              String(parentPrimaryKey) === String(nodePrimaryKey)
            ) {
              throw new Error('Cannot set itself as the parent node');
            }

            if (
              nodePrimaryKey === null ||
              nodePrimaryKey === undefined ||
              parentPrimaryKey === null ||
              parentPrimaryKey === undefined
            ) {
              return;
            }

            const isParentChanged =
              model.isNewRecord ||
              (typeof model.changed === 'function' && Boolean(model.changed(parentForeignKey))) ||
              model['_changed']?.has(parentForeignKey);
            if (!isParentChanged) {
              return;
            }

            const cycle = await this.findParentCycle({
              collection,
              targetKey: tk,
              nodePrimaryKey,
              parentPrimaryKey,
              transaction: options?.transaction,
              lockForMove: !model.isNewRecord,
            });
            if (cycle) {
              throw new Error('Cannot set a descendant node as the parent node');
            }
          });

          this.db.on('collections.afterDestroy', async (collection: Model, { transaction }) => {
            const name = `main_${collection.get('name')}_path`;
            if (!condition(collection.options)) {
              return;
            }

            const collectionTree = this.db.getCollection(name);
            if (collectionTree) {
              await this.db.getCollection(name).removeFromDb({ transaction });

              collectionManager.db.removeAllListeners(`${collection.name}.afterSync`);
              this.db.removeAllListeners(`${collection.name}.afterCreate`);
              this.db.removeAllListeners(`${collection.name}.afterUpdate`);
              this.db.removeAllListeners(`${collection.name}.afterBulkUpdate`);
              this.db.removeAllListeners(`${collection.name}.afterDestroy`);
              this.db.removeAllListeners(`${collection.name}.beforeSave`);
            }
          });
        });
      }
    });
  }

  private async defineTreePathCollection(name: string, options: { schema?: string; nodePkType: string }) {
    const { nodePkType, ...collectionOptions } = options;
    this.db.collection({
      name,
      autoGenId: false,
      filterTargetKey: 'nodePk',
      timestamps: false,
      fields: [
        { type: nodePkType, name: 'nodePk' },
        { type: 'string', name: 'path', length: 1024 },
        { type: nodePkType, name: 'rootPk' },
      ],
      indexes: [
        {
          fields: [{ name: 'path', length: 191 }],
        },
      ],
      ...collectionOptions,
    });
  }

  private async getTreePath(
    model: Model,
    path: string,
    collection: Collection,
    pathCollectionName: string,
    transaction?: Transaction,
  ) {
    const tk = collection.filterTargetKey as string;
    const parentForeignKey = collection.treeParentField?.foreignKey || 'parentId';
    if (model.get(parentForeignKey) && model.get(parentForeignKey) !== null) {
      const parent = await this.app.db.getRepository(collection.name).findOne({
        filter: {
          [tk]: model.get(parentForeignKey),
        },
        transaction,
      });
      if (parent && parent.get(parentForeignKey) !== model.get(tk)) {
        path = `/${parent.get(tk)}${path}`;
        if (parent.get(parentForeignKey) !== null) {
          const collectionTreePath = this.app.db.getCollection(pathCollectionName);
          const nodePkColumnName = collectionTreePath.getField('nodePk').columnName();
          const parentPathData = await this.app.db.getRepository(pathCollectionName).findOne({
            filter: {
              [nodePkColumnName]: parent.get(tk),
            },
            transaction,
          });
          const parentPath = lodash.get(parentPathData, 'path', null);
          if (parentPath == null) {
            path = await this.getTreePath(parent, path, collection, pathCollectionName, transaction);
          } else {
            path = `${parentPath}/${model.get(tk)}`;
          }
        }
      }
    }
    return path;
  }

  private async findParentCycle({
    collection,
    targetKey: tk,
    nodePrimaryKey,
    parentPrimaryKey,
    transaction,
    lockForMove,
  }: {
    collection: Collection;
    targetKey: string;
    nodePrimaryKey: TreeNodeKey;
    parentPrimaryKey: TreeNodeKey;
    transaction?: Transaction;
    lockForMove?: boolean;
  }): Promise<TreeNodeKey[] | null> {
    const parentForeignKey = collection.treeParentField?.foreignKey || 'parentId';
    const path: TreeNodeKey[] = [nodePrimaryKey];
    let currentParentPrimaryKey: TreeNodeKey | null = parentPrimaryKey;

    // Reciprocal moves must lock the same two rows in the same order before validating either parent chain.
    if (lockForMove && transaction) {
      const endpoints = await collection.model.findAll({
        attributes: [tk, parentForeignKey],
        where: { [tk]: [nodePrimaryKey, parentPrimaryKey] },
        order: [[tk, 'ASC']],
        lock: transaction.LOCK.UPDATE,
        transaction,
      });
      const parent = endpoints.find((row) => String(row.get(tk)) === String(parentPrimaryKey));
      if (parent) {
        path.push(parentPrimaryKey);
        currentParentPrimaryKey = parent.get(parentForeignKey) as TreeNodeKey | null;
      }
    }

    while (currentParentPrimaryKey !== null && currentParentPrimaryKey !== undefined) {
      const cycle = findCyclePath(path, currentParentPrimaryKey);
      if (cycle) {
        return cycle;
      }

      path.push(currentParentPrimaryKey);

      const parent = await collection.repository.findOne({
        fields: [tk, parentForeignKey],
        filter: {
          [tk]: currentParentPrimaryKey,
        },
        // Locking reads also see the latest committed ancestors under InnoDB's REPEATABLE READ.
        lock: lockForMove ? transaction?.LOCK.SHARE : undefined,
        transaction,
      });

      if (!parent) {
        return null;
      }

      currentParentPrimaryKey = parent.get(parentForeignKey) as TreeNodeKey | null;
    }
    return null;
  }

  private async updateTreePath(
    model: Model,
    collection: Collection,
    pathCollectionName: string,
    transaction: Transaction,
  ) {
    const tk = collection.filterTargetKey as string;
    let path = `/${model.get(tk)}`;
    path = await this.getTreePath(model, path, collection, pathCollectionName, transaction);
    const collectionTreePath = this.db.getCollection(pathCollectionName);
    const nodePkColumnName = collectionTreePath.getField('nodePk').columnName();
    const pathData = await this.app.db.getRepository(pathCollectionName).findOne({
      filter: {
        [nodePkColumnName]: model.get(tk),
      },
      transaction,
    });

    const basePath = pathData.get('path');
    const relatedNodes = await this.app.db.getRepository(pathCollectionName).find({
      filter: {
        $or: [
          { path: basePath }, // 自身节点
          { path: { $startsWith: `${basePath}/` } }, // 确保是子节点（路径段）
        ],
      },
      transaction,
    });
    const rootPk = path.split('/')[1];
    for (const node of relatedNodes) {
      const newPath = node.get('path').replace(pathData.get('path'), path);
      await this.app.db.getRepository(pathCollectionName).update({
        values: {
          path: newPath,
          rootPk: rootPk ? rootPk : null,
        },
        filter: {
          [nodePkColumnName]: node.get('nodePk'),
        },
        transaction,
      });
    }
  }
}

export default PluginCollectionTreeServer;
