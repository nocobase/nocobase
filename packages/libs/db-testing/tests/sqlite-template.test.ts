import { execFile } from 'node:child_process';
import { once } from 'node:events';
import {
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  rm,
  utimes,
  writeFile,
} from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { Worker } from 'node:worker_threads';
import { InMemoryCollectionMetadataStore } from '@nocobase/db';
import type {
  TestDatabaseEnvironment,
  TestDatabaseProvisioner,
} from '@nocobase/db/testing';
import { resolve } from 'import-meta-resolve';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  createTestDatabase,
  inspectCollection,
  loadTestDatabaseProvisioner,
} from '../src/index.js';
import { migrations } from './fixtures/sources.js';
import { sqliteTemplateKey } from '../src/template-cache.js';

const exec = promisify(execFile);

describe('SQLite template cache', () => {
  let directory: string;
  let env: TestDatabaseEnvironment;

  beforeEach(async () => {
    directory = await mkdtemp(path.join(tmpdir(), 'nocobase-template-test-'));
    env = {
      NOCOBASE_TEST_DB_DIALECT: 'sqlite',
      NOCOBASE_TEST_DB_SQLITE_DIRECTORY: directory,
    };
  });

  afterEach(() => rm(directory, { force: true, recursive: true }));

  it('builds once for concurrent callers and isolates their writes', async () => {
    const source = await makeMigration(directory, 'initialRows');
    const options = { env, migrations: [source], template: true };
    const copies = await Promise.all(
      Array.from({ length: 4 }, () => createTestDatabase(options)),
    );
    try {
      await Promise.all(
        copies.map(async ({ connection }, index) => {
          const rows = connection.repository('initialRows');
          await rows.createOne({ values: { id: String(index) } });
          expect(await rows.findMany()).toEqual([{ id: String(index) }]);
        }),
      );
      expect(await readFile(path.join(directory, 'builds'), 'utf8')).toBe(
        'build\n',
      );
    } finally {
      await Promise.all(copies.map((database) => database.destroy()));
    }
  });

  it.each(['forks', 'threads'])(
    'shares one template across isolated test files in the %s pool',
    async (pool) => {
      const cli = fileURLToPath(
        new URL(
          './vitest.mjs',
          resolve('vitest/package.json', import.meta.url),
        ),
      );
      await exec(
        process.execPath,
        [
          cli,
          'run',
          `--pool=${pool}`,
          '--config',
          'tests/fixtures/template-worker/vitest.config.ts',
        ],
        {
          env: { ...process.env, ...env },
          cwd: path.resolve(import.meta.dirname, '..'),
        },
      );
      const [builds, first, second] = await Promise.all(
        ['builds', 'first', 'second'].map((file) =>
          readFile(path.join(directory, file), 'utf8'),
        ),
      );
      expect(first).not.toBe(second);
      expect([first, second]).toContain(builds?.trim());
    },
    30_000,
  );

  it('builds a new template when a migration changes in the same directory', async () => {
    const source = await makeMigration(directory, 'initialRows');
    const options = { env, migrations: [source], template: true };
    const first = await createTestDatabase(options);
    try {
      await makeMigration(directory, 'updatedRows');
      const second = await createTestDatabase(options);
      try {
        await expect(
          inspectCollection(second.connection, 'updatedRows'),
        ).resolves.toBeDefined();
        await expect(
          inspectCollection(second.connection, 'initialRows'),
        ).resolves.toBeUndefined();
        await expect(
          inspectCollection(first.connection, 'initialRows'),
        ).resolves.toBeDefined();
      } finally {
        await second.destroy();
      }
    } finally {
      await first.destroy();
    }
  });

  it('falls back before the hook timeout after a lock holder is terminated', async () => {
    const source = await makeMigration(directory, 'initialRows');
    const options = { env, migrations: [source], template: true };
    // Initialize the run's cache with a different template so the worker can use the same owner.
    const anchor = await createTestDatabase({ env, template: true });
    await anchor.destroy();
    const [owner] = await readdir(path.join(directory, '.templates'));
    const cache = {
      env,
      owner,
      key: await sqliteTemplateKey(['main'], [source], []),
      module: new URL('../src/template-cache.ts', import.meta.url).href,
    };
    const worker = new Worker(
      `
        const { parentPort, workerData } = require('node:worker_threads');
        import(workerData.module).then(({ sharedSqliteTemplate }) =>
          sharedSqliteTemplate(workerData.env, workerData.owner, workerData.key, () => {
            parentPort.postMessage('building');
            return new Promise((resolve) => parentPort.once('message', resolve));
          }),
        ).catch((error) => { throw error; });
      `,
      { eval: true, workerData: cache, execArgv: [] },
    );
    try {
      await expect(once(worker, 'message')).resolves.toEqual(['building']);
    } finally {
      await worker.terminate();
    }

    const started = performance.now();
    for (let index = 0; index < 2; index += 1) {
      const database = await createTestDatabase(options);
      try {
        await expect(
          inspectCollection(database.connection, 'initialRows'),
        ).resolves.toBeDefined();
      } finally {
        await database.destroy();
      }
    }
    expect(performance.now() - started).toBeLessThan(15_000);
    expect(await readFile(path.join(directory, 'builds'), 'utf8')).toBe(
      'build\nbuild\n',
    );
  });

  it('clears a failed build and retries the same template', async () => {
    const source = await makeMigration(directory, 'initialRows');
    const failure = path.join(directory, 'fail');
    await writeFile(failure, '');
    const options = { env, migrations: [source], template: true };
    await expect(createTestDatabase(options)).rejects.toThrow(
      /template fixture failure/,
    );
    expect(
      (await readdir(directory)).filter((file) => file.endsWith('.sqlite')),
    ).toEqual([]);
    await rm(failure);
    const database = await createTestDatabase(options);
    try {
      await expect(
        inspectCollection(database.connection, 'initialRows'),
      ).resolves.toBeDefined();
      expect(await readFile(path.join(directory, 'builds'), 'utf8')).toBe(
        'build\nbuild\n',
      );
    } finally {
      await database.destroy();
    }
  });

  it('migrates separately when the provisioner cannot clone', async () => {
    const real = await loadTestDatabaseProvisioner('sqlite');
    const provisioner: TestDatabaseProvisioner = {
      dialect: 'postgres',
      capabilities: real.capabilities,
      provision: real.provision,
    };
    const source = await makeMigration(directory, 'initialRows');
    for (let index = 0; index < 2; index += 1) {
      const database = await createTestDatabase({
        env,
        migrations: [source],
        provisioner,
        template: true,
      });
      try {
        await expect(
          inspectCollection(database.connection, 'initialRows'),
        ).resolves.toBeDefined();
      } finally {
        await database.destroy();
      }
    }
    expect(await readFile(path.join(directory, 'builds'), 'utf8')).toBe(
      'build\nbuild\n',
    );
  });

  it('migrates each custom metadata store and bypasses template cloning', async () => {
    const real = await loadTestDatabaseProvisioner('sqlite');
    const provisioner: TestDatabaseProvisioner = {
      ...real,
      clone: () => Promise.reject(new Error('unexpected template clone')),
    };
    for (let index = 0; index < 2; index += 1) {
      const metadataStore = new InMemoryCollectionMetadataStore();
      const database = await createTestDatabase({
        env,
        migrations,
        metadataStore,
        provisioner,
        template: true,
      });
      try {
        await expect(
          metadataStore.get('libraryAuthors'),
        ).resolves.toBeDefined();
      } finally {
        await database.destroy();
      }
    }
  });
});

async function makeMigration(directory: string, table: string) {
  const source = {
    packageName: 'template-mutation',
    directory: path.join(directory, 'migrations'),
  };
  await mkdir(source.directory, { recursive: true });
  const name = '202601010001_template_mutation';
  const file = path.join(source.directory, name + '.mjs');
  await writeFile(
    file,
    `
import { appendFile, stat } from 'node:fs/promises';
import { defineMigration } from ${JSON.stringify(resolve('@nocobase/db', import.meta.url))};
export default defineMigration({
  name: '${name}',
  async up({ builder }) {
    await appendFile(${JSON.stringify(path.join(directory, 'builds'))}, 'build\\n');
    await builder.createCollection('${table}', (collection) => {
      collection.string('id', { primaryKey: true, nullable: false });
    });
    if (await stat(${JSON.stringify(path.join(directory, 'fail'))}).then(() => true, () => false)) {
      throw new Error('template fixture failure');
    }
  },
  async down({ builder }) {
    await builder.dropCollection('${table}');
  },
});
`,
  );
  // Use distinct mtimes without sleeping: the task loader reloads modules by mtime.
  const modified = table === 'initialRows' ? 100 : 200;
  await utimes(file, modified, modified);
  return source;
}
