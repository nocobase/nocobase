/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import semver from 'semver';
import { Model, ModelStatic, QueryTypes, Sequelize } from 'sequelize';
import type { DatabaseOptions } from '../database';
import { BaseDialect } from './base-dialect';

export class MariadbDialect extends BaseDialect {
  static dialectName = 'mariadb';

  getSequelizeOptions(options: DatabaseOptions) {
    options.dialectOptions = {
      ...(options.dialectOptions || {}),
      multipleStatements: true,
      supportBigNumbers: true,
      bigNumberStrings: true,
    };
    return options;
  }

  configureSequelize(sequelize: Sequelize) {
    // Check the module loaded by this instance, including a custom dialectModule.
    const manager = sequelize.connectionManager as typeof sequelize.connectionManager & { lib?: { version?: string } };
    if (!semver.satisfies(manager.lib?.version ?? '', '^3.5.6')) {
      return;
    }

    // Connector 3.5.6 can preserve DECIMAL strings independently of safe BIGINT numbers.
    sequelize.addHook('beforeConnect', 'mariadbNumbers', (config) => {
      config.dialectOptions = Object.assign({}, config.dialectOptions, {
        bigNumberStrings: false,
        decimalAsNumber: false,
      });
    });

    sequelize.addHook('beforeQuery', 'mariadbBulkInsertIds', (options, query) => {
      if (options.type !== QueryTypes.INSERT || query.instance || !query.model) {
        return;
      }
      const model = query.model as ModelStatic<Model>;
      const primaryKey = model.rawAttributes[model.primaryKeyAttribute];
      if (!primaryKey?.autoIncrement) {
        return;
      }

      // Sequelize 6 adds row offsets to insertId. Connector 3 returns unsafe IDs as strings,
      // so only override this query's formatter when addition would concatenate the ID.
      const insert = query as typeof query & {
        formatResults(data: { insertId: number | string; affectedRows: number }): unknown;
      };
      const formatResults = insert.formatResults;
      insert.formatResults = function (data) {
        if (typeof data?.insertId !== 'string' || !data.affectedRows) {
          return formatResults.call(this, data);
        }

        const first = BigInt(data.insertId);
        const rows = Array.from({ length: data.affectedRows }, (_, i) => ({
          [primaryKey.field]: String(first + BigInt(i)),
        }));
        return [rows, data.affectedRows];
      };
    });
  }

  getVersionGuard() {
    return {
      sql: 'select version() as version',
      get: (v: string) => {
        const m = /([\d+.]+)/.exec(v);
        return m[0];
      },
      version: '>=10.9',
    };
  }
}
