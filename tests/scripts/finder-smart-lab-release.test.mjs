import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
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
import {
  artifact,
  finalize,
  githubClient,
  packageName,
  prepare,
  releasePlan,
  serverUrl,
} from '../../scripts/finder-smart-lab-release.mjs';

const sha = 'a'.repeat(40);
const bumpSha = 'b'.repeat(40);
const metadata = {
  name: packageName,
  version: '1.2.3',
  scripts: {
    build: 'nocobase-app build',
    'check:portal-archive': 'node check.mjs',
  },
  dependencies: { example: '4.5.6' },
};
const packageFile = {
  content: Buffer.from(JSON.stringify(metadata)).toString('base64'),
};
const env = {
  NB_DEPLOY_SERVER: 'https://platform.example.com',
  DRY_RUN: 'false',
  VERSION: metadata.version,
  COMMIT: sha,
  UPLOAD_STATUS: 'uploaded',
  ARCHIVE_SHA256: 'c'.repeat(64),
  RUN_URL: 'https://github.com/nocobase/nocobase/actions/runs/1',
};

test('release versions advance stable patches or the final prerelease number', () => {
  for (const [version, next] of [
    ['1.2.3', '1.2.4'],
    ['1.2.3-beta.9', '1.2.3-beta.10'],
  ]) {
    assert.equal(releasePlan(version).next, next);
    assert.equal(releasePlan(version).tag, `v${version}`);
  }
  for (const version of [
    'v1.2.3',
    '1.02.3',
    '1.2.3-beta',
    '1.2.3-beta.01',
    '1.2.3+build',
  ])
    assert.throws(() => releasePlan(version));
});

test('target URLs preserve the deployment base path and reject embedded credentials', () => {
  assert.equal(
    serverUrl('https://platform.example.com/main/'),
    'https://platform.example.com/main',
  );
  for (const url of [
    'file:///tmp/server',
    'https://user:password@example.com',
    'https://example.com?token=x',
    'https://example.com/#x',
  ])
    assert.throws(() => serverUrl(url));
});

test('prepare pins main before reading its version and refuses existing release resources', async () => {
  const calls = [];
  const api = async (route) => {
    calls.push(route);
    if (route === 'commits/main') return { sha };
    if (route === `contents/package.json?ref=${sha}`) return packageFile;
    return null;
  };
  const plan = await prepare(env, api);
  assert.equal(plan.commit, sha);
  assert.equal(plan.version, metadata.version);
  assert.deepEqual(calls.slice(0, 2), [
    'commits/main',
    `contents/package.json?ref=${sha}`,
  ]);
  for (const resource of ['tags', 'heads'])
    await assert.rejects(
      prepare(env, async (route) =>
        route.startsWith(`git/ref/${resource}/`)
          ? { object: { sha } }
          : api(route),
      ),
      /already exists/,
    );
});

test('a source override is limited to a full SHA in dry runs', async () => {
  for (const values of [
    { SOURCE_REF: sha },
    { SOURCE_REF: 'main', DRY_RUN: 'true' },
  ])
    await assert.rejects(
      prepare({ ...env, ...values }, () =>
        assert.fail('Must fail before GitHub access'),
      ),
      /source_ref/,
    );
  const calls = [];
  const plan = await prepare(
    { ...env, DRY_RUN: 'true', SOURCE_REF: sha },
    async (route) => {
      calls.push(route);
      return route.startsWith('commits/') ? { sha } : packageFile;
    },
  );
  assert.equal(plan.commit, sha);
  assert.ok(!calls.some((route) => route.startsWith('git/ref/')));
});

test('GitHub errors do not disclose response bodies or retry mutations', async () => {
  let calls = 0;
  const client = githubClient('secret', async () => {
    calls++;
    return new Response('sensitive detail', { status: 403 });
  });
  await assert.rejects(
    client('git/refs', 'POST', {}),
    (error) =>
      /HTTP 403/.test(error.message) && !error.message.includes('sensitive'),
  );
  assert.equal(calls, 1);
  assert.equal(
    await githubClient(
      'secret',
      async () => new Response(null, { status: 204 }),
    )('git/refs/heads/bump', 'DELETE'),
    null,
  );
});

