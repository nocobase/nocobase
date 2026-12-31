import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  checkPackageVersions,
  findVersionViolations,
  parseArguments,
  readPackages,
  STARTING_VERSION,
  suggestedChangeset,
  versionProblem,
} from '../../scripts/check-package-versions.mjs';
import { INITIAL_PLUGIN_VERSION } from '../../packages/tools/create-plugin/src/lib/template.ts';

const repoRoot = fileURLToPath(new URL('../../', import.meta.url));
const script = path.join(repoRoot, 'scripts/check-package-versions.mjs');

function fixture(packages) {
  const root = mkdtempSync(path.join(tmpdir(), 'nocobase-package-versions-'));
  for (const [directory, manifest] of Object.entries(packages)) {
    mkdirSync(path.join(root, directory), { recursive: true });
    writeFileSync(
      path.join(root, directory, 'package.json'),
      `${JSON.stringify(manifest, null, 2)}\n`,
    );
  }
  return root;
}

function run(root, args = [], env = {}) {
  return spawnSync(process.execPath, [script, '--root', root, ...args], {
    encoding: 'utf8',
    env: { ...process.env, GITHUB_ACTIONS: '', ...env },
  });
}

test('a version on the 3.x line passes, 3.0.0 prereleases included', () => {
  for (const version of [
    '3.0.0',
    '3.0.0-0',
    '3.0.0-alpha.1',
    '3.0.0-beta',
    '3.0.0-beta.0',
    '3.0.0-beta.11',
    '3.0.0-rc.1+build.5',
    '3.4.2',
    '4.0.0-beta.26',
    '5.0.0-beta.25',
    '10.0.0',
  ])
    assert.equal(versionProblem(version), undefined, version);
});

test('a version below 3.0.0 fails, whatever its prerelease', () => {
  for (const version of [
    '0.0.0',
    '0.0.1',
    '0.1.0-beta.0',
    '1.0.0-beta.7',
    '2.0.0',
    '2.0.0-beta.5',
    '2.99.99',
  ])
    assert.equal(
      versionProblem(version),
      `is at ${version}, below 3.0.0`,
      version,
    );
});

test('a missing or malformed version fails instead of being read loosely', () => {
  assert.equal(versionProblem(undefined), 'has no version');
  assert.equal(versionProblem(''), 'has no version');
  assert.equal(versionProblem(3), 'has no version');
  for (const version of [
    'v3.0.0',
    ' 3.0.0',
    '3.0',
    '3.0.0-beta.01',
    '03.0.0',
    'latest',
  ])
    assert.equal(
      versionProblem(version),
      `has version ${JSON.stringify(version)}, which is not a valid semantic version`,
      version,
    );
});

test('new plugins start where a package below the floor is moved to', () => {
  assert.equal(STARTING_VERSION, '3.0.0-beta.0');
  assert.equal(INITIAL_PLUGIN_VERSION, STARTING_VERSION);
  assert.equal(versionProblem(STARTING_VERSION), undefined);
});

test('the repository’s own packages are all on the 3.x line', () => {
  const { ok, output } = checkPackageVersions({ root: repoRoot, env: {} });
  assert.equal(ok, true, output);
});

