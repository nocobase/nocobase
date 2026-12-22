// db-test-portability: dialect-specific — exercise actual native database dump and restore clients.
import { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import {
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  rm,
  writeFile,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import Sqlite from 'better-sqlite3';
import { createConnection } from 'mysql2/promise';
import pg from 'pg';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  assertBackupDatabasesIdle,
  createBackup,
  restoreBackup,
  verifyBackup,
} from '../../src/index.js';
import type {
  BackupConnection,
  BackupReader,
  BackupTarget,
  BackupTools,
} from '../../src/index.js';

const dialect =
  process.env.BACKUP_TEST_DIALECT ?? process.env.NOCOBASE_TEST_DB_DIALECT;
const native = Boolean(process.env.BACKUP_TEST_DIALECT);
const kingbase = dialect === 'kingbase' && native;
const pgTest = dialect === 'postgres' || kingbase;
const mariaTest = dialect === 'mariadb';
const enabled = pgTest || dialect === 'mysql' || mariaTest;
const env = kingbase ? 'KINGBASE' : pgTest ? 'POSTGRES' : 'MYSQL';
const host = process.env[env + '_HOST'] ?? '127.0.0.1';
// Only the loopback Compose fixture uses a self-signed MySQL certificate.
const mysqlTls =
  dialect === 'mysql' &&
  host === '127.0.0.1' &&
  process.env.NOCOBASE_TEST_MYSQL_TLS === '1';
const port = Number(process.env[env + '_PORT']);
const username = process.env.BACKUP_TEST_USER ?? (pgTest ? 'nocobase' : 'root');
const password =
  process.env.BACKUP_TEST_PASSWORD ?? (pgTest ? 'nocobase' : 'root');

const shell = (value: string) => "'" + value.replaceAll("'", "'\\''") + "'";

async function wrapper(file: string, script: string): Promise<string> {
  await writeFile(file, '#!/bin/sh\nset -eu\n' + script + '\n', {
    mode: 0o700,
  });
  return file;
}

async function clientTools(root: string): Promise<BackupTools> {
  if (native) return {};
  const image = pgTest
    ? 'postgres:16-alpine'
    : mariaTest
      ? 'mariadb:10.11'
      : 'mysql:8.4';
  async function tool(name: string) {
    return wrapper(
      join(root, name),
      `exec docker run --rm -i --network host -v ${shell(`${root}:${root}`)} ` +
        '-e PGHOST -e PGPORT -e PGDATABASE -e PGUSER -e PGPASSFILE -e PGSSLMODE -e PGSSLROOTCERT ' +
        `${image} ${name} "$@"`,
    );
  }
  if (pgTest)
    return {
      pgDump: await tool('pg_dump'),
      pgRestore: await tool('pg_restore'),
      psql: await tool('psql'),
    };
  if (mariaTest)
    return {
      mariadbDump: await tool('mariadb-dump'),
      mariadb: await tool('mariadb'),
    };
  return { mysqlDump: await tool('mysqldump'), mysql: await tool('mysql') };
}

async function query(sql: string, database?: string): Promise<unknown> {
  if (pgTest) {
    const client = new pg.Client({
      host,
      port,
      user: username,
      password,
      database: database ?? (kingbase ? 'test' : 'postgres'),
    });
    try {
      await client.connect();
      const result = await client.query(sql);
      return result.rows;
    } finally {
      await client.end();
    }
  }
  const client = await createConnection({
    ssl: mysqlTls ? { rejectUnauthorized: false } : undefined,
    host,
    port,
    user: username,
    password,
    database,
  });
  try {
    const [rows] = await client.query(sql);
    return rows;
  } finally {
    await client.end();
  }
}

async function* references(reader: BackupReader) {
  for await (const { disk, path } of reader.readRows({ name: 'uploads' }, [
    'disk',
    'path',
  ])) {
    if (typeof disk === 'string' && typeof path === 'string')
      yield { disk, key: path };
  }
}

function server(
  name: string,
  database: string,
  schemaManagement: BackupConnection['schemaManagement'] = 'managed',
): BackupConnection {
  return {
    dialect: kingbase ? 'kingbase' : pgTest ? 'postgres' : 'mysql',
    name,
    schemaManagement,
    database,
    username,
    password,
    host,
    port,
    ...(mysqlTls ? { tls: { mode: 'require' as const } } : {}),
    readFileReferences: references,
    readMigrations: async () => [],
    readMigrationCatalog: async () => [],
  };
}

describe.skipIf(!enabled)('server backup round trip', () => {
  let root: string;
  let disk: string;
  let archive: string;
  let name: string;
  let external: string | undefined;
  let connection: BackupConnection;
  let target: BackupTarget;

  beforeEach(async () => {
    if (!port)
      throw new Error(
        'The backup integration suite requires an explicitly provisioned database listening port.',
      );
    root = await mkdtemp(join(tmpdir(), 'backup-integration-'));
    disk = join(root, 'storage');
    archive = join(root, 'app.tgz');
    name = 'backup_' + randomBytes(8).toString('hex');
    await mkdir(disk);
    await query('CREATE DATABASE ' + name);
    await query(
      'CREATE TABLE uploads (id INT PRIMARY KEY, disk VARCHAR(100), path VARCHAR(255), content TEXT)',
      name,
    );
    connection = server('main', name);
    target = {
      appName: 'integration',
      appVersion: 'local-test',
      connections: [connection],
      disks: [{ name: 'local', driver: 'fs', root: disk }],
      keyFingerprints: [],
      tools: await clientTools(root),
      withDeferredDeletes: async (_disks, operation) => operation(),
      withStoppedApp: async (operation) => operation(),
    };
  });

  afterEach(async () => {
    try {
      if (name) await query('DROP DATABASE IF EXISTS ' + name);
      if (external) await query('DROP DATABASE IF EXISTS ' + external);
    } finally {
      if (root) await rm(root, { recursive: true, force: true });
      external = undefined;
    }
  });

  it('restores database rows and file contents and removes objects added after the snapshot', async () => {
    await query(
      "INSERT INTO uploads VALUES (1, 'local', 'old.txt', 'old value'), (2, NULL, NULL, NULL)",
      name,
    );
    await writeFile(join(disk, 'old.txt'), 'old file');
    const saved = await createBackup(target, { output: archive, tmpDir: root });
    expect(saved.manifest.connections[0]).toMatchObject({
      mode: 'dump',
      server: {
        type: kingbase
          ? 'kingbase'
          : pgTest
            ? 'postgres'
            : mariaTest
              ? 'mariadb'
              : 'mysql',
      },
    });
    expect(await verifyBackup(archive, { target, tmpDir: root })).toMatchObject(
      { ok: true },
    );
    await query("UPDATE uploads SET path = 'new.txt' WHERE id = 1", name);
    await query('CREATE TABLE added_later(id INT)', name);
    await rm(join(disk, 'old.txt'));
    await writeFile(join(disk, 'new.txt'), 'new file');
    expect(
      await restoreBackup(archive, target, { tmpDir: root }),
    ).toMatchObject({
      connections: [{ name: 'main', status: 'restored' }],
      disks: [{ name: 'local', status: 'restored' }],
      missingFiles: [],
    });
    expect(
      await query('SELECT path, content FROM uploads WHERE id = 1', name),
    ).toEqual([{ path: 'old.txt', content: 'old value' }]);
    await expect(query('SELECT * FROM added_later', name)).rejects.toThrow();
    if (pgTest) {
      expect(
        await query(
          "SELECT has_schema_privilege('public', 'public', 'USAGE') AS usage",
          name,
        ),
      ).toEqual([{ usage: true }]);
    }
    expect(await readFile(join(disk, 'old.txt'), 'utf8')).toBe('old file');
  }, 60_000);

  it.skipIf(pgTest)(
    'checks references written immediately before the native dump snapshot',
    async () => {
      const dump = mariaTest
        ? (target.tools?.mariadbDump ?? 'mariadb-dump')
        : (target.tools?.mysqlDump ?? 'mysqldump');
      const client = mariaTest
        ? (target.tools?.mariadb ?? 'mariadb')
        : (target.tools?.mysql ?? 'mysql');
      const racedDump = await wrapper(
        join(root, 'race'),
        `${shell(client)} "$1" --database=${name} --execute=` +
          `${shell("INSERT INTO uploads VALUES (1, 'local', 'missing.txt', NULL)")}` +
          `\nexec ${shell(dump)} "$@"`,
      );
      target.tools = {
        ...target.tools,
        ...(mariaTest ? { mariadbDump: racedDump } : { mysqlDump: racedDump }),
      };
      await expect(
        createBackup(target, { output: archive, tmpDir: root }),
      ).rejects.toMatchObject({
        code: 'BACKUP_REFERENCED_FILE_MISSING',
        details: { missing: [{ disk: 'local', key: 'missing.txt' }] },
      });
      await expect(readFile(archive)).rejects.toMatchObject({ code: 'ENOENT' });
    },
    60_000,
  );

  it.skipIf(pgTest)(
    'requires downtime for non-InnoDB tables',
    async () => {
      await query('ALTER TABLE uploads ENGINE=MyISAM', name);
      await expect(
        createBackup(target, { output: archive, tmpDir: root }),
      ).rejects.toMatchObject({ code: 'BACKUP_NON_TRANSACTIONAL_TABLES' });
      expect(
        (
          await createBackup(target, {
            output: archive,
            online: false,
            tmpDir: root,
          })
        ).manifest.connections[0],
      ).toMatchObject({ mode: 'dump' });
    },
    60_000,
  );

  it.skipIf(pgTest)(
    'puts MySQL data back after a destructive import fails',
    async () => {
      await query(
        "INSERT INTO uploads VALUES (1, 'local', 'old.txt', 'old value')",
        name,
      );
      await writeFile(join(disk, 'old.txt'), 'old file');
      await createBackup(target, { output: archive, tmpDir: root });
      await query("UPDATE uploads SET content = 'current value'", name);
      await writeFile(join(disk, 'old.txt'), 'current file');

      const client = mariaTest
        ? (target.tools?.mariadb ?? 'mariadb')
        : (target.tools?.mysql ?? 'mysql');
      const marker = shell(join(root, 'failed'));
      const failOnce = await wrapper(
        join(root, 'fail-after-ddl'),
        `if [ ! -e ${marker} ]; then touch ${marker}; ${shell(client)} "$@" --execute='DROP TABLE uploads'; exit 1; fi
exec ${shell(client)} "$@"`,
      );
      target.tools = {
        ...target.tools,
        ...(mariaTest ? { mariadb: failOnce } : { mysql: failOnce }),
      };
      await expect(
        restoreBackup(archive, target, { tmpDir: root }),
      ).rejects.toMatchObject({
        details: {
          connections: [{ name: 'main', status: 'rolled-back' }],
          disks: [{ name: 'local', status: 'pending' }],
        },
      });
      expect(await query('SELECT content FROM uploads', name)).toEqual([
        { content: 'current value' },
      ]);
      expect(await readFile(join(disk, 'old.txt'), 'utf8')).toBe(
        'current file',
      );
    },
    60_000,
  );

  it.skipIf(!pgTest)(
    'restores the public tenant schema without replacing a sibling',
    async () => {
      if (
        connection.dialect !== 'postgres' &&
        connection.dialect !== 'kingbase'
      )
        throw new Error('Expected PostgreSQL or KingbaseES');
      target.connections = [
        { ...connection, schema: kingbase ? ' ' : 'public' },
      ];
      await query(
        `CREATE SCHEMA sibling;
      CREATE TABLE sibling.uploads (id int);
      INSERT INTO public.uploads(id, content) VALUES (1, 'before')`,
        name,
      );
      const saved = await createBackup(target, {
        output: archive,
        tmpDir: root,
      });
      expect(saved.manifest.connections[0]).toMatchObject({
        server: { schema: 'public' },
      });
      await query(
        `UPDATE public.uploads SET content = 'after';
      INSERT INTO sibling.uploads VALUES (2)`,
        name,
      );
      await restoreBackup(archive, target, { tmpDir: root });
      expect(await query('SELECT content FROM public.uploads', name)).toEqual([
        { content: 'before' },
      ]);
      expect(await query('SELECT id FROM sibling.uploads', name)).toEqual([
        { id: 2 },
      ]);
    },
    60_000,
  );

  it.skipIf(!pgTest)(
    'backs up and restores only the tenant schema while a sibling remains online',
    async () => {
      if (
        connection.dialect !== 'postgres' &&
        connection.dialect !== 'kingbase'
      )
        throw new Error('Expected PostgreSQL or KingbaseES');
      const tenant = { ...connection, schema: 'lab_*' };
      target.connections = [tenant];
      target.keyFingerprints = [{ version: '1', fingerprint: 'a'.repeat(64) }];
      await query(
        `CREATE SCHEMA "lab_*";
      CREATE SCHEMA lab_b;
      CREATE TABLE "lab_*".uploads (id serial PRIMARY KEY, disk text, path text, content text);
      CREATE TABLE lab_b.uploads (disk text, path text);
      CREATE TABLE lab_b.private_rows (value text);
      INSERT INTO lab_b.private_rows VALUES ('sibling-only');
      INSERT INTO "lab_*".uploads(content) VALUES ('before')`,
        name,
      );
      const saved = await createBackup(target, {
        output: archive,
        tmpDir: root,
      });
      const dump = saved.manifest.connections[0]!;
      if (dump.mode !== 'dump') throw new Error('Expected dump');
      expect(dump.server.schema).toBe(tenant.schema);
      execFileSync('tar', ['-xzf', archive, '-C', root, dump.path]);
      const sql = execFileSync(
        kingbase ? 'sys_restore' : (target.tools?.pgRestore ?? 'pg_restore'),
        ['-f', '-', join(root, dump.path)],
        { encoding: 'utf8' },
      );
      expect(sql).toContain('before');
      expect(sql).not.toMatch(/lab_b|sibling-only|public\.uploads/);
      await query(
        `UPDATE "lab_*".uploads SET content = 'after';
      CREATE TABLE "lab_*".later(id int);
      INSERT INTO lab_b.private_rows VALUES ('live')`,
        name,
      );
      const sibling = {
        ...target,
        connections: [{ ...tenant, schema: 'lab_b' }],
        keyFingerprints: [{ version: '1', fingerprint: 'b'.repeat(64) }],
      };
      const mismatch = {
        code: 'RESTORE_SERVER_MISMATCH',
        message: expect.stringContaining(
          kingbase ? 'KingbaseES backup schema' : 'PostgreSQL backup schema',
        ),
      };
      expect(
        await verifyBackup(archive, { target: sibling, tmpDir: root }),
      ).toMatchObject({
        ok: false,
        problems: [mismatch],
      });
      await expect(
        restoreBackup(archive, sibling, { tmpDir: root }),
      ).rejects.toMatchObject(mismatch);
      const siblingArchive = join(root, 'sibling.tgz');
      await createBackup(sibling, { output: siblingArchive, tmpDir: root });
      await expect(
        restoreBackup(siblingArchive, target, { tmpDir: root }),
      ).rejects.toMatchObject(mismatch);
      // The mismatch must be found before even connecting to the target.
      await expect(
        restoreBackup(
          siblingArchive,
          { ...target, connections: [{ ...tenant, port: 1 }] },
          { tmpDir: root },
        ),
      ).rejects.toMatchObject(mismatch);
      // A manifest naming the target must not turn a dump with no matching
      // objects into a successful, destructive empty restore.
      const mislabeled = join(root, 'mislabeled.tgz');
      const manifest = structuredClone(saved.manifest);
      const entry = manifest.connections[0]!;
      if (entry.mode !== 'dump') throw new Error('Expected dump');
      entry.server.schema = 'lab_b';
      execFileSync('tar', ['-xzf', archive, '-C', root, 'index.jsonl']);
      const packManifest = async () => {
        await writeFile(join(root, 'manifest.json'), JSON.stringify(manifest));
        execFileSync('tar', [
          '-czf',
          mislabeled,
          '-C',
          root,
          'manifest.json',
          'index.jsonl',
          dump.path,
        ]);
      };
      await packManifest();
      await expect(
        restoreBackup(
          mislabeled,
          { ...sibling, keyFingerprints: target.keyFingerprints },
          { tmpDir: root },
        ),
      ).rejects.toMatchObject({
        code: 'BACKUP_DATABASE_INTEGRITY',
        message: expect.stringContaining('declared backup schema'),
      });
      if (kingbase) {
        delete entry.server.schema;
        await packManifest();
        await expect(
          restoreBackup(mislabeled, target, { tmpDir: root }),
        ).rejects.toMatchObject({ code: 'BACKUP_INVALID_MANIFEST' });
      }
      expect(await query('SELECT content FROM "lab_*".uploads', name)).toEqual([
        { content: 'after' },
      ]);
      expect(
        await query('SELECT * FROM lab_b.private_rows ORDER BY value', name),
      ).toEqual([{ value: 'live' }, { value: 'sibling-only' }]);
      const other = new pg.Client({
        host,
        port,
        user: username,
        password,
        database: name,
      });
      try {
        await other.connect();
        await other.query('BEGIN; SELECT * FROM lab_b.private_rows');
        await assertBackupDatabasesIdle(target.connections);
        await restoreBackup(archive, target, { tmpDir: root });
        expect(
          (await other.query('SELECT * FROM lab_b.private_rows ORDER BY value'))
            .rows,
        ).toEqual([{ value: 'live' }, { value: 'sibling-only' }]);
      } finally {
        await other.end();
      }
      expect(await query('SELECT content FROM "lab_*".uploads', name)).toEqual([
        { content: 'before' },
      ]);
      await expect(
        query('SELECT * FROM "lab_*".later', name),
      ).rejects.toThrow();
      expect(await query('SELECT * FROM public.uploads', name)).toEqual([]);
    },
    60_000,
  );

  it.skipIf(!pgTest)(
    'rolls back both managed databases when restore of the second connection fails',
    async () => {
      external = name + '_external';
      await query('CREATE DATABASE ' + external);
      await query('CREATE TABLE untouched (value INT)', external);
      await query('INSERT INTO untouched VALUES (7)', external);
      const sqliteFile = join(root, 'test.sqlite');
      const sqlite = new Sqlite(sqliteFile);
      sqlite.exec(
        'CREATE TABLE test (value INTEGER); INSERT INTO test VALUES (1)',
      );
      sqlite.close();
      target.connections = [
        {
          dialect: 'sqlite',
          name: 'sqlite',
          filename: sqliteFile,
          schemaManagement: 'managed',
          readMigrations: async () => [],
          readMigrationCatalog: async () => [],
        },
        connection,
        server('external', external, 'external'),
      ];

      await query("INSERT INTO uploads VALUES (1, NULL, NULL, 'before')", name);
      const saved = await createBackup(target, {
        output: archive,
        tmpDir: root,
      });
      expect(saved.manifest.connections.map(({ mode }) => mode)).toEqual([
        'dump',
        'dump',
        'excluded',
      ]);
      await query("UPDATE uploads SET content = 'current' WHERE id = 1", name);
      await query('UPDATE untouched SET value = 8', external);
      const sqliteCurrent = new Sqlite(sqliteFile);
      sqliteCurrent.exec('UPDATE test SET value = 2');
      sqliteCurrent.close();

      const psql = kingbase ? 'ksql' : (target.tools?.psql ?? 'psql');
      const marker = shell(join(root, 'failed'));
      const failOnce = await wrapper(
        join(root, 'fail-once'),
        `${shell(psql)} "$@"\nif [ ! -e ${marker} ]; then touch ${marker}; exit 1; fi`,
      );
      target.tools = {
        ...target.tools,
        [kingbase ? 'ksql' : 'psql']: failOnce,
      };
      await expect(
        restoreBackup(archive, target, { tmpDir: root }),
      ).rejects.toMatchObject({
        details: {
          connections: [
            { name: 'sqlite', status: 'rolled-back' },
            { name: 'main', status: 'rolled-back' },
            { name: 'external', status: 'skipped' },
          ],
        },
      });
      expect(await query('SELECT content FROM uploads', name)).toEqual([
        { content: 'current' },
      ]);
      const rolledBack = new Sqlite(sqliteFile);
      expect(rolledBack.prepare('SELECT value FROM test').pluck().get()).toBe(
        2,
      );
      rolledBack.close();
      expect(await query('SELECT value FROM untouched', external)).toEqual([
        { value: 8 },
      ]);

      target.tools = { ...target.tools, [kingbase ? 'ksql' : 'psql']: psql };
      await restoreBackup(archive, target, { tmpDir: root });
      const restored = new Sqlite(sqliteFile);
      expect(restored.prepare('SELECT value FROM test').pluck().get()).toBe(1);
      restored.close();
      expect(await query('SELECT content FROM uploads', name)).toEqual([
        { content: 'before' },
      ]);
      expect(await query('SELECT value FROM untouched', external)).toEqual([
        { value: 8 },
      ]);
    },
    60_000,
  );

  it.runIf(mysqlTls)(
    'requires explicit key retrieval for a fresh MySQL account without TLS',
    async () => {
      if (connection.dialect !== 'mysql') throw new Error('Expected MySQL');
      const username = name + '_cold';
      const password = randomBytes(16).toString('hex');
      const account = `'${username}'@'%'`;
      await query(
        `CREATE USER ${account} IDENTIFIED WITH caching_sha2_password BY '${password}'`,
      );
      try {
        await query(`GRANT SELECT ON ${name}.* TO ${account}`);
        const cold = { ...connection, username, password, tls: undefined };
        await expect(assertBackupDatabasesIdle([cold])).rejects.toMatchObject({
          code: 'RESTORE_SESSION_CHECK_FAILED',
        });
        await assertBackupDatabasesIdle([
          { ...cold, allowPublicKeyRetrieval: true },
        ]);
      } finally {
        await query(`DROP USER ${account}`);
      }
    },
  );

  it('fails and cleans the entire backup when the second export is denied', async () => {
    const account = name + '_reader';
    const mysqlAccount = `'${account}'@'%'`;
    const accountPassword = 'backup-fixture';
    const sqliteFile = join(root, 'first.sqlite');
    new Sqlite(sqliteFile).close();
    await query(
      pgTest
        ? `CREATE ROLE ${account} LOGIN PASSWORD '${accountPassword}'`
        : `CREATE USER ${mysqlAccount} IDENTIFIED BY '${accountPassword}'`,
    );
    try {
      await query('CREATE TABLE private_data (value INT)', name);
      if (pgTest) {
        await query('GRANT SELECT ON uploads TO ' + account, name);
      } else {
        await query(`GRANT SELECT ON ${name}.uploads TO ${mysqlAccount}`);
        await query(`GRANT UPDATE ON ${name}.private_data TO ${mysqlAccount}`);
      }
      let firstSnapshotRead = false;
      target.connections = [
        {
          dialect: 'sqlite',
          name: 'first',
          filename: sqliteFile,
          schemaManagement: 'managed',
          async readMigrations() {
            firstSnapshotRead = true;
            return [];
          },
          readMigrationCatalog: async () => [],
        },
        {
          ...connection,
          username: account,
          password: accountPassword,
        },
      ];
      const before = (await readdir(root)).sort();
      await expect(
        createBackup(target, { output: archive, tmpDir: root }),
      ).rejects.toMatchObject({
        code: 'BACKUP_EXPORT_DENIED',
        details: { connection: 'main' },
      });
      expect(firstSnapshotRead).toBe(true);
      expect((await readdir(root)).sort()).toEqual(before);
    } finally {
      if (pgTest) {
        await query('DROP OWNED BY ' + account, name);
        await query('DROP ROLE ' + account);
      } else {
        await query(`DROP USER ${mysqlAccount}`);
      }
    }
  }, 60_000);

  it.skipIf(pgTest)(
    'fails interrupted or invalid dumps',
    async () => {
      if (connection.dialect !== 'mysql')
        throw new Error('This scenario needs a MySQL server.');
      for (const [script, code] of [
        [
          "printf 'incomplete dump'; kill -TERM $$",
          'BACKUP_CLIENT_INTERRUPTED',
        ],
        ["printf 'invalid dump'", 'BACKUP_MYSQL_INCOMPLETE'],
      ] as const) {
        const dump = await wrapper(join(root, 'failed-dump'), script);
        target.tools = {
          ...target.tools,
          ...(mariaTest ? { mariadbDump: dump } : { mysqlDump: dump }),
        };
        await expect(
          createBackup(target, { output: archive, tmpDir: root }),
        ).rejects.toMatchObject({ code });
        await expect(readFile(archive)).rejects.toMatchObject({
          code: 'ENOENT',
        });
      }
    },
    60_000,
  );
});
