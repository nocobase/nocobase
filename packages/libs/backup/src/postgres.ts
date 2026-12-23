import { createReadStream, createWriteStream } from 'node:fs';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { pipeline } from 'node:stream/promises';
import pg from 'pg';
import { emptySnapshot, quoteIdentifier, serverMajor } from './engines.js';
import type { DatabaseEngine, EngineContext } from './engines.js';
import { BackupError } from './errors.js';
import { connectionEnvironment, runClient } from './process.js';
import type {
  BackupReader,
  BackupTable,
  PostgresBackupConnection,
  KingbaseBackupConnection,
  ServerInfo,
} from './types.js';

type PgConnection = PostgresBackupConnection | KingbaseBackupConnection;

export function backupSchema(connection: PgConnection): string | undefined {
  return connection.dialect === 'kingbase'
    ? connection.schema?.trim() || 'public'
    : connection.schema;
}

function portOf(connection: PgConnection) {
  return connection.port ?? (connection.dialect === 'kingbase' ? 54321 : 5432);
}

function restoreTool(context: EngineContext, server: ServerInfo) {
  return server.type === 'kingbase'
    ? (context.tools.sysRestore ?? 'sys_restore')
    : (context.tools.pgRestore ?? 'pg_restore');
}

const quote = (name: string) => quoteIdentifier(name, '"');

async function withClient<T>(
  connection: PgConnection,
  use: (client: pg.Client) => Promise<T>,
): Promise<T> {
  const { database, username, password, host, tls } = connection;
  const ssl = tls && {
    rejectUnauthorized: tls.mode === 'verify-full',
    ca: tls.caFile && (await readFile(tls.caFile, 'utf8')),
  };
  const client = new pg.Client({
    database,
    user: username,
    password: password ?? '',
    host: host ?? 'localhost',
    port: portOf(connection),
    ssl: ssl ?? false,
    connectionTimeoutMillis: 10000,
  });
  try {
    await client.connect();
    return await use(client);
  } finally {
    await client.end();
  }
}

async function credentials(
  connection: PgConnection,
  context: EngineContext,
): Promise<NodeJS.ProcessEnv> {
  const {
    database,
    username,
    password,
    host = 'localhost',
    port = portOf(connection),
    tls,
  } = connection;
  const escape = (field: string) => {
    if (/[\r\n\0]/.test(field))
      throw new BackupError(
        'BACKUP_INVALID_TARGET',
        'A database connection value contains a line break or NUL.',
      );
    return field.replaceAll('\\', '\\\\').replaceAll(':', '\\:');
  };
  const file = join(context.directory, 'pgpass');
  await writeFile(
    file,
    ['*', '*', '*', '*', escape(password ?? '')].join(':') + '\n',
    { mode: 0o600 },
  );
  if (connection.dialect === 'kingbase')
    return {
      ...connectionEnvironment(),
      KINGBASE_HOST: host,
      KINGBASE_PORT: String(port),
      KINGBASE_DATABASE: database,
      KINGBASE_USER: username,
      KINGBASE_PASSFILE: file,
      KINGBASE_SSLMODE: tls?.mode ?? 'disable',
      KINGBASE_SSLROOTCERT: tls?.caFile,
    };
  return {
    ...connectionEnvironment(),
    PGHOST: host,
    PGPORT: String(port),
    PGDATABASE: database,
    PGUSER: username,
    PGPASSFILE: file,
    PGSSLMODE: tls?.mode ?? 'disable',
    PGSSLROOTCERT: tls?.caFile,
  };
}

async function serverInfo(
  client: pg.Client,
  type: PgConnection['dialect'],
): Promise<ServerInfo> {
  const result = await client.query<{ version: string; charset: string }>(
    "SELECT current_setting('server_version') AS version, current_setting('server_encoding') AS charset",
  );
  const { version, charset } = result.rows[0];
  return {
    type,
    version,
    charset,
    majorVersion: serverMajor(version),
  };
}

function postgresReader(client: pg.Client, scope?: string): BackupReader {
  const schema = (table: BackupTable) => {
    if (scope && table.schema !== undefined && table.schema !== scope)
      throw new BackupError(
        'BACKUP_INVALID_TARGET',
        'The table is outside the backup schema.',
      );
    return table.schema ?? scope ?? 'public';
  };
  return {
    async findTables(columns) {
      if (!columns.length) return [];
      const { rows } = await client.query<BackupTable>(
        `SELECT c.table_schema AS schema, c.table_name AS name
         FROM information_schema.columns c JOIN information_schema.tables t USING (table_schema, table_name)
         WHERE t.table_type = 'BASE TABLE' AND c.table_schema NOT LIKE 'pg\\_%'
           AND c.table_schema <> 'information_schema' AND c.column_name = ANY($1::text[])
           AND ($3::text IS NULL OR c.table_schema = $3)
         GROUP BY c.table_schema, c.table_name HAVING COUNT(*) = $2`,
        [columns, new Set(columns).size, scope],
      );
      return rows;
    },
    async hasTable(table) {
      const result = await client.query(
        'SELECT 1 FROM information_schema.tables WHERE table_schema = $1 AND table_name = $2',
        [schema(table), table.name],
      );
      return result.rows.length > 0;
    },
    async *readRows(table, columns) {
      if (!columns.length) return;
      const projection = columns.map(quote).join(', ');
      const result = await client.query<Record<string, unknown>>(
        `SELECT ${projection} FROM ${quote(schema(table))}.${quote(table.name)}`,
      );
      yield* result.rows;
    },
  };
}

