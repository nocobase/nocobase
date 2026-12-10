import { ApiError } from '@nocobase/app-server/router';
import type {
  DatabaseConnection,
  DatabaseDriverRuntimeContext,
} from '@nocobase/db';

type Client = ReturnType<DatabaseDriverRuntimeContext['getClient']>;
const lockTable = 'organizationWriteLock';
const lockId = 1;
const waitSeconds = 5;

function isLockTimeout(error: unknown): boolean {
  for (let current = error; current && typeof current === 'object';) {
    const { code, number, errorNum, cause, originalError } = current as {
      code?: string;
      number?: number;
      errorNum?: number;
      cause?: unknown;
      originalError?: unknown;
    };
    if (
      code === '55P03' || // PostgreSQL lock_timeout
      code === 'ER_LOCK_WAIT_TIMEOUT' ||
      code === 'SQLITE_BUSY' ||
      code === 'SQLITE_BUSY_SNAPSHOT' ||
      number === 1222 || // SQL Server LOCK_TIMEOUT
      errorNum === 30006 // Oracle FOR UPDATE WAIT
    )
      return true;
    current = cause ?? originalError;
  }
  return false;
}

async function reserveWriter(connection: DatabaseConnection): Promise<void> {
  const result = await connection.query
    .updateTable(lockTable)
    .set({ id: lockId })
    .where('id', '=', lockId)
    .execute();
  if (result.updatedCount !== 1)
    throw new Error('Organization lock row is missing.');
}

/** Hold one migration-owned row lock until the enclosing transaction finishes. */
export async function lockOrganization(
  connection: DatabaseConnection,
): Promise<void> {
  try {
    if (connection.dialect === 'sqlite') {
      // A write statement reserves SQLite's single writer before reading the model.
      await reserveWriter(connection);
      return;
    }

    const client = await connection.client<Client>();
    const { sql, parameters } = connection.query
      .selectFrom(lockTable)
      .select('id')
      .where('id', '=', lockId)
      .compile();
    const bindings = parameters as readonly number[];
    let rows: unknown[];
    switch (connection.dialect) {
      case 'postgres': {
        const {
          rows: [settings],
        } = await client.raw<{ rows: [{ timeout: string }] }>(
          "select current_setting('lock_timeout') as timeout",
        );
        await client.raw("select set_config('lock_timeout', ?, true)", [
          `${waitSeconds}s`,
        ]);
        // A failed statement aborts PostgreSQL's transaction. Rollback also restores SET LOCAL.
        ({ rows } = await client.raw<{ rows: unknown[] }>(
          `${sql} for update`,
          bindings,
        ));
        await client.raw("select set_config('lock_timeout', ?, true)", [
          settings.timeout,
        ]);
        break;
      }
      case 'mysql': {
        const [[settings]] = await client.raw<[[{ timeout: number }]]>(
          'select @@session.innodb_lock_wait_timeout as timeout',
        );
        await client.raw('set session innodb_lock_wait_timeout = ?', [
          waitSeconds,
        ]);
        try {
          [rows] = await client.raw<[unknown[]]>(`${sql} for update`, bindings);
        } finally {
          await client.raw('set session innodb_lock_wait_timeout = ?', [
            settings.timeout,
          ]);
        }
        break;
      }
      case 'mssql': {
        const [settings] = await client.raw<[{ timeout: number }]>(
          'select @@lock_timeout as timeout',
        );
        await client.raw(`set lock_timeout ${waitSeconds * 1000}`);
        try {
          const where = sql.lastIndexOf(' where ');
          rows = await client.raw<unknown[]>(
            `${sql.slice(0, where)} with (updlock, rowlock)${sql.slice(where)}`,
            bindings,
          );
        } finally {
          await client.raw(`set lock_timeout ${settings.timeout}`);
        }
        break;
      }
      case 'oracle':
        rows = await client.raw<unknown[]>(
          `${sql} for update wait ${waitSeconds}`,
          bindings,
        );
        break;
      default:
        // Other registered drivers can reserve the same row using their native write timeout.
        await reserveWriter(connection);
        return;
    }
    if (rows.length !== 1) throw new Error('Organization lock row is missing.');
  } catch (error) {
    if (!isLockTimeout(error)) throw error;
    throw new ApiError({
      status: 'ABORTED',
      domain: 'organization',
      reason: 'ORGANIZATION_BUSY',
      message: 'The organization is busy. Retry the change.',
    });
  }
}
