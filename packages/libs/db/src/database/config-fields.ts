export const baseConnectionConfigFields = [
  'driver',
  'naming',
  'capabilities',
  'metadataStore',
  'onCollectionMetadataInvalidationError',
  'onTransactionCallbackError',
  'onRepositoryEventError',
  'repositoryEventMaxDepth',
  'schemaManagement',
  'transactionCollectionCache',
  'internalTables',
  'debug',
  'pool',
  'driverOptions',
  'databaseDriver',
] as const;
// Keep the catalog independent of native packages: configuration tools also describe drivers that are not installed.
const driverFields = {
  sqlite: ['dialect', 'filename'],
  postgres: [
    'dialect',
    'schema',
    'ssl',
    'host',
    'port',
    'database',
    'username',
    'password',
  ],
  mysql: [
    'dialect',
    'charset',
    'timezone',
    'ssl',
    'host',
    'port',
    'socketPath',
    'database',
    'username',
    'password',
  ],
  mssql: [
    'dialect',
    'host',
    'port',
    'database',
    'username',
    'password',
    'encrypt',
    'trustServerCertificate',
  ],
  oracle: ['dialect', 'serviceName', 'host', 'port', 'username', 'password'],
} as const;

export const databaseConnectionConfigFields: typeof driverFields = driverFields;

export const databaseConnectionConfigAliases: {
  readonly sqlite: Readonly<Record<'database', 'filename'>>;
} = {
  sqlite: { database: 'filename' },
};