test('a violation names the published packages whose ranges include it', () => {
  const packages = [
    {
      directory: 'packages/plugins/a',
      manifest: { name: 'a', version: '0.1.0-beta.0' },
    },
    {
      directory: 'packages/templates/t',
      manifest: {
        name: 't',
        version: '3.0.0-beta.11',
        dependencies: { a: 'workspace:*' },
      },
    },
    {
      directory: 'packages/plugins/p',
      manifest: {
        name: 'p',
        version: '3.0.0-beta.1',
        peerDependencies: { a: 'workspace:^' },
      },
    },
    {
      directory: 'packages/plugins/o',
      manifest: {
        name: 'o',
        version: '3.0.0-beta.1',
        optionalDependencies: { a: '^0.1.0-beta.0' },
      },
    },
    {
      directory: 'packages/plugins/d',
      manifest: {
        name: 'd',
        version: '3.0.0-beta.1',
        devDependencies: { a: 'workspace:*' },
      },
    },
    {
      directory: 'packages/examples/x',
      manifest: {
        name: 'x',
        version: '0.0.1',
        private: true,
        dependencies: { a: 'workspace:*' },
      },
    },
  ];
  assert.deepEqual(findVersionViolations(packages), [
    {
      name: 'a',
      version: '0.1.0-beta.0',
      directory: 'packages/plugins/a',
      problem: 'is at 0.1.0-beta.0, below 3.0.0',
      dependents: ['t', 'p', 'o'],
    },
    {
      name: 'x',
      version: '0.0.1',
      directory: 'packages/examples/x',
      problem: 'is at 0.0.1, below 3.0.0',
      dependents: [],
    },
  ]);
});

test('the suggested changeset patches every moved package and its dependents once', () => {
  assert.equal(
    suggestedChangeset([
      { name: 'b', dependents: ['t'] },
      { name: 'a', dependents: ['t', 'b'] },
    ]),
    "---\n'a': patch\n'b': patch\n't': patch\n---\n\nMove b, a onto the NocoBase 3 version line.",
  );
});

