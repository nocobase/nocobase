import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const workflow = readFileSync(
  new URL(
    '../../.github/workflows/v3-multi-tenant-platform-release.yml',
    import.meta.url,
  ),
  'utf8',
);
function job(name) {
  const start = workflow.indexOf(`\n  ${name}:\n`);
  assert.notEqual(start, -1);
  const rest = workflow.slice(start + 1);
  const end = rest.search(/\n  [a-z]+:\n/);
  return rest.slice(0, end < 0 ? undefined : end);
}
function step(name, block = workflow) {
  const start = block.indexOf(`      - name: ${name}\n`);
  assert.notEqual(start, -1, name);
  const end = block.indexOf('\n      - name:', start + 1);
  return block.slice(start, end < 0 ? undefined : end);
}
function script(block) {
  return block
    .split('        run: |\n')[1]
    .split('\n')
    .filter((line) => line === '' || line.startsWith('          '))
    .map((line) => line.slice(10))
    .join('\n');
}

test('manual-only release uses an application-specific concurrency lock and fixed registry', () => {
  assert.match(workflow, /on:\n  workflow_dispatch:/);
  assert.doesNotMatch(
    workflow,
    /^  (push|pull_request|schedule|workflow_call):/m,
  );
  assert.match(
    workflow,
    /group: multi-tenant-platform-release\n  cancel-in-progress: false/,
  );
  assert.match(workflow, /REGISTRY: pkg-v3.nocobase.com/);
  assert.match(
    workflow,
    /IMAGE_REPOSITORY: nocobase\/multi-tenant-platform-app/,
  );
  assert.match(workflow, /SOURCE_BRANCH: main/);
});

test('source overrides are dry-run-only immutable commits and real releases require credentials', () => {
  const source = script(step('Validate inputs and publication credentials'));
  for (const [ref, dry, token, expected] of [
    ['', 'false', 'token', 0],
    ['', 'false', '', 1],
    ['', 'true', '', 0],
    ['a'.repeat(40), 'true', '', 0],
    ['a'.repeat(40), 'false', 'token', 1],
    ['main', 'true', '', 1],
    ['abcd', 'true', '', 1],
    ['A'.repeat(40), 'true', '', 1],
  ]) {
    const result = spawnSync('bash', ['-e', '-c', source], {
      encoding: 'utf8',
      env: {
        ...process.env,
        SOURCE_REF: ref,
        DRY_RUN: dry,
        DOCKER_PUBLISH_TOKEN: token,
      },
    });
    assert.equal(result.status, expected, result.stderr || result.stdout);
  }
  assert.match(
    step('Require an unused source tag and bump branch'),
    /inputs.source_ref == ''/,
  );
  assert.match(
    step('Plan image tags without writing to the registry'),
    /inputs.source_ref == '' && secrets.DOCKER_PUBLISH_TOKEN/,
  );
});

test('publication jobs and all build side effects are disabled in dry runs', () => {
  for (const name of ['manifest', 'release'])
    assert.match(job(name), /if: \$\{\{ !inputs.dry_run \}\}/);
  for (const name of [
    'Sign in to the registry',
    'Upload the digest',
    'Export public digest metadata only',
  ]) {
    assert.match(step(name), /if: \$\{\{ !inputs.dry_run \}\}/);
  }
  assert.match(
    step('Build and push by digest only'),
    /inputs.dry_run && 'type=cacheonly'/,
  );
  assert.match(job('notify'), /always\(\) && !inputs.dry_run/);
});