async function walPosition(client: pg.Client): Promise<string | undefined> {
  let position: string | undefined;
  await client.query('SAVEPOINT backup_wal');
  try {
    const { rows } = await client.query<{ lsn: string | null }>(
      'SELECT CASE WHEN pg_is_in_recovery() THEN pg_last_wal_replay_lsn() ELSE pg_current_wal_lsn() END::text AS lsn',
    );
    position = rows[0]?.lsn ?? undefined;
  } catch (error) {
    if (
      !(error instanceof Error) ||
      !('code' in error) ||
      error.code !== '42501'
    )
      throw error;
    await client.query('ROLLBACK TO SAVEPOINT backup_wal');
  }
  await client.query('RELEASE SAVEPOINT backup_wal');
  return position;
}

// Preserve the pre-created schema, its owner and grants. Drop each kind together so local
// foreign keys do not require CASCADE. A dependency from another schema aborts the transaction.
async function clearSchema(connection: PgConnection, schema: string) {
  return withClient(connection, async (client) => {
    // KingbaseES installs extension views in public. sys_dump omits extension
    // members, so leave them in place even when clearing the default schema.
    const excludeExtensions =
      connection.dialect === 'kingbase'
        ? `AND NOT EXISTS (
      SELECT 1 FROM pg_catalog.pg_depend d
      WHERE d.classid = 'pg_catalog.pg_class'::regclass AND d.objid = c.oid AND d.deptype = 'e'
    )`
        : '';
    const { rows } = await client.query<{ kind: string; name: string }>(
      `SELECT c.relkind AS kind, c.relname AS name
       FROM pg_catalog.pg_class c JOIN pg_catalog.pg_namespace n ON n.oid = c.relnamespace
       WHERE n.nspname = $1 AND c.relkind IN ('r', 'p', 'S', 'v', 'm') ${excludeExtensions}`,
      [schema],
    );
    // Dropping a partitioned parent can implicitly drop partitions even with RESTRICT.
    if (rows.some((row) => row.kind === 'p')) {
      const outside = await client.query(
        `SELECT 1 FROM pg_catalog.pg_inherits i
         JOIN pg_catalog.pg_class parent ON parent.oid = i.inhparent
         JOIN pg_catalog.pg_class child ON child.oid = i.inhrelid
         JOIN pg_catalog.pg_namespace n ON n.oid = parent.relnamespace
         WHERE n.nspname = $1 AND child.relnamespace <> n.oid LIMIT 1`,
        [schema],
      );
      if (outside.rows.length)
        throw new BackupError(
          'RESTORE_DATABASE_FAILED',
          'A partition is outside the backup schema.',
        );
    }
    const groups = [
      ['MATERIALIZED VIEW', 'm'],
      ['VIEW', 'v'],
      ['TABLE', 'rp'],
      ['SEQUENCE', 'S'],
    ] as const;
    return groups
      .map(([type, kinds]) => {
        const names = rows
          .filter((row) => kinds.includes(row.kind))
          .map((row) => quote(schema) + '.' + quote(row.name));
        return names.length
          ? 'DROP ' + type + ' IF EXISTS ' + names.join(', ') + ' RESTRICT;\n'
          : '';
      })
      .join('');
  });
}

