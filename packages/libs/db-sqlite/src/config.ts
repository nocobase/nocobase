import {
  databaseConnectionConfigAliases,
  databaseConnectionConfigFields,
  type BaseConnectionConfig,
} from '@nocobase/db';

export interface SqliteConnectionConfig extends BaseConnectionConfig {
  dialect: 'sqlite';
  filename: string;
}

export const connectionConfigFields: typeof databaseConnectionConfigFields.sqlite =
  databaseConnectionConfigFields.sqlite;

export const connectionConfigAliases: typeof databaseConnectionConfigAliases.sqlite =
  databaseConnectionConfigAliases.sqlite;