test('both architectures build the same application and locked two-level source graph', () => {
  const image = job('image');
  assert.match(image, /arch: amd64\n\s+target: linux-x64/);
  assert.match(image, /arch: arm64\n\s+target: linux-arm64/);
  assert.match(
    step('Check out the pinned application'),
    /ref: \$\{\{ needs.prepare.outputs.commit \}\}/,
  );
  assert.match(
    step('Check out the pinned Pro source'),
    /repository: nocobase\/nocobase3-pro/,
  );
  assert.match(
    step('Check out the pinned Pro source'),
    /ref: \$\{\{ steps.pro.outputs.commit \}\}/,
  );
  assert.match(
    step('Check out the pinned public framework'),
    /ref: \$\{\{ steps.framework.outputs.commit \}\}/,
  );
  assert.doesNotMatch(
    image,
    /submodules:|--remote|cache:|cache-to:|upload-artifact.*dist/,
  );
  assert.ok(
    image.indexOf('Revoke the source token') <
      image.indexOf('Build the production application'),
  );
  assert.match(
    step('Build the production application'),
    /pnpm install --frozen-lockfile/,
  );
  assert.match(
    step('Build the production application'),
    /pnpm build --target "\$TARGET" --node-version 24/,
  );
  assert.doesNotMatch(step("Set up the application's pnpm"), /\n\s+version:/);
});

test('private source is not uploaded and only the trusted manifest job assigns tags', () => {
  assert.match(workflow, /DOCKER_BUILD_RECORD_UPLOAD: 'false'/);
  assert.match(workflow, /DOCKER_BUILD_SUMMARY: 'false'/);
  assert.match(step('Upload the digest'), /\/digests\/\*\.json/);
  const build = step('Build and push by digest only');
  assert.match(build, /push-by-digest=true/);
  assert.match(build, /DIST=prebuilt/);
  assert.match(build, /provenance: false/);
  assert.match(build, /sbom: false/);
  assert.doesNotMatch(build, /\n\s+tags:/);
  assert.match(job('manifest'), /needs: \[prepare, image\]/);
  assert.match(job('release'), /needs: \[prepare, manifest\]/);
  assert.doesNotMatch(workflow, /PRO_NPM_TOKEN|persist-credentials: true/);
});

test('only the application receives write grants; bump retries verify the exact version-only change', () => {
  const grant = step('Create an application-only write token');
  assert.match(grant, /repositories: multi-tenant-platform-app/);
  assert.match(grant, /permission-contents: write/);
  assert.match(grant, /permission-pull-requests: write/);
  assert.doesNotMatch(grant, /nocobase3-pro/);
  const bump = step('Create or resume the version bump pull request');
  assert.match(bump, /\.state == "MERGED"/);
  assert.match(bump, /git diff --name-only "\$COMMIT" FETCH_HEAD/);
  assert.match(bump, /cmp "\$RUNNER_TEMP\/expected-package.json"/);
  assert.match(bump, /--squash --delete-branch/);
  assert.match(
    step('Tag the exact released commit'),
    /test "\$remote" = "\$COMMIT"/,
  );
});

test('every embedded shell script has valid bash syntax', () => {
  const blocks = workflow
    .split(/(?=      - name:)/)
    .filter((block) => block.includes('        run: |\n'));
  for (const block of blocks) {
    const result = spawnSync('bash', ['-n'], {
      input: script(block),
      encoding: 'utf8',
    });
    assert.equal(result.status, 0, result.stderr);
  }
});