test('passes and reports how many packages it checked', () => {
  const root = fixture({
    'packages/plugins/app-plugin-users': {
      name: '@nocobase/app-plugin-users',
      version: '3.0.0-beta.2',
    },
    'packages/app/app-server': {
      name: '@nocobase/app-server',
      version: '5.0.0-beta.25',
    },
    // Not packages/<category>/<package>: neither published nor checked.
    'packages/templates/app-template-default/packages/app-plugin-local': {
      name: 'local',
      version: '0.0.1',
      private: true,
    },
  });
  try {
    const result = run(root);
    assert.equal(result.status, 0, result.stderr);
    assert.equal(
      result.stdout.trim(),
      'All 2 packages under packages/ are at 3.0.0 or above.',
    );
    assert.equal(result.stderr, '');
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('fails with the offending packages, the reason, and a fix that passes the check', () => {
  const root = fixture({
    'packages/plugins/app-plugin-department': {
      name: '@nocobase/app-plugin-department',
      version: '0.1.0-beta.0',
    },
    'packages/libs/legacy': {
      name: '@nocobase/legacy',
      version: '2.0.0-beta.5',
    },
    'packages/templates/app-template-default': {
      name: '@nocobase/app-template-default',
      version: '3.0.0-beta.11',
      dependencies: { '@nocobase/app-plugin-department': 'workspace:*' },
    },
  });
  try {
    const result = run(root);
    assert.equal(result.status, 1);
    assert.equal(result.stdout, '');
    const report = result.stderr;
    assert.match(
      report,
      /^Package version check failed: 2 packages under packages\/ are below 3\.0\.0\.$/mu,
    );
    assert.match(
      report,
      /@nocobase\/app-plugin-department {2}is at 0\.1\.0-beta\.0, below 3\.0\.0 {2}\(packages\/plugins\/app-plugin-department\/package\.json\)/u,
    );
    assert.match(report, /depended on by @nocobase\/app-template-default/u);
    assert.match(
      report,
      /@nocobase\/legacy +is at 2\.0\.0-beta\.5, below 3\.0\.0 {2}\(packages\/libs\/legacy\/package\.json\)/u,
    );
    assert.match(
      report,
      /^Why: .*A prerelease of 3\.0\.0 such as 3\.0\.0-beta\.1 counts\./mu,
    );
    assert.match(
      report,
      /1\. Set "version" in the package\.json listed above to 3\.0\.0-beta\.0\./u,
    );
    assert.match(report, /2\. Add a "## 3\.0\.0-beta\.0" heading/u);
    assert.match(
      report,
      /pnpm pack:check requires a heading for the current version/u,
    );
    assert.match(report, /3\. Add a changeset that releases it with a patch/u);
    assert.match(
      report,
      /---\n {7}'@nocobase\/app-plugin-department': patch\n {7}'@nocobase\/app-template-default': patch\n {7}'@nocobase\/legacy': patch\n {7}---/u,
    );
    assert.match(
      report,
      /pnpm plugin:create \(@nocobase\/create-plugin\) already starts at 3\.0\.0-beta\.0/u,
    );

    // Following step 1 makes the check pass.
    for (const directory of [
      'packages/plugins/app-plugin-department',
      'packages/libs/legacy',
    ]) {
      const file = path.join(root, directory, 'package.json');
      const manifest = JSON.parse(readFileSync(file, 'utf8'));
      writeFileSync(
        file,
        JSON.stringify({ ...manifest, version: STARTING_VERSION }),
      );
    }
    assert.equal(run(root).status, 0);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('annotates each offending manifest on GitHub Actions', () => {
  const root = fixture({
    'packages/plugins/app-plugin-demo': {
      name: '@nocobase/app-plugin-demo',
      version: '0.0.1',
    },
  });
  try {
    const result = run(root, [], { GITHUB_ACTIONS: 'true' });
    assert.equal(result.status, 1);
    assert.equal(
      result.stderr.split('\n')[0],
      '::error file=packages/plugins/app-plugin-demo/package.json,title=Package version below 3.0.0::@nocobase/app-plugin-demo is at 0.0.1, below 3.0.0. Set its version to 3.0.0-beta.0; the job log explains every step.',
    );
    assert.doesNotMatch(run(root).stderr, /^::error/mu);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('--skip-private leaves out private packages, as nocobase3-pro keeps its examples', () => {
  const root = fixture({
    'packages/plugins/app-plugin-task-center': {
      name: '@nocobase/app-plugin-task-center',
      version: '3.0.0-beta.1',
    },
    'packages/examples/app-plugin-approval-example': {
      name: '@nocobase/app-plugin-approval-example',
      version: '0.1.0-beta.10',
      private: true,
    },
  });
  try {
    assert.equal(run(root).status, 1);
    const result = run(root, ['--skip-private']);
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /All 1 packages under packages\//u);
    assert.deepEqual(
      readPackages(root, { skipPrivate: true }).map(
        ({ manifest }) => manifest.name,
      ),
      ['@nocobase/app-plugin-task-center'],
    );
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('a wrong root or argument is a usage error, not a pass', () => {
  const root = mkdtempSync(path.join(tmpdir(), 'nocobase-package-versions-'));
  try {
    const empty = run(root);
    assert.equal(empty.status, 2);
    assert.match(
      empty.stderr,
      /Found no packages under .*packages; pass the repository root with --root\./u,
    );
    const unknown = run(root, ['--strict']);
    assert.equal(unknown.status, 2);
    assert.match(unknown.stderr, /Unknown argument: --strict/u);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
  assert.throws(() => parseArguments(['--root']), /--root needs a directory/u);
  assert.deepEqual(parseArguments(['--skip-private', '--root', '/tmp/x']), {
    root: path.resolve('/tmp/x'),
    skipPrivate: true,
  });
});

test('the pull request check runs it before installing dependencies, and pnpm check includes it', () => {
  const workflow = readFileSync(
    path.join(repoRoot, '.github/workflows/v3-changeset-check.yml'),
    'utf8',
  );
  const check = workflow.indexOf(
    '      - name: Check package versions\n        run: node scripts/check-package-versions.mjs\n',
  );
  assert.notEqual(check, -1);
  assert.ok(check < workflow.indexOf('      - name: Install dependencies\n'));
  const { scripts } = JSON.parse(
    readFileSync(path.join(repoRoot, 'package.json'), 'utf8'),
  );
  assert.equal(
    scripts['versions:check'],
    'node ./scripts/check-package-versions.mjs',
  );
  assert.match(scripts.check, /&& pnpm versions:check &&/u);
});
