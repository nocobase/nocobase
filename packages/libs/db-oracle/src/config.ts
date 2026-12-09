import {
  databaseConnectionConfigFields,
  type BaseConnectionConfig,
} from '@nocobase/db';

export type OracleConnectionConfig = BaseConnectionConfig & {
  dialect: 'oracle';
  serviceName: string;
  host?: string;
  port?: number;
  username?: string;
  password?: string;
};

export const connectionConfigFields: typeof databaseConnectionConfigFields.oracle =
  databaseConnectionConfigFields.oracle;
