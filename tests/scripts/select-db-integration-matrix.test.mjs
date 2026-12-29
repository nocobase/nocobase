import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {
  databases,
  packageSuites,
  planDbIntegration,
  selectDatabases,
  selectPackageSuites,
} from '../../scripts/select-db-integration-matrix.mjs';

const root = path.resolve(import.meta.dirname, '../..');
const script = path.join(root, 'scripts/select-db-integration-matrix.mjs');

function createRepository(t) {
  const cwd = mkdtempSync(path.join(os.tmpdir(), 'db-integration-plan-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const git = (...args) =>
    execFileSync('git', args, {
      cwd,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    }).trim();
  git('init', '--quiet');
  git('config', 'user.name', 'CI Test');
  git('config', 'user.email', 'ci-test@example.com');
  git('config', 'commit.gpgsign', 'false');
  git('config', 'core.hooksPath', '/dev/null');
  const write = (file, content = file) => {
    mkdirSync(path.dirname(path.join(cwd, file)), { recursive: true });
    writeFileSync(path.join(cwd, file), content);
  };
  const commit = () => {
    git('add', '--all');
    git('commit', '--quiet', '--allow-empty', '-m', 'Fixture');
    return git('rev-parse', 'HEAD');
  };
  return { cwd, git, write, commit };
}

test('each integration package is represented in the matrix', () => {
  const libraryRoot = path.join(root, 'packages/libs');
  const dialects = readdirSync(libraryRoot)
    .filter((name) => name.startsWith('db-'))
    .filter(
      (name) =>
        JSON.parse(
          readFileSync(path.join(libraryRoot, name, 'package.json'), 'utf8'),
        ).scripts?.['test:integration'],
    )
    .map((name) => name.slice(3));
  assert.deepEqual([...databases].sort(), dialects.sort());
});

test('a dialect change selects only that dialect, including package configuration and tests', () => {
  for (const database of databases) {
    for (const file of [
      'src/index.ts',
      'tests/integration/core-suite.test.ts',
      'scripts/test-integration.ts',
      'package.json',
      'README.md',
    ]) {
      assert.deepEqual(
        selectDatabases([`packages/libs/db-${database}/${file}`]),
        [database],
      );
    }
  }
});

test('multiple dialects are deduplicated in matrix order', () => {
  assert.deepEqual(
    selectDatabases([
      'packages/libs/db-mysql/src/index.ts',
      'packages/libs/db-postgres/package.json',
      'packages/libs/db-mysql/tests/unit.test.ts',
    ]),
    ['postgres', 'mysql'],
  );
});

test('shared database code and dependency or CI inputs select every database', () => {
  for (const file of [
    'packages/libs/db/src/index.ts',
    'packages/libs/db/tests/unit.test.ts',
    'packages/libs/db-testkit/tests/integration/query.test.ts',
    'packages/libs/db-testkit/src/integration-runner.ts',
    'packages/libs/db-testing/src/database.ts',
    'packages/libs/service-provider/src/index.ts',
    'packages/libs/repository-input/src/index.ts',
    'packages/tools/dev-config/src/vitest/node.ts',
    'package.json',
    'pnpm-lock.yaml',
    'pnpm-workspace.yaml',
    '.npmrc',
    '.pnpmfile.cjs',
    'pnpmfile.cjs',
    'patches/knex.patch',
    'scripts/select-db-integration-matrix.mjs',
    'tests/scripts/select-db-integration-matrix.test.mjs',
  ]) {
    assert.deepEqual(selectDatabases([file]), databases, file);
  }
});

test('unrelated paths and empty changes skip the matrix', () => {
  assert.deepEqual(selectDatabases([]), []);
  assert.deepEqual(
    selectDatabases([
      'docs/db.md',
      'AGENTS.md',
      'packages/app/app-client/src/index.ts',
      'packages/libs/db-postgres-extra/src/index.ts',
      '.github/workflows/v3-release.yml',
    ]),
    [],
  );
});

const claimConcurrency = {
  dialect: 'postgres',
  filter: '@nocobase/app-plugin-agents',
  tests:
    'tests/claim-concurrency.test.ts tests/active-input.test.ts tests/run-revision-migration.test.ts',
};

const chatRolesRace = {
  dialect: 'postgres',
  filter: '@nocobase/app-plugin-agents',
  tests: 'tests/chat-roles-race.test.ts',
};

const servicesRace = {
  dialect: 'postgres',
  filter: '@nocobase/app-plugin-agents',
  tests: 'tests/services-race.test.ts',
};

const pricesRace = {
  dialect: 'postgres',
  filter: '@nocobase/app-plugin-agents',
  tests: 'tests/prices-race.test.ts',
};

const claimPagination = {
  dialect: 'postgres',
  filter: '@nocobase/app-plugin-agents',
  tests: 'tests/claim-pagination.test.ts',
};

test('a guarded package path selects its dialect suite, and nothing else does', () => {
  for (const file of [
    'packages/plugins/app-plugin-agents/server/core/runs/comment-consent.ts',
    'packages/plugins/app-plugin-agents/tests/claim-concurrency.test.ts',
    'packages/plugins/app-plugin-agents/database/migrations/202610260001_ag_run_revision.ts',
  ]) {
    assert.deepEqual(selectPackageSuites([file]), [claimConcurrency], file);
    assert.deepEqual(selectDatabases([file]), [], file);
  }
  assert.deepEqual(
    selectPackageSuites([
      'packages/plugins/app-plugin-agents/server/core/runs/claim.ts',
    ]),
    [claimConcurrency, claimPagination],
  );
  for (const file of [
    'packages/plugins/app-plugin-agents/client/index.ts',
    'packages/libs/db-postgres/src/index.ts',
  ])
    assert.deepEqual(selectPackageSuites([file]), [], file);
});

test('the team default and chat role saves select their PostgreSQL lock race', () => {
  assert.deepEqual(
    selectPackageSuites([
      'packages/plugins/app-plugin-agents/server/core/agents/agent.store.ts',
    ]),
    [claimConcurrency, chatRolesRace],
  );
  for (const file of [
    'packages/plugins/app-plugin-agents/server/core/conversations/chat-settings.ts',
    'packages/plugins/app-plugin-agents/server/core/agents/agent.service.ts',
    'packages/plugins/app-plugin-agents/tests/chat-roles-race.test.ts',
  ]) {
    assert.deepEqual(selectPackageSuites([file]), [chatRolesRace], file);
    assert.deepEqual(selectDatabases([file]), [], file);
  }
});

test('model service updates select their PostgreSQL lock race', () => {
  for (const file of [
    'packages/plugins/app-plugin-agents/server/online/services.ts',
    'packages/plugins/app-plugin-agents/tests/services-race.test.ts',
  ]) {
    assert.deepEqual(selectPackageSuites([file]), [servicesRace], file);
    assert.deepEqual(selectDatabases([file]), [], file);
  }
});

test('price changes select their PostgreSQL revision race', () => {
  for (const file of [
    'packages/plugins/app-plugin-agents/server/core/reports/prices.ts',
    'packages/plugins/app-plugin-agents/tests/prices-race.test.ts',
  ]) {
    assert.deepEqual(selectPackageSuites([file]), [pricesRace], file);
    assert.deepEqual(selectDatabases([file]), [], file);
  }
});

const configStoreRace = {
  dialect: 'postgres',
  filter: '@nocobase/app-plugin-config',
  tests: 'tests/server/store-concurrency.test.ts',
};

test('configuration store writes and migrations select their PostgreSQL lock race', () => {
  for (const file of [
    'packages/plugins/app-plugin-config/server/migration.ts',
    'packages/plugins/app-plugin-config/server/store.ts',
    'packages/plugins/app-plugin-config/tests/server/store-concurrency.test.ts',
  ]) {
    assert.deepEqual(selectPackageSuites([file]), [configStoreRace], file);
    assert.deepEqual(selectDatabases([file]), [], file);
  }
  assert.deepEqual(
    selectPackageSuites(['packages/plugins/app-plugin-config/server/sync.ts']),
    [],
  );
});

test('claim pagination changes select the PostgreSQL boundary and competition suite', () => {
  for (const file of [
    'packages/plugins/app-plugin-agents/server/core/runs/claim.ts',
    'packages/plugins/app-plugin-agents/server/routes/runners/runner.ts',
    'packages/plugins/app-plugin-agents/tests/claim-pagination.test.ts',
  ]) {
    assert.deepEqual(
      selectPackageSuites([file]).filter(
        (suite) => suite.tests === claimPagination.tests,
      ),
      [claimPagination],
      file,
    );
    assert.deepEqual(selectDatabases([file]), []);
  }
  for (const file of [
    'packages/plugins/app-plugin-agents/server/core/agents/agent.service.ts',
    'packages/plugins/app-plugin-agents/client/index.ts',
  ]) {
    assert.ok(!selectPackageSuites([file]).includes(claimPagination), file);
  }
});

const replacementRace = ['postgres', 'mysql'].map((dialect) => ({
  dialect,
  filter: '@nocobase/app-plugin-agents',
  tests: 'tests/quota-replacement-race.test.ts',
}));

test('run replacement changes select the REPEATABLE READ interleaving on both server dialects', () => {
  assert.deepEqual(
    selectPackageSuites([
      'packages/plugins/app-plugin-agents/server/core/runs/run.service.ts',
    ]),
    [claimConcurrency, ...replacementRace],
  );
  assert.deepEqual(
    selectPackageSuites([
      'packages/plugins/app-plugin-agents/tests/quota-replacement-race.test.ts',
    ]),
    replacementRace,
  );
});

const receiptConcurrency = ['postgres', 'mysql'].map((dialect) => ({
  dialect,
  filter: '@nocobase/app-server',
  tests: 'tests/idempotency.test.ts',
}));

test('receipt writes select PostgreSQL and MySQL concurrency checks without charging client-only changes', () => {
  for (const file of [
    'packages/app/app-server/src/router/idempotency.ts',
    'packages/app/app-server/src/router/repository-routes.ts',
    'packages/app/app-server/tests/idempotency.test.ts',
    'packages/templates/app-template-default/database/main/migrations/202611020002_create_mutation_receipts.ts',
  ])
    assert.deepEqual(selectPackageSuites([file]), receiptConcurrency, file);
  assert.deepEqual(
    selectPackageSuites(['packages/app/app-client/src/submission.ts']),
    [],
  );
});

const ldapLinkRace = ['postgres', 'mysql'].map((dialect) => ({
  dialect,
  filter: '@nocobase/app-plugin-auth-ldap',
  tests: 'tests/server/sign-in.test.ts',
}));

test('LDAP account linking selects its row-lock race on both server dialects', () => {
  for (const file of [
    'packages/plugins/app-plugin-auth-ldap/server/users.ts',
    'packages/plugins/app-plugin-auth-ldap/server/service.ts',
    'packages/plugins/app-plugin-auth-ldap/server/providers/auth-ldap.ts',
    'packages/plugins/app-plugin-authentication/server/user-administration.ts',
    'packages/plugins/app-plugin-authentication/server/auth-transaction.ts',
    'packages/plugins/app-plugin-auth-ldap/tests/server/sign-in.test.ts',
    'packages/plugins/app-plugin-auth-ldap/tests/helpers/app.ts',
    'packages/plugins/app-plugin-auth-ldap/tests/helpers/fake-directory.ts',
  ])
    assert.deepEqual(
      // The authentication plugin's own suites may guard a file too.
      selectPackageSuites([file]).filter(
        (suite) => suite.filter === '@nocobase/app-plugin-auth-ldap',
      ),
      ldapLinkRace,
      file,
    );
  assert.deepEqual(
    selectPackageSuites([
      'packages/plugins/app-plugin-auth-ldap/client/index.ts',
    ]),
    [],
  );
});

const authTransaction = ['postgres', 'mysql'].map((dialect) => ({
  dialect,
  filter: '@nocobase/app-plugin-authentication',
  tests: 'server/tests/integration/auth-transaction-connection.test.ts',
}));

test('Auth.withTransaction() selects its own suite and the LDAP linking race on both server dialects', () => {
  assert.deepEqual(
    selectPackageSuites([
      'packages/plugins/app-plugin-authentication/server/auth-transaction.ts',
    ]),
    [...authTransaction, ...ldapLinkRace],
  );
  for (const file of [
    'packages/plugins/app-plugin-authentication/server/auth.ts',
    'packages/plugins/app-plugin-authentication/server/better-auth/database-adapter.ts',
  ])
    assert.deepEqual(selectPackageSuites([file]), authTransaction, file);
  assert.deepEqual(
    selectPackageSuites([
      'packages/plugins/app-plugin-authentication/client/index.ts',
    ]),
    [],
  );
});

test('every package suite names tests that exist', () => {
  for (const suite of packageSuites) {
    const packageName = suite.filter.replace('@nocobase/', '');
    const directory = [
      'plugins',
      'app',
      'libs',
      'examples',
      'tools',
      'templates',
    ]
      .map((section) => path.join(root, 'packages', section, packageName))
      .find((candidate) => existsSync(path.join(candidate, 'package.json')));
    assert.ok(directory, `Cannot find ${suite.filter}`);
    for (const file of suite.tests)
      assert.ok(
        readdirSync(path.dirname(path.join(directory, file))).includes(
          path.basename(file),
        ),
        file,
      );
    assert.ok(databases.includes(suite.dialect), suite.dialect);
  }
});

test('git selection covers additions, deletion, renames in and out, and unusual filenames', (t) => {
  const repo = createRepository(t);
  repo.write('packages/libs/db-mysql/delete.ts');
  repo.write('packages/libs/db-postgres/move-out.ts');
  repo.write('docs/move-in.ts');
  const baseSha = repo.commit();
  rmSync(path.join(repo.cwd, 'packages/libs/db-mysql/delete.ts'));
  renameSync(
    path.join(repo.cwd, 'packages/libs/db-postgres/move-out.ts'),
    path.join(repo.cwd, 'docs/moved-out.ts'),
  );
  repo.write('packages/libs/db-mssql/placeholder.ts');
  renameSync(
    path.join(repo.cwd, 'docs/move-in.ts'),
    path.join(repo.cwd, 'packages/libs/db-mssql/moved-in.ts'),
  );
  repo.write('packages/libs/db-sqlite/空 格\nfile.ts');
  const headSha = repo.commit();
  assert.deepEqual(planDbIntegration({ ...repo, baseSha, headSha }).databases, [
    'sqlite',
    'postgres',
    'mysql',
    'mssql',
  ]);
});

test('push selection includes the entire pushed range, not just the final commit', (t) => {
  const repo = createRepository(t);
  const baseSha = repo.commit();
  repo.write('packages/libs/db-oracle/src/index.ts');
  repo.commit();
  repo.write('docs/update.md');
  const headSha = repo.commit();
  assert.deepEqual(planDbIntegration({ ...repo, baseSha, headSha }).databases, [
    'oracle',
  ]);
  assert.deepEqual(
    planDbIntegration({ ...repo, baseSha: headSha, headSha }).databases,
    [],
  );
});

test('PR selection excludes target-branch changes already present in the base', (t) => {
  const repo = createRepository(t);
  const initial = repo.commit();
  repo.git('checkout', '-b', 'feature');
  repo.write('packages/libs/db-postgres/src/index.ts');
  repo.commit();
  repo.git('checkout', '-b', 'target', initial);
  repo.write('packages/libs/db/src/index.ts');
  const baseSha = repo.commit();
  repo.git('merge', '--no-ff', 'feature', '-m', 'PR merge');
  const headSha = repo.git('rev-parse', 'HEAD');
  assert.deepEqual(planDbIntegration({ ...repo, baseSha, headSha }).databases, [
    'postgres',
  ]);
});

const notificationMigrations = ['notification', 'notification-in-app'].map(
  (plugin) => ({
    dialect: 'mssql',
    filter: `@nocobase/app-plugin-${plugin}`,
    tests:
      plugin === 'notification'
        ? 'tests/migration-dialects.test.ts'
        : 'tests/migration.test.ts',
  }),
);

test('notification timestamp migrations select their SQL Server suites', () => {
  for (const suite of notificationMigrations) {
    const plugin = suite.filter.split('/')[1];
    assert.deepEqual(
      selectPackageSuites([
        `packages/plugins/${plugin}/database/migrations/change.ts`,
      ]),
      [suite],
    );
  }
});

const approvalMigrations = ['postgres', 'mysql', 'oracle', 'mssql'].map(
  (dialect) => ({
    dialect,
    filter: '@nocobase/app-plugin-approvals',
    tests: 'tests/database/migrations.test.ts',
  }),
);

test('approval migrations select the server databases without selecting client changes', () => {
  const plugin = 'packages/plugins/app-plugin-approvals/';
  assert.deepEqual(
    selectPackageSuites([plugin + 'database/migrations/create.ts']),
    approvalMigrations,
  );
  assert.deepEqual(selectPackageSuites([plugin + 'client/index.ts']), []);
});

const passkeyMigrations = ['postgres', 'mysql', 'oracle', 'mssql'].map(
  (dialect) => ({
    dialect,
    filter: '@nocobase/app-plugin-auth-passkey',
    tests: 'tests/migration.test.ts',
  }),
);

test('passkey migrations select the server databases without selecting client changes', () => {
  const plugin = 'packages/plugins/app-plugin-auth-passkey/';
  assert.deepEqual(
    selectPackageSuites([plugin + 'database/migrations/create.ts']),
    passkeyMigrations,
  );
  assert.deepEqual(selectPackageSuites([plugin + 'client/index.ts']), []);
});

const userSyncMigrations = ['postgres', 'mysql', 'oracle', 'mssql'].map(
  (dialect) => ({
    dialect,
    filter: '@nocobase/app-plugin-user-sync',
    tests: 'tests/database/migrations.test.ts',
  }),
);

test('user sync migrations select the server databases without selecting client changes', () => {
  const plugin = 'packages/plugins/app-plugin-user-sync/';
  assert.deepEqual(
    selectPackageSuites([plugin + 'database/migrations/create.ts']),
    userSyncMigrations,
  );
  assert.deepEqual(selectPackageSuites([plugin + 'client/index.ts']), []);
});

const serverBackups = ['postgres', 'mysql'].map((dialect) => ({
  dialect,
  filter: '@nocobase/backup',
  tests: 'tests/integration/server-roundtrip.test.ts',
}));

test('backup library changes select its two native client suites', () => {
  assert.deepEqual(
    selectPackageSuites(['packages/libs/backup/src/backup.ts']),
    serverBackups,
  );
});

test('missing or unavailable comparison commits conservatively select every database', (t) => {
  const repo = createRepository(t);
  const headSha = repo.commit();
  for (const baseSha of [undefined, '', '0'.repeat(40), 'f'.repeat(40)]) {
    const plan = planDbIntegration({ ...repo, baseSha, headSha });
    assert.deepEqual(plan.databases, databases);
    assert.deepEqual(plan.suites, [
      ...notificationMigrations,
      ...approvalMigrations,
      ...passkeyMigrations,
      ...userSyncMigrations,
      ...serverBackups,
      ...receiptConcurrency,
      ...authTransaction,
      ...ldapLinkRace,
      claimConcurrency,
      chatRolesRace,
      servicesRace,
      pricesRace,
      claimPagination,
      configStoreRace,
      ...replacementRace,
    ]);
  }
  assert.deepEqual(
    planDbIntegration({ ...repo, baseSha: headSha }).databases,
    databases,
  );
});

test('the CLI publishes matrix outputs for selected and skipped runs', (t) => {
  const repo = createRepository(t);
  const baseSha = repo.commit();
  repo.write('packages/libs/db-mssql/src/index.ts');
  const headSha = repo.commit();
  const output = path.join(repo.cwd, 'github-output');
  for (const [base, expected] of [
    [baseSha, 'databases=["mssql"]\nshould_run=true\nsuites=[]\n'],
    [headSha, 'databases=[]\nshould_run=false\nsuites=[]\n'],
  ]) {
    writeFileSync(output, '');
    execFileSync(process.execPath, [script], {
      cwd: repo.cwd,
      env: {
        ...process.env,
        BASE_SHA: base,
        HEAD_SHA: headSha,
        GITHUB_OUTPUT: output,
      },
    });
    assert.equal(readFileSync(output, 'utf8'), expected);
  }
});
