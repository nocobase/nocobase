import { execFileSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';

export const databases = ['sqlite', 'postgres', 'mysql', 'oracle', 'mssql'];

// Keep whole packages covered, including their tests, manifests, and local configuration.
const sharedDirectories = [
  'packages/libs/db/',
  'packages/libs/db-testkit/',
  'packages/libs/db-testing/',
  'packages/libs/service-provider/',
  'packages/libs/repository-input/',
  'packages/tools/dev-config/',
  'patches/',
];

const sharedFiles = new Set([
  'package.json',
  'pnpm-lock.yaml',
  'pnpm-workspace.yaml',
  '.npmrc',
  '.pnpmfile.cjs',
  'pnpmfile.cjs',
  'scripts/select-db-integration-matrix.mjs',
  'tests/scripts/select-db-integration-matrix.test.mjs',
]);

// Package tests whose subject is dialect-specific behavior, such as row locks, lock waits and indexed column changes. The
// matrix above runs the dialect packages' own suites; these run a package's named tests on that dialect through
// `pnpm test:db`, in the Database tests workflow, when a path they guard changes.
export const packageSuites = [
  ...[
    ['app-plugin-notification', 'tests/migration-dialects.test.ts'],
    ['app-plugin-notification-in-app', 'tests/migration.test.ts'],
  ].map(([plugin, test]) => ({
    paths: [
      `packages/plugins/${plugin}/database/migrations/`,
      `packages/plugins/${plugin}/${test}`,
    ],
    dialect: 'mssql',
    filter: `@nocobase/${plugin}`,
    tests: [test],
  })),
  ...['postgres', 'mysql', 'oracle', 'mssql'].map((dialect) => ({
    paths: [
      'packages/plugins/app-plugin-approvals/database/',
      'packages/plugins/app-plugin-approvals/tests/database/migrations.test.ts',
      'packages/plugins/app-plugin-approvals/shared/names.ts',
    ],
    dialect,
    filter: '@nocobase/app-plugin-approvals',
    tests: ['tests/database/migrations.test.ts'],
  })),
  ...['postgres', 'mysql', 'oracle', 'mssql'].map((dialect) => ({
    // A credential ID is longer than some dialects index, and its counter does not fit a signed integer column.
    paths: [
      'packages/plugins/app-plugin-auth-passkey/database/',
      'packages/plugins/app-plugin-auth-passkey/tests/migration.test.ts',
    ],
    dialect,
    filter: '@nocobase/app-plugin-auth-passkey',
    tests: ['tests/migration.test.ts'],
  })),
  ...['postgres', 'mysql', 'mssql'].map((dialect) => ({
    // One unfinished sync and one owner per account, both through a unique index that allows any number of nulls. Not on Oracle, whose
    // driver binds no JSON value as large as the plan of a sync.
    paths: [
      'packages/plugins/app-plugin-user-sync/database/',
      'packages/plugins/app-plugin-user-sync/tests/database/migrations.test.ts',
    ],
    dialect,
    filter: '@nocobase/app-plugin-user-sync',
    tests: ['tests/database/migrations.test.ts'],
  })),
  ...['postgres', 'mysql'].map((dialect) => ({
    paths: ['packages/libs/backup/'],
    dialect,
    filter: '@nocobase/backup',
    tests: ['tests/integration/server-roundtrip.test.ts'],
  })),

  ...['postgres', 'mysql'].map((dialect) => ({
    // A losing receipt claim must roll back before reading the committed winner on each server dialect.
    paths: [
      'packages/app/app-server/src/router/idempotency.ts',
      'packages/app/app-server/src/router/repository-routes.ts',
      'packages/app/app-server/tests/idempotency.test.ts',
      'packages/templates/app-template-default/database/main/migrations/202611020002_create_mutation_receipts.ts',
    ],
    dialect,
    filter: '@nocobase/app-server',
    tests: ['tests/idempotency.test.ts'],
  })),

  ...['postgres', 'mysql'].map((dialect) => ({
    // Auth.withTransaction() writes through the caller's transaction, and a user row it locks holds a second
    // transaction locking that user until the first ends.
    paths: [
      'packages/plugins/app-plugin-authentication/server/auth.ts',
      'packages/plugins/app-plugin-authentication/server/auth-transaction.ts',
      'packages/plugins/app-plugin-authentication/server/user-administration.ts',
      'packages/plugins/app-plugin-authentication/server/better-auth/',
      'packages/plugins/app-plugin-authentication/server/tests/integration/auth-transaction-connection.test.ts',
    ],
    dialect,
    filter: '@nocobase/app-plugin-authentication',
    tests: ['server/tests/integration/auth-transaction-connection.test.ts'],
  })),

  ...['postgres', 'mysql'].map((dialect) => ({
    // Two directory users linking one local user at once: the user row lock must let exactly one commit.
    paths: [
      'packages/plugins/app-plugin-auth-ldap/server/users.ts',
      'packages/plugins/app-plugin-auth-ldap/server/service.ts',
      'packages/plugins/app-plugin-auth-ldap/server/providers/auth-ldap.ts',
      'packages/plugins/app-plugin-authentication/server/auth-transaction.ts',
      'packages/plugins/app-plugin-authentication/server/user-administration.ts',
      'packages/plugins/app-plugin-auth-ldap/tests/server/sign-in.test.ts',
      'packages/plugins/app-plugin-auth-ldap/tests/helpers/app.ts',
      'packages/plugins/app-plugin-auth-ldap/tests/helpers/fake-directory.ts',
    ],
    dialect,
    filter: '@nocobase/app-plugin-auth-ldap',
    tests: ['tests/server/sign-in.test.ts'],
  })),
  {
    // Claims, consent decisions and the sweeper must not lock or write per queued candidate; see the test's header.
    paths: [
      'packages/plugins/app-plugin-agents/server/core/runs/',
      'packages/plugins/app-plugin-agents/server/core/agents/agent.store.ts',
      'packages/plugins/app-plugin-agents/tests/claim-concurrency.test.ts',
      'packages/plugins/app-plugin-agents/tests/active-input.test.ts',
      'packages/plugins/app-plugin-agents/database/migrations/202610260001_ag_run_revision.ts',
      'packages/plugins/app-plugin-agents/tests/harness.ts',
    ],
    dialect: 'postgres',
    filter: '@nocobase/app-plugin-agents',
    tests: [
      'tests/claim-concurrency.test.ts',
      'tests/active-input.test.ts',
      'tests/run-revision-migration.test.ts',
    ],
  },
  {
    // Making an agent the team default and limiting who may chat with it lock the same agent row, so concurrent saves
    // never leave a limited team default.
    paths: [
      'packages/plugins/app-plugin-agents/server/core/conversations/chat-settings.ts',
      'packages/plugins/app-plugin-agents/server/core/agents/agent.service.ts',
      'packages/plugins/app-plugin-agents/server/core/agents/agent.store.ts',
      'packages/plugins/app-plugin-agents/tests/chat-roles-race.test.ts',
    ],
    dialect: 'postgres',
    filter: '@nocobase/app-plugin-agents',
    tests: ['tests/chat-roles-race.test.ts'],
  },
  {
    // Adding models to one model service at the same moment locks its row before reading, so neither drops the other's.
    paths: [
      'packages/plugins/app-plugin-agents/server/online/services.ts',
      'packages/plugins/app-plugin-agents/tests/services-race.test.ts',
    ],
    dialect: 'postgres',
    filter: '@nocobase/app-plugin-agents',
    tests: ['tests/services-race.test.ts'],
  },
  {
    // Saving prices locks the price table's row before reading it, so two concurrent saves from one revision never
    // both succeed and drop each other's price.
    paths: [
      'packages/plugins/app-plugin-agents/server/core/reports/prices.ts',
      'packages/plugins/app-plugin-agents/tests/prices-race.test.ts',
    ],
    dialect: 'postgres',
    filter: '@nocobase/app-plugin-agents',
    tests: ['tests/prices-race.test.ts'],
  },
  {
    // Candidate pagination must preserve cursor order and avoid duplicate claims on PostgreSQL.
    paths: [
      'packages/plugins/app-plugin-agents/server/core/runs/claim.ts',
      'packages/plugins/app-plugin-agents/server/routes/runners/runner.ts',
      'packages/plugins/app-plugin-agents/tests/claim-pagination.test.ts',
    ],
    dialect: 'postgres',
    filter: '@nocobase/app-plugin-agents',
    tests: ['tests/claim-pagination.test.ts'],
  },
  {
    // A configuration store migration locks the store revision before reading the entry it moves, as a store write
    // does, so a value another instance saves meanwhile is moved or refused, never deleted.
    paths: [
      'packages/plugins/app-plugin-config/server/migration.ts',
      'packages/plugins/app-plugin-config/server/store.ts',
      'packages/plugins/app-plugin-config/tests/server/store-concurrency.test.ts',
    ],
    dialect: 'postgres',
    filter: '@nocobase/app-plugin-config',
    tests: ['tests/server/store-concurrency.test.ts'],
  },
  ...['postgres', 'mysql'].map((dialect) => ({
    // A replacement that read an older REPEATABLE READ snapshot before the agent lock must not also take a retried run.
    paths: [
      'packages/plugins/app-plugin-agents/server/core/runs/run.service.ts',
      'packages/plugins/app-plugin-agents/tests/quota-replacement-race.test.ts',
    ],
    dialect,
    filter: '@nocobase/app-plugin-agents',
    tests: ['tests/quota-replacement-race.test.ts'],
  })),
];

const suiteOf = ({ dialect, filter, tests }) => ({
  dialect,
  filter,
  tests: tests.join(' '),
});

export function selectPackageSuites(changedPaths) {
  return packageSuites
    .filter((suite) =>
      changedPaths.some((file) =>
        suite.paths.some((guarded) =>
          guarded.endsWith('/') ? file.startsWith(guarded) : file === guarded,
        ),
      ),
    )
    .map(suiteOf);
}

export function selectDatabases(changedPaths) {
  const selected = new Set();
  for (const file of changedPaths) {
    if (
      sharedFiles.has(file) ||
      sharedDirectories.some((directory) => file.startsWith(directory))
    ) {
      return [...databases];
    }
    for (const database of databases) {
      if (file.startsWith(`packages/libs/db-${database}/`)) {
        selected.add(database);
      }
    }
  }
  return databases.filter((database) => selected.has(database));
}

export function planDbIntegration({ baseSha, headSha, cwd = process.cwd() }) {
  const git = (args) =>
    execFileSync('git', args, {
      cwd,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
      maxBuffer: 16 * 1024 * 1024,
    });

  // A new branch, unavailable history, or an event without a base must never skip coverage.
  if (!baseSha || /^0+$/.test(baseSha) || !headSha) {
    return {
      databases: [...databases],
      suites: packageSuites.map(suiteOf),
      reason: 'No comparison range; running every database.',
    };
  }

  let base;
  let head;
  try {
    base = git([
      'rev-parse',
      '--verify',
      '--end-of-options',
      `${baseSha}^{commit}`,
    ]).trim();
    head = git([
      'rev-parse',
      '--verify',
      '--end-of-options',
      `${headSha}^{commit}`,
    ]).trim();
  } catch {
    return {
      databases: [...databases],
      suites: packageSuites.map(suiteOf),
      reason: 'Comparison commits unavailable; running every database.',
    };
  }

  // Treat renames as deletion + addition so moves into AND out of a package are covered.
  // NUL delimiters preserve filenames containing whitespace, newlines, or non-ASCII characters.
  // Do not catch diff errors: a broken selector must fail the planning job, never report a skip.
  const changedPaths = git([
    'diff',
    '--name-only',
    '--no-renames',
    '-z',
    base,
    head,
    '--',
  ])
    .split('\0')
    .filter(Boolean);
  const selected = selectDatabases(changedPaths);
  return {
    databases: selected,
    suites: selectPackageSuites(changedPaths),
    reason: selected.length
      ? `Selected databases: ${selected.join(', ')}.`
      : 'No database-related changes.',
  };
}

if (import.meta.main) {
  const plan = planDbIntegration({
    baseSha: process.env.BASE_SHA,
    headSha: process.env.HEAD_SHA,
  });
  const output = `databases=${JSON.stringify(plan.databases)}\nshould_run=${plan.databases.length > 0}\nsuites=${JSON.stringify(plan.suites)}\n`;
  if (process.env.GITHUB_OUTPUT) {
    appendFileSync(process.env.GITHUB_OUTPUT, output);
  }
  console.log(plan.reason);
  process.stdout.write(output);
}
