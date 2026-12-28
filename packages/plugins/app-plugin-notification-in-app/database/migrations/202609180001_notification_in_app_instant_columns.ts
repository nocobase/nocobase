import {
  defineMigration,
  type MigrationContext,
  type MigrationDefinition,
} from '@nocobase/db';

/**
 * Notification timestamps are UTC instants, not zone-free wall clocks.
 * Existing rows were written as UTC wall-clock values, so PostgreSQL must
 * perform the type conversion with its session time zone pinned to UTC.
 */
interface PostgresClient {
  raw(sql: string): Promise<void>;
  raw<T>(sql: string): Promise<T>;
}

async function pinPostgresSessionToUtc(
  connection: MigrationContext['connection'],
): Promise<void> {
  if (connection.dialect !== 'postgres') return;
  const client = await connection.client<PostgresClient>();
  await client.raw("SET LOCAL TIME ZONE 'UTC'");
  const result = await client.raw<{ rows?: { TimeZone?: string }[] }>(
    'SHOW TIME ZONE',
  );
  const pinned = result.rows?.[0]?.TimeZone;
  if (pinned !== 'UTC')
    throw new Error(
      `Migration 202609180001 needs the session time zone pinned to UTC to convert these columns, but it is "${String(pinned)}". Run it inside a transaction.`,
    );
}

// SQL Server blocks ALTER COLUMN while either timestamp is an index key.
async function alterInboxInstants(
  builder: MigrationContext['builder'],
  connection: MigrationContext['connection'],
  type: 'datetime' | 'datetimeTz',
): Promise<void> {
  const index = 'notification_in_app_user_idx';
  if (connection.dialect === 'mssql')
    await builder.dropIndex('notificationInAppItems', index);
  const fields =
    type === 'datetimeTz'
      ? ['createdAt', 'updatedAt', 'readAt']
      : ['readAt', 'updatedAt', 'createdAt'];
  for (const name of fields) {
    await builder.alterField('notificationInAppItems', name, {
      type,
      nullable: name === 'readAt',
    });
  }
  if (connection.dialect === 'mssql') {
    await builder.alterCollection('notificationInAppItems', (table) => {
      table.index(['userId', 'readAt', 'createdAt'], { name: index });
    });
  }
}

const migration: MigrationDefinition = defineMigration({
  name: '202609180001_notification_in_app_instant_columns',
  async up({ builder, connection }): Promise<void> {
    await pinPostgresSessionToUtc(connection);
    await alterInboxInstants(builder, connection, 'datetimeTz');
  },
  async down({ builder, connection }): Promise<void> {
    await pinPostgresSessionToUtc(connection);
    await alterInboxInstants(builder, connection, 'datetime');
  },
});

export default migration;
