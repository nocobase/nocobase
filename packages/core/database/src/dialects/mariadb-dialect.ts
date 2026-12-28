/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import moment from 'moment-timezone';
import semver from 'semver';
import { Model, ModelStatic, QueryTypes, Sequelize } from 'sequelize';
import type { DatabaseOptions } from '../database';
import { BaseDialect } from './base-dialect';

type MariaDBTypeCast = (field: { type: string; string(): string | null }, next: () => unknown) => unknown;

export class MariadbDialect extends BaseDialect {
  static dialectName = 'mariadb';
  usesLocalDates = false;

  // Sequelize 6 converts named zones to a fixed offset when opening a MariaDB session.
  static sessionOffset(timezone: string) {
    // The CLI also accepts single-digit hours, but ISO dates require two.
    if (/^[+-]\d:/.test(timezone)) {
      return `${timezone[0]}0${timezone.slice(1)}`;
    }
    return moment.tz.zone(timezone) ? moment.tz(timezone).format('Z') : timezone;
  }

  getSequelizeOptions(options: DatabaseOptions) {
    options.dialectOptions = {
      ...(options.dialectOptions || {}),
      multipleStatements: true,
      supportBigNumbers: true,
      bigNumberStrings: true,
    };
    return options;
  }

  configureSequelize(sequelize: Sequelize, timezone: string) {
    // Check the module loaded by this instance, including a custom dialectModule.
    const manager = sequelize.connectionManager as typeof sequelize.connectionManager & {
      lib?: { version?: string };
      constructor: { _typecast: MariaDBTypeCast };
    };
    if (!semver.satisfies(manager.lib?.version ?? '', '^3.5.6')) {
      return;
    }

    this.usesLocalDates = true;
    // Sequelize reuses the pool config. Refresh only our own parser on each new connection.
    const timestampParsers = new WeakSet<MariaDBTypeCast>();
    sequelize.addHook('beforeConnect', 'mariadbCompatibility', (config) => {
      // Connector 3.5.6 can preserve DECIMAL strings independently of safe BIGINT numbers.
      const options = Object.assign({}, config.dialectOptions, {
        bigNumberStrings: false,
        decimalAsNumber: false,
      }) as typeof config.dialectOptions & { dateStrings?: boolean; typeCast?: MariaDBTypeCast };
      config.dialectOptions = options;

      if (options.dateStrings || (options.typeCast !== undefined && !timestampParsers.has(options.typeCast))) {
        return;
      }

      // Connector 3 reads TIMESTAMP in the process time zone, whose offset can
      // differ from the session offset across a DST transition.
      const offset = MariadbDialect.sessionOffset(timezone);
      options.typeCast = (field, next) => {
        if (field.type !== 'TIMESTAMP') {
          return manager.constructor._typecast.call(manager, field, next);
        }
        const value = field.string();
        return !value || value.startsWith('0000-00-00 00:00:00')
          ? null
          : new Date(`${value.replace(' ', 'T')}${offset}`);
      };
      timestampParsers.add(options.typeCast);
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