export const postgresEngine: DatabaseEngine<PgConnection> = {
  async export(connection, file, context) {
    return withClient(connection, async (client) => {
      await client.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
      const { rows } = await client.query<{ snapshot: string; time: Date }>(
        'SELECT pg_export_snapshot() AS snapshot, statement_timestamp() AS time',
      );
      const { snapshot, time } = rows[0];
      const lsn = await walPosition(client);
      const server = await serverInfo(client, connection.dialect);
      if (connection.schema !== undefined) server.schema = connection.schema;
      await runClient(
        connection.dialect === 'kingbase'
          ? (context.tools.sysDump ?? 'sys_dump')
          : (context.tools.pgDump ?? 'pg_dump'),
        [
          '-Fc',
          '--no-password',
          '--snapshot=' + snapshot,
          // pg_dump takes a pattern. Quote the entire identifier, including any wildcard characters.
          ...(connection.schema === undefined
            ? []
            : ['--schema=' + quote(connection.schema)]),
        ],
        {
          env: await credentials(connection, context),
          output: file,
          signal: context.signal,
          exportPermission:
            /(?:pg_dump|sys_dump): error: (?:query failed: ERROR:\s+)?(?:permission denied for (?:table|schema|sequence)|must be (?:owner|superuser))/i,
        },
      );
      return {
        server,
        snapshot: { time: time.toISOString(), lsn },
        ...((await context.collect?.(
          postgresReader(client, connection.schema),
        )) ?? emptySnapshot),
      };
    });
  },
  async verify(file, server, context) {
    // Without strict matching a mislabeled dump produces an empty restore script,
    // which would still commit the statements clearing the target schema.
    const scope = server.schema;
    try {
      await runClient(
        restoreTool(context, server),
        [
          '--list',
          ...(scope === undefined
            ? []
            : ['--strict-names', '--schema=' + scope]),
          file,
        ],
        { signal: context.signal },
      );
    } catch (error) {
      if (
        scope === undefined ||
        !(error instanceof BackupError) ||
        error.code !== 'BACKUP_CLIENT_FAILED'
      )
        throw error;
      throw new BackupError(
        'BACKUP_DATABASE_INTEGRITY',
        'Cannot verify the database dump. It must contain objects in the declared backup schema.',
        error.details,
      );
    }
  },
  async probe(connection) {
    return withClient(connection, async (client) => ({
      ...(await serverInfo(client, connection.dialect)),
      schema: connection.schema,
    }));
  },
  async restore(connection, file, server, context) {
    const scope = connection.schema;
    if (scope !== server.schema)
      throw new BackupError(
        'RESTORE_SERVER_MISMATCH',
        'The backup schema differs from the target.',
      );
    // pg_restore --clean only removes objects recorded in the archive. Clear the
    // dedicated application database's user schemas in the same psql transaction.
    const schemas =
      scope !== undefined
        ? []
        : await withClient(connection, async (client) => {
            const { rows } = await client.query<{ name: string }>(
              "SELECT nspname AS name FROM pg_namespace WHERE nspname NOT LIKE 'pg\\_%' AND nspname <> 'information_schema'",
            );
            return rows.map(({ name }) => name);
          });
    const env = await credentials(connection, context);
    const sql = join(context.directory, 'restore.sql');
    const script = join(context.directory, 'transaction.sql');
    await runClient(
      restoreTool(context, server),
      [
        '--clean',
        '--if-exists',
        '--file=-',
        // Unlike pg_dump, pg_restore takes the exact schema name. It excludes CREATE/DROP SCHEMA.
        ...(scope !== undefined
          ? ['--schema=' + scope, '--no-owner', '--no-privileges']
          : []),
        file,
      ],
      {
        output: sql,
        signal: context.signal,
      },
    );
    const prefix =
      scope !== undefined
        ? await clearSchema(connection, scope)
        : schemas
            .map((schema) => `DROP SCHEMA ${quote(schema)} CASCADE;\n`)
            .join('') +
          (server.majorVersion >= 15
            ? 'CREATE SCHEMA public AUTHORIZATION pg_database_owner;\nGRANT USAGE ON SCHEMA public TO PUBLIC;\n'
            : 'CREATE SCHEMA public;\nGRANT ALL ON SCHEMA public TO PUBLIC;\n');
    await pipeline(
      (async function* () {
        yield prefix;
        yield* createReadStream(sql);
      })(),
      createWriteStream(script, { mode: 0o600 }),
      {
        signal: context.signal,
      },
    );
    await runClient(
      connection.dialect === 'kingbase'
        ? (context.tools.ksql ?? 'ksql')
        : (context.tools.psql ?? 'psql'),
      [
        '-X',
        '--no-password',
        '--set=ON_ERROR_STOP=1',
        '--single-transaction',
        '--file',
        script,
      ],
      {
        env,
        signal: context.signal,
      },
    );
  },
  async read(connection, use) {
    return withClient(connection, (client) =>
      use(postgresReader(client, connection.schema)),
    );
  },
};

export async function hasOtherPostgresSessions(
  connection: PgConnection,
): Promise<boolean> {
  return withClient(connection, async (client) => {
    const result = await client.query(
      // Idle connections to sibling schemas may remain open. The app storage lock still
      // excludes the tenant's own runtime. Refuse active locks on its relations.
      `SELECT 1 FROM pg_stat_activity a WHERE datname = current_database() AND pid <> pg_backend_pid()
        AND backend_type = 'client backend' AND ($1::text IS NULL OR EXISTS (
          SELECT 1 FROM pg_locks l JOIN pg_class c ON c.oid = l.relation
          JOIN pg_namespace n ON n.oid = c.relnamespace
          WHERE l.pid = a.pid AND n.nspname = $1
        )) LIMIT 1`,
      [backupSchema(connection)],
    );
    return result.rows.length > 0;
  });
}