// Real local Git repositories exercise the retry shell without GitHub or registry writes.
test('tag and bump scripts resume safely and refuse conflicting remote state', async () => {
  const { mkdtempSync, mkdirSync, writeFileSync, cpSync, rmSync } =
    await import('node:fs');
  const { tmpdir } = await import('node:os');
  const { join } = await import('node:path');
  const root = mkdtempSync(join(tmpdir(), 'platform-release-'));
  try {
    const app = join(root, 'application');
    const remote = join(root, 'remote.git');
    const bin = join(root, 'bin');
    const tooling = join(root, 'tooling/scripts');
    for (const dir of [app, bin, tooling]) mkdirSync(dir, { recursive: true });
    for (const file of [
      'multi-tenant-platform-release.mjs',
      'studio-release-images.mjs',
    ]) {
      cpSync(new URL(`../${file}`, import.meta.url), join(tooling, file));
    }
    writeFileSync(
      join(bin, 'gh'),
      `#!/usr/bin/env node
const args = process.argv.slice(2);
if (args[0] === 'auth') process.exit(0);
if (args[1] === 'list') console.log(process.env.PR_LIST || '[]');
else if (args[1] === 'create') console.log('https://github.com/example/app/pull/1');
else if (args[1] === 'merge') process.exit(Number(process.env.MERGE_EXIT || 0));
else if (args[1] === 'view') console.log(process.env.PR_STATE || 'OPEN');
else process.exit(99);
`,
      { mode: 0o755 },
    );
    const env = {
      ...process.env,
      PATH: `${bin}:${process.env.PATH}`,
      GIT_AUTHOR_NAME: 'Test',
      GIT_AUTHOR_EMAIL: 'test@example.com',
      GIT_COMMITTER_NAME: 'Test',
      GIT_COMMITTER_EMAIL: 'test@example.com',
      GIT_CONFIG_NOSYSTEM: '1',
      GIT_CONFIG_GLOBAL: '/dev/null',
      RUNNER_TEMP: root,
      GITHUB_STEP_SUMMARY: join(root, 'summary'),
      IMAGE_REPOSITORY: 'example/app',
      SOURCE_BRANCH: 'main',
      VERSION: '1.2.3',
      NEXT: '1.2.4',
      RUN_URL: 'https://example.com/run',
    };
    const git = (...args) => {
      const result = spawnSync('git', args, {
        cwd: app,
        env,
        encoding: 'utf8',
      });
      assert.equal(result.status, 0, result.stderr);
      return result.stdout.trim();
    };
    git('init', '--bare', remote);
    git('init', '-b', 'main');
    writeFileSync(join(app, 'package.json'), '{\n  "version": "1.2.3"\n}\n');
    git('add', 'package.json');
    git('-c', 'core.hooksPath=/dev/null', 'commit', '-m', 'Initial');
    env.COMMIT = git('rev-parse', 'HEAD');
    git('remote', 'add', 'origin', remote);
    git('push', 'origin', 'main');
    const run = (name, extra = {}) =>
      spawnSync('bash', ['-e', '-o', 'pipefail', '-c', script(step(name))], {
        cwd: app,
        env: { ...env, ...extra },
        encoding: 'utf8',
      });
    const succeeds = (result) =>
      assert.equal(result.status, 0, result.stderr || result.stdout);
    const tag = 'Tag the exact released commit';
    succeeds(run(tag));
    succeeds(run(tag));
    assert.equal(
      git('ls-remote', 'origin', 'refs/tags/v1.2.3').split(/\s/)[0],
      env.COMMIT,
    );

    const bump = 'Create or resume the version bump pull request';
    succeeds(run(bump));
    const branch = 'refs/heads/release/multi-tenant-platform-1.2.4';
    const first = git('ls-remote', 'origin', branch);
    succeeds(
      run(bump, {
        PR_LIST: '[{"url":"https://example.com/pr/1","state":"OPEN"}]',
      }),
    );
    assert.equal(git('ls-remote', 'origin', branch), first);
    assert.equal(
      git('diff', '--name-only', env.COMMIT, 'HEAD'),
      'package.json',
    );
    assert.equal(
      JSON.parse(readFileSync(join(app, 'package.json'), 'utf8')).version,
      env.NEXT,
    );
    assert.notEqual(run(bump, { MERGE_EXIT: '1' }).status, 0);
    succeeds(
      run(bump, {
        PR_LIST: '[{"url":"https://example.com/pr/1","state":"MERGED"}]',
      }),
    );

    // An unrelated change on the existing bump branch must not be merged on retry.
    writeFileSync(join(app, 'unrelated'), 'Do not merge this.');
    git('add', 'unrelated');
    git('-c', 'core.hooksPath=/dev/null', 'commit', '-m', 'Unrelated');
    git('push', 'origin', `HEAD:${branch}`);
    assert.notEqual(run(bump).status, 0);
    git(
      '--git-dir',
      remote,
      'update-ref',
      'refs/tags/v1.2.3',
      git('rev-parse', 'HEAD'),
    );
    assert.notEqual(run(tag).status, 0);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
