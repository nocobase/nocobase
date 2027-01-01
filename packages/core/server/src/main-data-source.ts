/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { Context } from '@nocobase/actions';
import { CollectionOptions, DataSourceOptions, FieldOptions, SequelizeDataSource } from '@nocobase/data-source-manager';
import { Collection, Model } from '@nocobase/database';
import { QueryTypes } from 'sequelize';

type MainDataSourceStatus = 'loaded' | 'loading';
type FieldSync = { values: CollectionOptions; existingFields: FieldOptions[] };

export class MainDataSource extends SequelizeDataSource {
  status: MainDataSourceStatus = 'loaded';

  init(options: DataSourceOptions = {}) {
    const { acl, resourceManager, database } = options;

    this.acl = acl;
    this.resourceManager = resourceManager;

    this.collectionManager = this.createCollectionManager({
      collectionManager: {
        database,
        collectionsFilter: (collection) => {
          return collection.options.loadedFromCollectionManager;
        },
      },
    });

    if (options.useACL !== false) {
      this.resourceManager.use(this.acl.middleware(), { group: 'acl', after: 'auth' });
    }
  }

  async readTables() {
    const allTables = await this.introspector.getTableList();
    const existsCollections = this.collectionManager.db.collections;
    const existsTables = Array.from(existsCollections.values()).map(
      (collection: Collection) => collection.model.tableName,
    );
    const diffTables = allTables.filter((table) => !existsTables.includes(table));
    return diffTables.map((name) => ({ name }));
  }

  private async tables2Collections(
    tableNames: (
      | string
      | {
          tableName: string;
          schema?: string;
        }
    )[],
  ): Promise<CollectionOptions[]> {
    const db = this.collectionManager.db;
    const results = await Promise.all(
      tableNames.map(async (tableName) => {
        let tableInfo: { tableName: string; schema?: string };
        if (typeof tableName === 'string') {
          tableInfo = { tableName };
          if (db.options.schema) {
            tableInfo.schema = db.options.schema;
          }
        } else {
          tableInfo = tableName;
        }

        try {
          return await this.introspector.getCollection({ tableInfo });
        } catch (e) {
          if (e.message.includes('No description found for')) {
            return null;
          }

          throw e;
        }
      }),
    );
    return results.filter(Boolean);
  }

  async loadTables(ctx: Context, tables: string[]) {
    const repo = this.collectionManager.db.getRepository('collections');
    const existsCollections = this.collectionManager.db.collections;
    const existsTables = Array.from(existsCollections.values()).map(
      (collection: Collection) => collection.model.tableName,
    );
    const toAddTables = tables.filter((table) => !existsTables.includes(table));
    if (toAddTables.length) {
      try {
        this.status = 'loading';
        const results = await this.tables2Collections(toAddTables);
        const values = results.map((result) => ({
          ...result,
          from: 'dbsync',
          underscored: false,
        }));
        await repo.create({ values, context: ctx });
      } catch (e) {
        throw e;
      } finally {
        this.status = 'loaded';
      }
    }
  }

  private async getLoadedCollections(filter: { name?: string[] }) {
    const db = this.collectionManager.db;
    const loadedCollections = await db.getRepository('collections').find({
      appends: ['fields'],
      filter: {
        hidden: false,
        ...filter,
      },
    });
    const collections = loadedCollections.filter((collection: Model) => collection.options?.from !== 'db2cm');
    const loadedData: Record<string, CollectionOptions> = {};
    const inherited = new Map<Collection, Model>();
    for (const collection of collections) {
      const c = db.getCollection(collection.name);
      // Keep each child paired with its own metadata when schemas reuse a physical table name.
      if (db.inDialect('postgres') && c.isInherited()) {
        inherited.set(c, collection);
        continue;
      }
      // Use the physical table/view name so view collections whose logical name
      // differs from `viewName` can still be matched during introspection sync.
      loadedData[c.model.tableName] = {
        ...collection.toJSON(),
        fields: collection.fields.map((field: Model) => {
          const f = c.getField(field.name);
          return {
            columnName: f?.columnName(),
            ...field.toJSON(),
          };
        }),
      };
    }
    return { loadedData, inherited };
  }