test('archive validation precedes upload; dry runs never upload and unknown writes stop', async () => {
  const original = process.cwd();
  const directory = mkdtempSync(
    path.join(tmpdir(), 'finder-smart-lab-release-'),
  );
  try {
    process.chdir(directory);
    writeFileSync('package.json', JSON.stringify(metadata));
    execFileSync('git', ['init', '-q']);
    execFileSync('git', ['add', 'package.json']);
    execFileSync('git', [
      '-c',
      'user.name=Test',
      '-c',
      'user.email=test@example.com',
      '-c',
      'commit.gpgsign=false',
      'commit',
      '-qm',
      'fixture',
    ]);
    const commit = execFileSync('git', ['rev-parse', 'HEAD'], {
      encoding: 'utf8',
    }).trim();
    const inputs = {
      ...env,
      COMMIT: commit,
      RUNNER_TEMP: directory,
      NB_DEPLOY_API_KEY: 'test-only',
      TARGET_PLATFORM: 'linux-arm64',
      TARGET_NODE: '24',
    };
    const calls = [];
    const run = (args) => {
      calls.push(args);
      if (args[3] === 'build') {
        mkdirSync('storage/exports', { recursive: true });
        mkdirSync('dist', { recursive: true });
        writeFileSync('storage/exports/dist.tar.gz', 'fixture archive');
        writeFileSync(
          'dist/package.json',
          JSON.stringify({
            nocobase: { buildTarget: { platform: 'linux', arch: 'arm64' } },
          }),
        );
      }
      return { ok: true };
    };
    assert.equal(
      (await artifact({ ...inputs, DRY_RUN: 'true' }, run)).status,
      'built',
    );
    assert.ok(calls[0].includes('linux-arm64'));
    assert.ok(!calls.some((args) => args.includes('upload')));
    calls.length = 0;
    assert.equal((await artifact(inputs, run)).status, 'uploaded');
    assert.equal(calls[1][0], 'check:portal-archive');
    assert.equal(calls[2][3], 'upload');
    assert.equal(calls[2][calls[2].indexOf('--version') + 1], metadata.version);
    const unknown = Object.assign(new Error('unknown result'), { exitCode: 6 });
    let uploads = 0;
    await assert.rejects(
      artifact(inputs, (args) => {
        if (args[3] === 'upload') {
          uploads++;
          throw unknown;
        }
        return run(args);
      }),
      /unknown result/,
    );
    assert.equal(uploads, 1);
    assert.equal(
      JSON.parse(
        readFileSync(path.join(directory, 'finder-smart-lab-release.json')),
      ).status,
      'unknown',
    );
    await assert.rejects(
      artifact(inputs, (args) => {
        if (args[0] === 'check:portal-archive')
          throw new Error('invalid archive');
        assert.notEqual(args[3], 'upload');
        return run(args);
      }),
      /invalid archive/,
    );
  } finally {
    process.chdir(original);
    rmSync(directory, { recursive: true, force: true });
  }
});

function releaseApi({ merge = true, existingTag } = {}) {
  const calls = [];
  const api = async (route, method = 'GET', body) => {
    calls.push({ route, method, body });
    if (route.startsWith('git/ref/tags/')) return existingTag || null;
    if (route.startsWith('contents/')) return packageFile;
    if (route === `git/commits/${sha}`)
      return { tree: { sha: 'original-tree' } };
    if (route === 'git/trees') return { sha: 'new-tree' };
    if (route === 'git/commits') return { sha: bumpSha };
    if (route === 'pulls' || route === 'pulls/7')
      return {
        number: 7,
        html_url: 'https://github.com/nocobase/finder-smart-lab/pull/7',
        mergeable: true,
      };
    if (route === 'pulls/7/merge') return { merged: merge };
    if (route.startsWith('git/ref/heads/')) return { object: { sha: bumpSha } };
    if (route.startsWith('releases/tags/')) return null;
    if (route === 'releases')
      return {
        html_url:
          'https://github.com/nocobase/finder-smart-lab/releases/tag/v1.2.3',
      };
    return {};
  };
  return { api, calls };
}

test('a confirmed upload tags exactly the built SHA and advances only the package version through a PR', async () => {
  const { api, calls } = releaseApi();
  const report = await finalize(env, api);
  assert.equal(report.stage, 'complete');
  assert.deepEqual(
    calls.find((call) => call.body?.ref?.startsWith('refs/tags/')).body,
    { ref: 'refs/tags/v1.2.3', sha },
  );
  const tree = calls.find((call) => call.route === 'git/trees').body;
  assert.equal(tree.base_tree, 'original-tree');
  assert.equal(tree.tree.length, 1);
  assert.equal(tree.tree[0].path, 'package.json');
  assert.deepEqual(JSON.parse(tree.tree[0].content), {
    ...metadata,
    version: '1.2.4',
  });
  assert.equal(calls.find((call) => call.route === 'pulls').body.base, 'main');
  assert.equal(
    calls.find((call) => call.route === 'pulls/7/merge').body.sha,
    bumpSha,
  );
  assert.ok(calls.some((call) => call.method === 'DELETE'));
});

test('a blocked version merge keeps the tag and PR and still records GitHub release metadata', async () => {
  const { api, calls } = releaseApi({ merge: false });
  let report;
  await assert.rejects(
    finalize(env, api, (state) => {
      report = state;
    }),
    /manual resolution/,
  );
  assert.equal(report.stage, 'needs-manual-merge');
  assert.ok(report.tagged);
  assert.ok(report.prUrl);
  assert.ok(report.releaseUrl);
  assert.ok(!calls.some((call) => call.method === 'DELETE'));
});

test('unconfirmed uploads, dry runs and mismatched tags cannot create a release', async () => {
  for (const overrides of [
    { DRY_RUN: 'true' },
    { UPLOAD_STATUS: 'unknown' },
    { ARCHIVE_SHA256: '' },
  ])
    await assert.rejects(
      finalize({ ...env, ...overrides }, () =>
        assert.fail('No GitHub request allowed'),
      ),
    );
  const { api, calls } = releaseApi({
    existingTag: { object: { type: 'commit', sha: bumpSha } },
  });
  await assert.rejects(finalize(env, api), /does not match/);
  assert.ok(calls.every((call) => call.method === 'GET'));
});
