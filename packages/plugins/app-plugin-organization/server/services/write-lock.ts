import { ApiError } from '@nocobase/app-server/router';
import type {
  DatabaseConnection,
  DatabaseDriverRuntimeContext,
} from '@nocobase/db';

type Client = ReturnType<DatabaseDriverRuntimeContext['getClient']>;
const lockTable = 'organizationWriteLock';
const lockId = 1;
const waitSeconds = 5;

function isLockTimeout(dialect: string, error: unknown): boolean {
  for (let current = error; current && typeof current === 'object';) {
    const { code, number, errorNum, message, cause, originalError } =
      current as {
        code?: string;
        number?: number;
        errorNum?: number;
        message?: string;
        cause?: unknown;
        originalError?: unknown;
      };
    if (
      code === '55P03' || // PostgreSQL lock_timeout
      code === 'ER_LOCK_WAIT_TIMEOUT' ||
      code === 'SQLITE_BUSY' ||
      code === 'SQLITE_BUSY_SNAPSHOT' ||
      number === 1222 || // SQL Server LOCK_TIMEOUT
      (dialect === 'oracle' &&
        (errorNum === 54 ||
          errorNum === 30006 ||
          code === 'ORA-00054' ||
          code === 'ORA-30006' ||
          /\bORA-(?:00054|30006):/.test(message ?? '')))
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
        const [[{ timeout }]] = await client.raw<
          [[{ timeout: number | string }]]
        >('select @@session.innodb_lock_wait_timeout as timeout');
        await client.raw('set session innodb_lock_wait_timeout = ?', [
          waitSeconds,
        ]);
        try {
          [rows] = await client.raw<[unknown[]]>(`${sql} for update`, bindings);
        } finally {
          // MySQL can return the system variable as a string, but SET requires an integer.
          await client.raw('set session innodb_lock_wait_timeout = ?', [
            Number(timeout),
          ]);
        }
        break;
      }
      case 'mssql': {
        const where = sql.lastIndexOf(' where ');
        const select = `${sql.slice(0, where)} with (updlock, rowlock)${sql.slice(where)}`;
        // Tedious executes raw SQL via sp_executesql, which restores SET options
        // at the end of the batch. Set the timeout in the same batch as the lock.
        rows = await client.raw<unknown[]>(
          `set lock_timeout ${waitSeconds * 1000}; ${select}`,
          bindings,
        );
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
    if (!isLockTimeout(connection.dialect, error)) throw error;
    throw new ApiError({
      status: 'ABORTED',
      domain: 'organization',
      reason: 'ORGANIZATION_BUSY',
      message: 'The organization is busy. Retry the change.',
    });
  }
}