  private async readInheritedCollection(collection: Collection, loaded: Model): Promise<FieldSync | undefined> {
    const [incoming] = await this.tables2Collections([collection.getTableNameWithSchema()]);
    if (!incoming) return;

    const rows = await collection.db.sequelize.query<{ attname: string }>(
      `SELECT attname FROM pg_catalog.pg_attribute
       WHERE attrelid = CAST(:table AS regclass) AND attnum > 0 AND NOT attisdropped
         AND attinhcount > 0 AND NOT attislocal`,
      { type: QueryTypes.SELECT, replacements: { table: collection.quotedTableName() } },
    );
    const inherited = new Set(rows.map(({ attname }) => attname));
    const fields: FieldOptions[] = [];
    const overrides: FieldOptions[] = [];
    for (const field of loaded.fields as Model[]) {
      const options = field.toJSON<FieldOptions>();
      const columnName = collection.getField(options.name)?.columnName();
      if (inherited.has(columnName || options.field || options.name)) {
        overrides.push(options);
      } else {
        fields.push({ columnName, ...options });
      }
    }

    // An inherited column has no child-owned storage to sync. Keep any saved override verbatim.
    incoming.fields = incoming.fields.filter((field) => !inherited.has(field.field || field.name));
    const [values] = this.mergeWithLoadedCollections([incoming], {
      [incoming.name]: { ...loaded.toJSON(), name: collection.name, fields },
    });
    values.fields.push(...overrides);
    return { values, existingFields: fields };
  }

  async syncFieldsFromDatabase(ctx: Context, collectionNames?: string[]) {
    let filter = {};
    if (collectionNames?.length) {
      filter = {
        name: collectionNames,
      };
    }
    const db = this.collectionManager.db;
    const { loadedData: loadedCollections, inherited } = await this.getLoadedCollections(filter);
    const tableNames = Object.values(loadedCollections).map(({ name }) => {
      const collection = db.getCollection(name);
      return collection.getTableNameWithSchema();
    });
    let collections: CollectionOptions[];
    let children: FieldSync[];
    try {
      const childReads = Array.from(inherited, ([collection, loaded]) =>
        this.readInheritedCollection(collection, loaded),
      );
      const [tables, results] = await Promise.all([this.tables2Collections(tableNames), Promise.all(childReads)]);
      collections = tables;
      children = results.filter((result): result is FieldSync => !!result);
    } catch (err) {
      ctx.log.error(err);
      return;
    }
    const toLoadCollections = collections.map((collection) => {
      const loaded = loadedCollections[collection.tableName];
      // Imported physical table names may differ from the logical names used by the merge lookup.
      const [values] = this.mergeWithLoadedCollections(
        [collection],
        loaded?.from === 'dbsync' ? { [collection.name]: loaded } : loadedCollections,
      );
      return { values, existingFields: loaded.fields };
    });
    toLoadCollections.push(...children);
    const currentSchema = process.env.COLLECTION_MANAGER_SCHEMA || db.options.schema || 'public';

    for (const { values, existingFields } of toLoadCollections) {
      if (values.schema === currentSchema) {
        delete values.schema;
      }

      const deletedFields = existingFields.filter((field) => !values.fields.some((f) => f.name === field.name));

      await db.sequelize.transaction(async (transaction) => {
        for (const field of deletedFields) {
          await db.getRepository('fields').destroy({
            filterByTk: field.key,
            context: ctx,
            transaction,
          });
        }

        await db.getRepository('collections').update({
          filterByTk: values.name,
          values,
          updateAssociationValues: ['fields'],
          context: ctx,
          transaction,
        });
      });
    }
  }
}
