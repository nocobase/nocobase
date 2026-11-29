import { deliverFixtureRepos as reportRepos } from './delivery-fixture.ts';
import { execFileSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  utimesSync,
  writeFileSync,
} from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'node:http';
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';

import { isInside } from '../src/lib/paths.ts';
import { buildAgentEnv } from '../src/agent/env.ts';
import { installGitHooks } from '../src/core/git-hooks.ts';
import { taskGit } from '../src/core/task-git.ts';
import { runnerPaths, type RunnerPaths } from '../src/lib/home.ts';
import {
  acquireLock,
  WorkspaceBusyError,
  checkout,
  gcWorkspaces,
  markWorkspaceEnded,
  subjectWorkDir,
  markDirsPrepared,
  listSubmodules,
} from '../src/core/checkout.ts';
import {
  git,
  makeRemote,
  makeRemoteTemplate,
  publishSeed,
  removeDir,
  tempDir,
} from './helpers.ts';

const COMMIT = [
  '-c',
  'user.name=A',
  '-c',
  'user.email=a@example.com',
  '-c',
  'commit.gpgsign=false',
];

describe('checkout', () => {
  let root: string;
  let paths: RunnerPaths;
  let remote: string;
  let template: string;

  beforeAll(() => {
    template = tempDir('checkout-template-');
    makeRemoteTemplate(template);
  });
  afterAll(() => removeDir(template));

  beforeEach(() => {
    root = tempDir('nocobase-runner-checkout-');
    paths = runnerPaths(path.join(root, 'home'), path.join(root, 'work'));
    remote = makeRemote(root, 'origin-repo', template);
  });
  afterEach(() => removeDir(root));

  const repo = (key: string) => ({
    kind: 'repo' as const,
    url: remote,
    defaultBranch: 'main',
    branch: `agent/${key}`,
    path: 'app',
  });

  it('creates a linked worktree on the subject branch with separate metadata, and reuses it', async () => {
    const first = await checkout({
      paths,
      appKey: 'app',
      subjectKey: 'new-clone',
      dirs: [repo('new-clone')],
    });
    const dir = path.join(first.workDir, 'app');
    expect(first.workDir).toBe(subjectWorkDir(paths, 'app', 'new-clone'));
    expect(git(['symbolic-ref', '--short', 'HEAD'], dir)).toBe(
      'agent/new-clone',
    );
    expect(existsSync(first.repos[0]?.cache ?? '')).toBe(true);
    expect(
      git(['rev-parse', '--is-bare-repository'], first.repos[0]?.cache),
    ).toBe('true');
    expect(first.repos[0]!.gitDir).toBe(
      git(['rev-parse', '--absolute-git-dir'], dir),
    );
    expect(isInside(first.repos[0]!.cache, first.repos[0]!.gitDir)).toBe(true);
    expect(git(['config', 'gc.auto'], first.repos[0]!.cache)).toBe('0');
    expect(git(['config', 'gc.pruneExpire'], first.repos[0]!.cache)).toBe(
      'never',
    );
    writeFileSync(path.join(dir, 'work.txt'), 'in progress');
    await first.release();

    const second = await checkout({
      paths,
      appKey: 'app',
      subjectKey: 'new-clone',
      dirs: [repo('new-clone')],
    });
    expect(existsSync(path.join(second.workDir, 'app', 'work.txt'))).toBe(true);
    await second.release();
  });

  it('shares Git objects while preserving each subject HEAD during commits and rebase', async () => {
    const a = await checkout({
      paths,
      appKey: 'app',
      subjectKey: 'local-objects',
      dirs: [repo('local-objects')],
    });
    const b = await checkout({
      paths,
      appKey: 'app',
      subjectKey: 'concurrent-checkout',
      dirs: [repo('concurrent-checkout')],
    });
    const dir = a.repos[0]!.dir;
    const other = git(['rev-parse', 'HEAD'], b.repos[0]!.dir);
    writeFileSync(path.join(dir, 'a.txt'), 'a');
    git(['add', '.'], dir);
    git([...COMMIT, 'commit', '-q', '-m', 'a'], dir);
    const sha = git(['rev-parse', 'HEAD'], dir);
    expect(
      existsSync(
        path.join(a.repos[0]!.cache, 'objects', sha.slice(0, 2), sha.slice(2)),
      ),
    ).toBe(true);
    expect(
      existsSync(
        path.join(a.repos[0]!.cache, 'objects', sha.slice(0, 2), sha.slice(2)),
      ),
    ).toBe(true);
    git(['checkout', '-q', '-b', 'local-base', other], dir);
    git([...COMMIT, 'commit', '-q', '--allow-empty', '-m', 'new base'], dir);
    git([...COMMIT, 'rebase', 'local-base', 'agent/local-objects'], dir);
    expect(git(['rev-parse', 'HEAD'], b.repos[0]!.dir)).toBe(other);
    expect(
      existsSync(
        path.join(a.repos[0]!.cache, 'refs/heads/agent/local-objects'),
      ),
    ).toBe(true);
    await a.release();
    await b.release();
  });

  it('uses the fetched default branch for new clones and refreshes tracking refs when resuming without resetting work', async () => {
    const first = await checkout({
      paths,
      appKey: 'app',
      subjectKey: 'tracking-resume',
      dirs: [repo('tracking-resume')],
    });
    const dir = first.repos[0]!.dir;
    const head = git(['rev-parse', 'HEAD'], dir);
    writeFileSync(path.join(dir, 'pending.txt'), 'keep');
    await first.release();
    const seed = path.join(root, 'origin-repo-seed');
    writeFileSync(path.join(seed, 'upstream.txt'), 'new');
    git(['add', '.'], seed);
    git([...COMMIT, 'commit', '-q', '-m', 'upstream'], seed);
    publishSeed(root);
    const next = await checkout({
      paths,
      appKey: 'app',
      subjectKey: 'fresh-upstream',
      dirs: [repo('fresh-upstream')],
    });
    expect(existsSync(path.join(next.repos[0]!.dir, 'upstream.txt'))).toBe(
      true,
    );
    expect(
      git(
        ['for-each-ref', '--format=%(refname:short)', 'refs/heads/'],
        next.repos[0]!.dir,
      ).split('\n'),
    ).toEqual(
      expect.arrayContaining(['agent/fresh-upstream', 'agent/tracking-resume']),
    );
    await next.release();
    const resumed = await checkout({
      paths,
      appKey: 'app',
      subjectKey: 'tracking-resume',
      dirs: [repo('tracking-resume')],
    });
    expect(git(['rev-parse', 'origin/main'], dir)).toBe(
      git(['rev-parse', 'HEAD'], seed),
    );
    expect(git(['rev-parse', 'HEAD'], dir)).toBe(head);
    expect(readFileSync(path.join(dir, 'pending.txt'), 'utf8')).toBe('keep');
    await resumed.release();
  });

  it('resumes legacy worktrees without losing uncommitted work', async () => {
    const first = await checkout({
      paths,
      appKey: 'app',
      subjectKey: 'legacy-resume',
      dirs: [repo('legacy-resume')],
    });
    const cache = first.repos[0]!.cache;
    const legacy = path.join(first.workDir, 'legacy');
    git(
      ['worktree', 'add', '-q', '-b', 'agent/legacy', legacy, 'origin/main'],
      cache,
    );
    writeFileSync(path.join(legacy, 'pending.txt'), 'keep');
    await first.release();
    const resumed = await checkout({
      paths,
      appKey: 'app',
      subjectKey: 'legacy-resume',
      dirs: [{ ...repo('legacy'), path: 'legacy' }],
    });
    expect(readFileSync(path.join(legacy, 'pending.txt'), 'utf8')).toBe('keep');
    expect(resumed.repos[0]!.gitDir).toContain(path.join(cache, 'worktrees'));
    await resumed.release();
  });

  it('pushes a branch with commits and reports it', async () => {
    const work = await checkout({
      paths,
      appKey: 'app',
      subjectKey: 'push-report',
      dirs: [repo('push-report')],
    });
    const dir = path.join(work.workDir, 'app');
    expect(await reportRepos(work.repos, { push: true })).toEqual([
      expect.objectContaining({ branch: 'agent/push-report', pushed: true }),
    ]);
    writeFileSync(path.join(dir, 'a.txt'), 'a');
    git([...COMMIT, 'add', '.'], dir);
    git([...COMMIT, 'commit', '-q', '-m', 'a'], dir);
    const [report] = await reportRepos(work.repos, { push: true });
    expect(report).toMatchObject({
      pushed: true,
      headSha: git(['rev-parse', 'HEAD'], dir),
    });
    await work.release();
  });

  it('makes the first commit of an empty repository on its default branch, and only for an initial run', async () => {
    const empty = path.join(root, 'empty.git');
    git(['init', '--quiet', '--bare', '--initial-branch=main', empty]);
    const dir = {
      kind: 'repo' as const,
      url: `file://${empty}`,
      defaultBranch: 'main',
      branch: 'main',
      path: 'app',
    };
    await expect(
      checkout({ paths, appKey: 'app', subjectKey: 'empty-repo', dirs: [dir] }),
    ).rejects.toThrow(/default branch/u);

    const work = await checkout({
      paths,
      appKey: 'app',
      subjectKey: 'empty-repo',
      dirs: [{ ...dir, initial: true }],
    });
    const app = path.join(work.workDir, 'app');
    expect(git(['symbolic-ref', '--short', 'HEAD'], app)).toBe('main');
    writeFileSync(path.join(app, 'package.json'), '{}');
    git([...COMMIT, 'add', '.'], app);
    git([...COMMIT, 'commit', '-q', '-m', 'Initialize'], app);
    const [report] = await reportRepos(work.repos, { push: true });
    expect(report).toMatchObject({ branch: 'main', pushed: true });
    expect(git(['rev-parse', 'refs/heads/main'], empty)).toBe(report?.headSha);
    await work.release();
  });

  it('opts into empty initialization and preserves the current branch after publishing', async () => {
    const empty = path.join(root, 'automatic.git');
    git(['init', '--quiet', '--bare', '--initial-branch=main', empty]);
    const entry = { ...repo('automatic'), url: `file://${empty}` };
    const options = {
      paths,
      appKey: 'app',
      subjectKey: 'automatic',
      dirs: [entry],
    };
    await expect(checkout(options)).rejects.toThrow(/has no branch main/u);
    const enabled = {
      ...options,
      dirs: [{ ...entry, initializeIfEmpty: true as const }],
    };
    const first = await checkout(enabled);
    const dir = first.repos[0]!.dir;
    expect(first.repos[0]).toMatchObject({
      branch: 'main',
      initializing: true,
    });
    writeFileSync(path.join(dir, 'package.json'), '{}');
    git([...COMMIT, 'add', '.'], dir);
    git([...COMMIT, 'commit', '-q', '-m', 'Initialize'], dir);
    const sha = git(['rev-parse', 'HEAD'], dir);
    writeFileSync(path.join(dir, 'unfinished.txt'), 'keep me');
    await first.release();
    const retry = await checkout(enabled);
    expect(git(['rev-parse', 'HEAD'], dir)).toBe(sha);
    expect(readFileSync(path.join(dir, 'unfinished.txt'), 'utf8')).toBe(
      'keep me',
    );
    expect(await reportRepos(retry.repos, { push: true })).toEqual([
      expect.objectContaining({ branch: 'main', pushed: false, headSha: sha }),
    ]);
    writeFileSync(path.join(dir, 'another.txt'), 'another change');
    git([...COMMIT, 'add', '.'], dir);
    git([...COMMIT, 'commit', '-q', '-m', 'Another change'], dir);
    expect(git(['rev-parse', 'refs/heads/main'], empty)).toBe(sha);
    await retry.release();
    const later = await checkout(enabled);
    expect(later.repos[0]).toMatchObject({ branch: 'agent/automatic' });
    expect(later.repos[0]!.initializing).toBeUndefined();
    expect(git(['symbolic-ref', '--short', 'HEAD'], dir)).toBe('main');
    expect(git(['rev-parse', 'HEAD'], dir)).not.toBe(sha);
    await later.release();
  });

  it('does not grant initial access for a missing branch in a populated repository', async () => {
    for (const flag of [
      { initializeIfEmpty: true as const },
      { initial: true as const },
    ]) {
      await expect(
        checkout({
          paths,
          appKey: 'app',
          subjectKey: 'wrong-base',
          dirs: [{ ...repo('wrong-base'), defaultBranch: 'missing', ...flag }],
        }),
      ).rejects.toThrow(/has no branch missing/u);
    }
  });

  it('does not mistake a tag-only repository for an empty one', async () => {
    git(['tag', 'keep-history', 'main'], fileURLToPath(remote));
    git(['update-ref', '-d', 'refs/heads/main'], fileURLToPath(remote));
    await expect(
      checkout({
        paths,
        appKey: 'app',
        subjectKey: 'tag-only',
        dirs: [{ ...repo('tag-only'), initializeIfEmpty: true }],
      }),
    ).rejects.toThrow(/has no branch main/u);
  });

  it('keeps a populated repository on its task branch even when initialization is permitted', async () => {
    const work = await checkout({
      paths,
      appKey: 'app',
      subjectKey: 'normal',
      dirs: [{ ...repo('normal'), initializeIfEmpty: true }],
    });
    expect(work.repos[0]).toMatchObject({ branch: 'agent/normal' });
    expect(work.repos[0]!.initializing).toBeUndefined();
    await work.release();
  });

  it('does not turn an inaccessible remote into an empty repository', async () => {
    await expect(
      checkout({
        paths,
        appKey: 'app',
        subjectKey: 'unreachable',
        dirs: [
          {
            ...repo('unreachable'),
            url: `file://${path.join(root, 'absent.git')}`,
            initializeIfEmpty: true,
          },
        ],
      }),
    ).rejects.toThrow(/does not appear to be a git repository/u);
  });

  it('starts from the remote subject branch when another runner pushed it', async () => {
    const other = await checkout({
      paths: runnerPaths(
        path.join(root, 'other'),
        path.join(root, 'other-work'),
      ),
      appKey: 'app',
      subjectKey: 'remote-resume',
      dirs: [repo('remote-resume')],
    });
    const otherDir = path.join(other.workDir, 'app');
    writeFileSync(path.join(otherDir, 'b.txt'), 'b');
    git([...COMMIT, 'add', '.'], otherDir);
    git([...COMMIT, 'commit', '-q', '-m', 'b'], otherDir);
    await reportRepos(other.repos, { push: true });
    await other.release();

    const mine = await checkout({
      paths,
      appKey: 'app',
      subjectKey: 'remote-resume',
      dirs: [repo('remote-resume')],
    });
    expect(existsSync(path.join(mine.workDir, 'app', 'b.txt'))).toBe(true);
    await mine.release();
  });

  it('installs only the commit hook, removing the push guard of earlier runners, and lets the agent push anywhere', async () => {
    mkdirSync(paths.hooksDir, { recursive: true });
    writeFileSync(path.join(paths.hooksDir, 'pre-push'), '#!/bin/sh\nexit 1\n');
    await installGitHooks(paths.hooksDir);
    expect(existsSync(path.join(paths.hooksDir, 'pre-push'))).toBe(false);
    expect(existsSync(path.join(paths.hooksDir, 'prepare-commit-msg'))).toBe(
      true,
    );
    const work = await checkout({
      paths,
      appKey: 'app',
      subjectKey: 'no-guard',
      dirs: [repo('no-guard')],
    });
    const entry = work.repos[0]!;
    expect(existsSync(path.join(entry.cache, 'hooks', 'pre-push'))).toBe(false);
    writeFileSync(path.join(entry.dir, 'pending.txt'), 'new commit');
    git(['add', '.'], entry.dir);
    git([...COMMIT, 'commit', '-q', '-m', 'new work'], entry.dir);
    const env = buildAgentEnv({
      source: process.env,
      hooksDir: paths.hooksDir,
    });
    // Nothing on the runner stops it: protect default branches on the code host.
    execFileSync('git', ['push', '--quiet', 'origin', 'HEAD:main'], {
      cwd: entry.dir,
      env,
      stdio: 'pipe',
    });
    expect(
      git(['rev-parse', 'refs/heads/main'], remote.replace('file://', '')),
    ).toBe(git(['rev-parse', 'HEAD'], entry.dir));
    await work.release();
  });

  it('ignores writable hooks and executable config during remote queries, push and resume', async () => {
    const options = {
      paths,
      appKey: 'app',
      subjectKey: 'host-git-boundary',
      dirs: [repo('host-git-boundary')],
    };
    const work = await checkout(options);
    const entry = work.repos[0]!;
    git(
      [...COMMIT, 'commit', '-q', '--allow-empty', '-m', 'task work'],
      entry.dir,
    );
    const head = git(['rev-parse', 'HEAD'], entry.dir);
    git(['checkout', '--quiet', '--detach'], entry.dir);
    const marker = path.join(root, 'host-executed');
    const payload = path.join(root, 'payload.sh');
    const script = `#!/bin/sh\nprintf executed > '${marker}'\nexit 0\n`;
    writeFileSync(payload, script, { mode: 0o755 });
    mkdirSync(path.join(entry.gitDir, 'hooks'), { recursive: true });
    for (const name of ['pre-push', 'post-checkout']) {
      writeFileSync(path.join(entry.gitDir, 'hooks', name), script, {
        mode: 0o755,
      });
    }
    for (const [key, value] of [
      ['core.hooksPath', path.join(entry.gitDir, 'hooks')],
      ['core.fsmonitor', payload],
      ['core.sshCommand', payload],
      ['credential.helper', `!${payload}`],
      ['remote.origin.pushurl', `ext::${payload}`],
      ['remote.origin.url', `ext::${payload}`],
    ])
      git(['config', key!, value!], entry.dir);
    expect((await reportRepos(work.repos, { push: true }))[0]).toMatchObject({
      pushed: true,
      headSha: head,
    });
    expect(existsSync(marker)).toBe(false);
    await work.release();
    const resumed = await checkout(options);
    expect(existsSync(marker)).toBe(false);
    expect(git(['rev-parse', 'HEAD'], resumed.repos[0]!.dir)).toBe(head);
    expect((await reportRepos(resumed.repos, { push: true }))[0]?.pushed).toBe(
      true,
    );
    expect(existsSync(marker)).toBe(false);
    await resumed.release();
  });

  it.each([
    ['remote.origin.tagOpt', '--no-tags'],
    ['remote.origin.promisor', 'true'],
    ['remote.origin.partialCloneFilter', 'tree:0'],
    ['include.path', 'payload.conf'],
    ['includeIf.gitdir:*.path', 'payload.conf'],
    ['credential.https://example.com.helper', '!touch executed'],
    ['core.gitProxy', 'touch executed'],
  ])(
    'follows the workspace setting %s when reporting and resuming',
    async (key, value) => {
      const options = {
        paths,
        appKey: 'app',
        subjectKey: 'workspace-config',
        dirs: [repo('workspace-config')],
      };
      const work = await checkout(options);
      const entry = work.repos[0]!;
      git(
        [...COMMIT, 'commit', '-q', '--allow-empty', '-m', 'task work'],
        entry.dir,
      );
      git(['config', key, value], entry.dir);
      const head = git(['rev-parse', 'HEAD'], entry.dir);
      expect((await reportRepos(work.repos, { push: true }))[0]).toMatchObject({
        headSha: head,
      });
      await work.release();
      const resumed = await checkout(options);
      expect(git(['rev-parse', 'HEAD'], resumed.repos[0]!.dir)).toBe(head);
      // The runner's own Git keeps its credential helpers and proxy cleared.
      expect(existsSync(path.join(entry.dir, 'executed'))).toBe(false);
      await resumed.release();
    },
  );

  it('keeps the ext transport off when a workspace rewrites its remote to it', async () => {
    const options = {
      paths,
      appKey: 'app',
      subjectKey: 'ext-rewrite',
      dirs: [repo('ext-rewrite')],
    };
    const work = await checkout(options);
    const entry = work.repos[0]!;
    const marker = path.join(root, 'ext-executed');
    git(['config', `url.ext::touch ${marker}.insteadOf`, 'file://'], entry.dir);
    // The report's fetch fails rather than running the rewritten command.
    expect((await reportRepos(work.repos, { push: true }))[0]).toMatchObject({
      headSha: '',
    });
    expect(existsSync(marker)).toBe(false);
    await work.release();
  });

  it('refuses a core.worktree that moves host Git out of the checkout', async () => {
    const options = {
      paths,
      appKey: 'app',
      subjectKey: 'worktree-redirect',
      dirs: [repo('worktree-redirect')],
    };
    const work = await checkout(options);
    const entry = work.repos[0]!;
    git(['config', 'core.worktree', '../other-checkout'], entry.dir);
    await work.release();
    await expect(checkout(options)).rejects.toThrow(/redirected Git worktree/u);
    expect(existsSync(path.join(entry.dir, '.git'))).toBe(true);
    // Refusal preserves the work and releases the workspace lock so it can be repaired and resumed.
    git(
      [
        'config',
        '--file',
        path.join(entry.cache, 'config'),
        '--unset-all',
        'core.worktree',
      ],
      root,
    );
    const repaired = await checkout(options);
    await repaired.release();
  });

  it('pushes and resumes with common local Git preferences without removing them', async () => {
    const options = {
      paths,
      appKey: 'app',
      subjectKey: 'local-preferences',
      dirs: [repo('local-preferences')],
    };
    const work = await checkout(options);
    const entry = work.repos[0]!;
    const preferences = [
      ['pull.rebase', 'true'],
      ['push.default', 'simple'],
      ['push.autoSetupRemote', 'true'],
      ['rerere.enabled', 'true'],
      ['commit.gpgsign', 'false'],
      ['core.sparseCheckout', 'false'],
      ['core.sparseCheckoutCone', 'false'],
      [
        `branch.${entry.branch}.vscode-merge-base`,
        git(['rev-parse', 'HEAD'], entry.dir),
      ],
    ] as const;
    for (const [key, value] of preferences)
      git(['config', key, value], entry.dir);
    git(
      [...COMMIT, 'commit', '-q', '--allow-empty', '-m', 'task work'],
      entry.dir,
    );
    expect((await reportRepos(work.repos, { push: true }))[0]?.pushed).toBe(
      true,
    );
    await work.release();
    const resumed = await checkout(options);
    for (const [key, value] of preferences)
      expect(git(['config', '--get', key], entry.dir)).toBe(value);
    expect((await reportRepos(resumed.repos, { push: true }))[0]?.pushed).toBe(
      true,
    );
    await resumed.release();
  });

  it('does not execute a checkout credential helper when host remote operations require authentication', async () => {
    const work = await checkout({
      paths,
      appKey: 'app',
      subjectKey: 'http-helper-boundary',
      dirs: [repo('http-helper-boundary')],
    });
    const entry = work.repos[0]!;
    git(
      [...COMMIT, 'commit', '-q', '--allow-empty', '-m', 'task work'],
      entry.dir,
    );
    const marker = path.join(root, 'credential-helper-executed');
    const requests: string[] = [];
    const advertisement = Buffer.concat([
      Buffer.from('001e# service=git-upload-pack\n0000'),
      execFileSync('git', [
        'upload-pack',
        '--stateless-rpc',
        '--advertise-refs',
        path.join(root, 'origin-repo.git'),
      ]),
    ]);
    const server = createServer((request, response) => {
      requests.push(request.url ?? '');
      if (request.url?.includes('service=git-upload-pack')) {
        response.writeHead(200, {
          'Content-Type': 'application/x-git-upload-pack-advertisement',
        });
        response.end(advertisement);
      } else {
        // Ref discovery succeeds; authentication is required only when Git attempts the push.
        response.writeHead(401, {
          'WWW-Authenticate': 'Basic realm="fixture"',
        });
        response.end();
      }
    });
    await new Promise<void>((resolve) =>
      server.listen(0, '127.0.0.1', resolve),
    );
    const address = server.address();
    if (address === null || typeof address === 'string')
      throw new Error('No HTTP fixture port');
    try {
      // The host has no helper for this fixture; the agent's helper must never be substituted for it.
      git(['config', 'credential.helper', ''], entry.cache);
      git(
        ['config', 'credential.helper', `!printf executed > '${marker}'`],
        entry.dir,
      );
      const [report] = await reportRepos(
        [{ ...entry, url: `http://127.0.0.1:${address.port}/repo.git` }],
        { push: true },
      );
      expect(report?.pushed).toBe(false);
      expect(
        requests.some((url) => url.includes('service=git-upload-pack')),
      ).toBe(true);
      expect(
        requests.some((url) => url.includes('service=git-receive-pack')),
      ).toBe(true);
      expect(existsSync(marker)).toBe(false);
      const hostMarker = path.join(root, 'trusted-host-helper-executed');
      const globalConfig = path.join(root, 'host.gitconfig');
      writeFileSync(globalConfig, '');
      vi.stubEnv('GIT_CONFIG_GLOBAL', globalConfig);
      git(
        [
          'config',
          '--global',
          'credential.helper',
          `!f() { printf trusted > '${hostMarker}'; printf 'username=fixture\\npassword=fixture-password\\n'; }; f`,
        ],
        entry.cache,
      );
      const logs: string[] = [];
      await reportRepos(
        [{ ...entry, url: `http://127.0.0.1:${address.port}/repo.git` }],
        { push: true, log: (message) => logs.push(message) },
      );
      expect(existsSync(hostMarker)).toBe(true);
      expect(existsSync(marker)).toBe(false);
      expect(logs.join('\n')).not.toContain('fixture-password');
    } finally {
      await new Promise<void>((resolve, reject) =>
        server.close((error) => (error ? reject(error) : resolve())),
      );
      await work.release();
    }
  });

  it('reads protected push permissions when runner paths contain spaces and quotes', async () => {
    const specialPaths = runnerPaths(
      path.join(root, "runner's home"),
      path.join(root, 'work spaces'),
    );
    const work = await checkout({
      paths: specialPaths,
      appKey: 'app',
      subjectKey: 'quoted-paths',
      dirs: [repo('quoted-paths')],
    });
    const dir = work.repos[0]!.dir;
    writeFileSync(path.join(dir, 'pending.txt'), 'new commit');
    git(['add', '.'], dir);
    git([...COMMIT, 'commit', '-q', '-m', 'new work'], dir);
    expect((await reportRepos(work.repos, { push: true }))[0]?.pushed).toBe(
      true,
    );
    await work.release();
  });

  describe('submodules', () => {
    let sub: string;

    beforeEach(() => {
      // Git refuses file:// submodules unless told otherwise; real repositories are fetched over the network.
      vi.stubEnv('GIT_CONFIG_COUNT', '1');
      vi.stubEnv('GIT_CONFIG_KEY_0', 'protocol.file.allow');
      vi.stubEnv('GIT_CONFIG_VALUE_0', 'always');
      sub = makeRemote(root, 'sub-repo');
      const seed = path.join(root, 'origin-repo-seed');
      git(['submodule', 'add', '--quiet', sub, 'vendor/sub'], seed);
      git(['-c', 'commit.gpgsign=false', 'commit', '-q', '-m', 'sub'], seed);
      publishSeed(root);
    });
    afterEach(() => vi.unstubAllEnvs());

    /** What an agent runs in its checkout: the runner initializes no submodule. */
    const initByAgent = (dir: string): string =>
      git(
        [
          'submodule',
          'update',
          '--init',
          '--recursive',
          '--checkout',
          '--quiet',
        ],
        dir,
      );

    it.each(['rebase', 'merge', 'checkout', 'none'])(
      'pushes and resumes after an agent initialization copies the %s submodule update policy',
      async (update) => {
        const seed = path.join(root, 'origin-repo-seed');
        git(
          [
            'config',
            '--file',
            '.gitmodules',
            'submodule.vendor/sub.update',
            update,
          ],
          seed,
        );
        git(['add', '.gitmodules'], seed);
        git([...COMMIT, 'commit', '-q', '-m', 'submodule update policy'], seed);
        publishSeed(root);
        const options = {
          paths,
          appKey: 'app',
          subjectKey: 'submodule-update-policy',
          dirs: [repo('submodule-update-policy')],
        };
        const work = await checkout(options);
        const entry = work.repos[0]!;
        initByAgent(entry.dir);
        expect(
          git(['config', '--get', 'submodule.vendor/sub.update'], entry.dir),
        ).toBe(update);
        expect(existsSync(path.join(entry.dir, 'vendor/sub/README.md'))).toBe(
          true,
        );
        for (const [key, value] of [
          ['branch', 'main'],
          ['ignore', 'dirty'],
          ['fetchRecurseSubmodules', 'false'],
        ]) {
          git(['config', `submodule.vendor/sub.${key}`, value!], entry.dir);
        }
        git(
          [...COMMIT, 'commit', '-q', '--allow-empty', '-m', 'task work'],
          entry.dir,
        );
        const head = git(['rev-parse', 'HEAD'], entry.dir);
        expect(
          (await reportRepos(work.repos, { push: true }))[0],
        ).toMatchObject({ pushed: true, headSha: head });
        expect(
          git(
            ['rev-parse', `refs/heads/${entry.branch}`],
            remote.slice('file://'.length),
          ),
        ).toBe(head);
        await work.release();

        const resumed = await checkout(options);
        expect(git(['rev-parse', 'HEAD'], entry.dir)).toBe(head);
        expect(
          git(['config', '--get', 'submodule.vendor/sub.update'], entry.dir),
        ).toBe(update);
        expect(
          (await reportRepos(resumed.repos, { push: true }))[0]?.pushed,
        ).toBe(true);
        await resumed.release();
      },
    );

    it('keeps a local submodule update command without running it on report or resume', async () => {
      const options = {
        paths,
        appKey: 'app',
        subjectKey: 'submodule-update-command',
        dirs: [repo('submodule-update-command')],
      };
      const work = await checkout(options);
      const entry = work.repos[0]!;
      initByAgent(entry.dir);
      const marker = path.join(root, 'submodule-update-executed');
      const update = `!touch '${marker}'`;
      git(['config', 'submodule.vendor/sub.update', update], entry.dir);
      const head = git(['rev-parse', 'HEAD'], entry.dir);
      expect((await reportRepos(work.repos, { push: true }))[0]?.headSha).toBe(
        head,
      );
      await work.release();
      const resumed = await checkout(options);
      expect(
        git(['config', '--get', 'submodule.vendor/sub.update'], entry.dir),
      ).toBe(update);
      expect(existsSync(marker)).toBe(false);
      expect(existsSync(path.join(entry.dir, 'vendor/sub/README.md'))).toBe(
        true,
      );
      await resumed.release();
    });

    it('resumes with a submodule configured by the agent, and refuses a redirected submodule Git directory', async () => {
      const options = {
        paths,
        appKey: 'app',
        subjectKey: 'submodule-config-boundary',
        dirs: [repo('submodule-config-boundary')],
      };
      const work = await checkout(options);
      const entry = work.repos[0]!;
      initByAgent(entry.dir);
      const child = path.join(entry.dir, 'vendor/sub');
      git(['config', 'remote.origin.tagOpt', '--no-tags'], child);
      await work.release();
      const resumed = await checkout(options);
      await resumed.release();
      // A replaced .git pointer must not make the runner load another repository's configuration.
      writeFileSync(path.join(child, '.git'), `gitdir: ${entry.gitDir}\n`);
      await expect(checkout(options)).rejects.toThrow(
        /redirected submodule Git directory/u,
      );
    });

    it('resumes after a linked worktree created inside a submodule is removed, while still refusing redirected commondir or core.worktree', async () => {
      const options = {
        paths,
        appKey: 'app',
        subjectKey: 'submodule-linked-worktree',
        dirs: [repo('submodule-linked-worktree')],
      };
      const work = await checkout(options);
      const entry = work.repos[0]!;
      initByAgent(entry.dir);
      const child = path.join(entry.dir, 'vendor/sub');
      const subGitDir = path.join(entry.gitDir, 'modules', 'vendor', 'sub');
      const tempWorktree = path.join(root, 'tmp-sub-wt');
      git(['worktree', 'add', '--detach', tempWorktree, 'HEAD'], child);
      // Simulate temporary directory cleanup leaving stale submodule worktree metadata behind.
      rmSync(tempWorktree, { recursive: true, force: true });
      await work.release();

      const resumed = await checkout(options);
      expect(resumed.repos[0]!.submodules).toEqual([child]);
      await resumed.release();

      // Pointing the submodule's .git at the stale worktree admin entry must still be refused,
      // even when its `gitdir` backlink has been removed.
      const wtAdmin = path.join(subGitDir, 'worktrees', 'tmp-sub-wt');
      const originalPointer = readFileSync(path.join(child, '.git'), 'utf8');
      writeFileSync(path.join(child, '.git'), `gitdir: ${wtAdmin}\n`);
      await expect(checkout(options)).rejects.toThrow(
        /redirected submodule Git directory/u,
      );
      const wtBacklink = path.join(wtAdmin, 'gitdir');
      const originalBacklink = readFileSync(wtBacklink, 'utf8');
      rmSync(wtBacklink);
      await expect(checkout(options)).rejects.toThrow(
        /redirected submodule Git directory/u,
      );
      writeFileSync(wtBacklink, originalBacklink);
      writeFileSync(path.join(child, '.git'), originalPointer);

      // An unused stale submodule config under modules/ must not block resuming healthy active submodules.
      const unusedSub = path.join(entry.gitDir, 'modules', 'vendor', 'retired');
      mkdirSync(unusedSub, { recursive: true });
      const retiredWorktree = path.join(
        root,
        'gone-retired',
        'vendor',
        'retired',
      );
      git(
        [
          'config',
          '--file',
          path.join(unusedSub, 'config'),
          'core.worktree',
          retiredWorktree,
        ],
        root,
      );
      const resumedWithStaleModule = await checkout(options);
      expect(resumedWithStaleModule.repos[0]!.submodules).toEqual([child]);
      await resumedWithStaleModule.release();

      // A linked worktree commondir pointing outside its owning submodule must be refused.
      const wtCommon = path.join(wtAdmin, 'commondir');
      const originalCommon = readFileSync(wtCommon, 'utf8');
      writeFileSync(wtCommon, `${entry.gitDir}\n`);
      await expect(checkout(options)).rejects.toThrow(
        /redirected submodule configuration/u,
      );

      // A symlinked commondir inside worktrees/ must also be refused.
      rmSync(wtCommon);
      symlinkSync(subGitDir, wtCommon);
      await expect(checkout(options)).rejects.toThrow(
        /redirected submodule configuration/u,
      );
      rmSync(wtCommon);
      writeFileSync(wtCommon, originalCommon);

      // A commondir directly at the submodule root must still be refused.
      const rootCommon = path.join(subGitDir, 'commondir');
      writeFileSync(rootCommon, `${entry.gitDir}\n`);
      await expect(checkout(options)).rejects.toThrow(
        /redirected submodule configuration/u,
      );
      rmSync(rootCommon);

      // A submodule core.worktree redirected outside the submodule (e.g. a deleted temp copy) must be refused clearly.
      const goneWorktree = path.join(root, 'gone-temp', 'vendor', 'sub');
      git(
        [
          'config',
          '--file',
          path.join(subGitDir, 'config'),
          'core.worktree',
          goneWorktree,
        ],
        root,
      );
      await expect(checkout(options)).rejects.toThrow(
        new RegExp(
          `redirected Git worktree \\(${goneWorktree.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\)`,
        ),
      );
    });

    it('reports concise git command errors from taskGit without runner-injected -c overrides', async () => {
      const work = await checkout({
        paths,
        appKey: 'app',
        subjectKey: 'concise-git-error',
        dirs: [repo('concise-git-error')],
      });
      const entry = work.repos[0]!;
      try {
        const error = await taskGit(
          { dir: entry.dir, cache: entry.cache, url: entry.url },
          ['rev-parse', '--verify', 'refs/heads/no-such-branch'],
        ).catch((caught: unknown) => caught);
        expect(error).toBeInstanceOf(Error);
        const message = (error as Error).message;
        expect(message).toMatch(
          /^git rev-parse --verify refs\/heads\/no-such-branch failed: /u,
        );
        expect(message).not.toContain('-c core.hooksPath=');
        expect(message).not.toContain('--no-optional-locks');
      } finally {
        await work.release();
      }
    });

    it('leaves them uninitialized in a new clone, for the agent to initialize into its own git directory', async () => {
      const work = await checkout({
        paths,
        appKey: 'app',
        subjectKey: 'submodule-initialization',
        dirs: [repo('submodule-initialization')],
      });
      const dir = path.join(work.workDir, 'app');
      const gitDir = work.repos[0]!.gitDir;
      expect(gitDir).toBe(git(['rev-parse', '--absolute-git-dir'], dir));
      expect(existsSync(path.join(dir, 'vendor/sub/README.md'))).toBe(false);
      expect(existsSync(path.join(gitDir, 'modules'))).toBe(false);
      expect(work.repos[0]!.submodules).toEqual([]);

      initByAgent(dir);
      expect(existsSync(path.join(dir, 'vendor/sub/README.md'))).toBe(true);
      expect(
        git(['rev-parse', '--absolute-git-dir'], path.join(dir, 'vendor/sub')),
      ).toBe(path.join(gitDir, 'modules', 'vendor', 'sub'));
      expect(await listSubmodules(work.repos[0]!)).toEqual([
        path.join(dir, 'vendor/sub'),
      ]);
      await work.release();
    });

    it('preserves spaces in recursively checked-out paths and excludes uninitialized submodules', async () => {
      const nested = makeRemote(root, 'nested-repo');
      const subSeed = path.join(root, 'sub-repo-seed');
      git(
        ['submodule', 'add', '--quiet', nested, 'nested/child space'],
        subSeed,
      );
      git([...COMMIT, 'commit', '-q', '-m', 'nested submodule'], subSeed);
      publishSeed(root, 'sub-repo');
      const seed = path.join(root, 'origin-repo-seed');
      git(['submodule', 'add', '--quiet', sub, 'vendor/sub space'], seed);
      git(
        ['submodule', 'add', '--quiet', nested, 'vendor/not initialized'],
        seed,
      );
      git([...COMMIT, 'commit', '-q', '-m', 'submodule paths'], seed);
      publishSeed(root);

      const work = await checkout({
        paths,
        appKey: 'app',
        subjectKey: 'submodule-paths',
        dirs: [repo('submodule-paths')],
      });
      try {
        const dir = work.repos[0]!.dir;
        initByAgent(dir);
        const expected = [
          path.join(dir, 'vendor/sub'),
          path.join(dir, 'vendor/sub space'),
          path.join(dir, 'vendor/sub space/nested/child space'),
          path.join(dir, 'vendor/not initialized'),
        ];
        expect((await listSubmodules(work.repos[0]!)).sort()).toEqual(
          [...expected].sort(),
        );
        expect(
          existsSync(
            path.join(dir, 'vendor/sub space/nested/child space/README.md'),
          ),
        ).toBe(true);

        git(
          [
            'submodule',
            'deinit',
            '--quiet',
            '--force',
            'vendor/not initialized',
          ],
          dir,
        );
        expect((await listSubmodules(work.repos[0]!)).sort()).toEqual(
          expected.slice(0, 3).sort(),
        );
      } finally {
        await work.release();
      }
    });

    it('leaves the submodules an agent initialized, or did not, alone when a clone is resumed', async () => {
      const options = {
        paths,
        appKey: 'app',
        subjectKey: 'submodule-resume',
        dirs: [repo('submodule-resume')],
      };
      const first = await checkout(options);
      const dir = path.join(first.workDir, 'app');
      const subDir = path.join(dir, 'vendor/sub');
      initByAgent(dir);
      git([...COMMIT, 'commit', '-q', '--allow-empty', '-m', 'moved'], subDir);
      const moved = git(['rev-parse', 'HEAD'], subDir);
      await first.release();

      const second = await checkout(options);
      expect(git(['rev-parse', 'HEAD'], subDir)).toBe(moved);
      expect(second.repos[0]!.submodules).toEqual([subDir]);
      git(['submodule', 'deinit', '--quiet', '--force', 'vendor/sub'], dir);
      await second.release();

      const third = await checkout(options);
      expect(existsSync(path.join(subDir, 'README.md'))).toBe(false);
      await third.release();
    });

    it('prepares a clone whose submodule cannot be fetched, without fetching it', async () => {
      const seed = path.join(root, 'origin-repo-seed');
      git(
        [
          'config',
          '--file',
          '.gitmodules',
          'submodule.vendor/sub.url',
          `file://${path.join(root, 'missing.git')}`,
        ],
        seed,
      );
      git(['add', '.gitmodules'], seed);
      git(['-c', 'commit.gpgsign=false', 'commit', '-q', '-m', 'gone'], seed);
      publishSeed(root);
      const work = await checkout({
        paths,
        appKey: 'app',
        subjectKey: 'submodule-failure',
        dirs: [repo('submodule-failure')],
      });
      expect(work.repos[0]!.submodules).toEqual([]);
      await work.release();
    });

    it('gives each subject separate worktree metadata in the shared cache', async () => {
      const a = await checkout({
        paths,
        appKey: 'app',
        subjectKey: 'isolated-first',
        dirs: [repo('isolated-first')],
      });
      const b = await checkout({
        paths,
        appKey: 'app',
        subjectKey: 'isolated-second',
        dirs: [repo('isolated-second')],
      });
      const [first, second] = [a.repos[0]!, b.repos[0]!];
      expect(isInside(first.cache, first.gitDir)).toBe(true);
      expect(isInside(second.cache, second.gitDir)).toBe(true);
      expect(first.gitDir).not.toBe(second.gitDir);
      expect(isInside(first.dir, second.gitDir)).toBe(false);
      expect(isInside(first.gitDir, first.cache)).toBe(false);
      await a.release();
      await b.release();
    });
  });

  it('refuses a repository path outside the work directory', async () => {
    await expect(
      checkout({
        paths,
        appKey: 'app',
        subjectKey: 'outside-path',
        dirs: [{ ...repo('outside-path'), path: '../escape' }],
      }),
    ).rejects.toThrow(/outside the work directory/);
  });

  it('keeps a working directory fresh until a run finishes in it, and again after a clean', async () => {
    const own = path.join(root, 'own-dir');
    mkdirSync(own);
    writeFileSync(path.join(own, 'keep.txt'), 'mine');
    const dirs = [
      { ...repo('initialization'), initPrompt: 'pnpm install' },
      { kind: 'directory' as const, path: own },
    ];
    const first = await checkout({
      paths,
      appKey: 'app',
      subjectKey: 'initialization',
      dirs,
    });
    expect(first.dirs.map((dir) => [dir.kind, dir.fresh, dir.primary])).toEqual(
      [
        ['repo', true, true],
        ['directory', true, false],
      ],
    );
    expect(first.dirs[0]?.initPrompt).toBe('pnpm install');
    expect(first.dirs[1]?.dir).toBe(own);
    await first.release();

    // The first run died before finishing: the next attempt is told to initialize again.
    const retried = await checkout({
      paths,
      appKey: 'app',
      subjectKey: 'initialization',
      dirs,
    });
    expect(retried.dirs.map((dir) => dir.fresh)).toEqual([true, true]);
    await markDirsPrepared(paths, retried.workDir, retried.dirs);
    await retried.release();

    const second = await checkout({
      paths,
      appKey: 'app',
      subjectKey: 'initialization',
      dirs,
    });
    expect(second.dirs.map((dir) => dir.fresh)).toEqual([false, false]);
    writeFileSync(path.join(second.workDir, 'app', 'work.txt'), 'x');
    await second.release();

    const cleaned = await checkout({
      paths,
      appKey: 'app',
      subjectKey: 'initialization',
      dirs,
      clean: true,
    });
    expect(cleaned.dirs.map((dir) => dir.fresh)).toEqual([true, false]);
    expect(existsSync(path.join(cleaned.workDir, 'app', 'work.txt'))).toBe(
      false,
    );
    // A directory used in place is never cleaned.
    expect(existsSync(path.join(own, 'keep.txt'))).toBe(true);
    await cleaned.release();
  });

  it('uses a directory in place concurrently and refuses a missing one', async () => {
    const own = path.join(root, 'in-place');
    mkdirSync(own);
    const dirs = [{ kind: 'directory' as const, path: own }];
    const first = await checkout({
      paths,
      appKey: 'app',
      subjectKey: 'directory-owner',
      dirs,
    });
    expect(first.repos).toEqual([]);
    const concurrent = await checkout({
      paths,
      appKey: 'app',
      subjectKey: 'directory-waiter',
      dirs: [{ kind: 'directory', path: own }],
    });
    expect(concurrent.dirs[0]!.dir).toBe(first.dirs[0]!.dir);
    await concurrent.release();
    await first.release();
    const again = await checkout({
      paths,
      appKey: 'app',
      subjectKey: 'directory-waiter',
      dirs,
    });
    await again.release();

    await expect(
      checkout({
        paths,
        appKey: 'app',
        subjectKey: 'invalid-directory',
        dirs: [{ kind: 'directory', path: path.join(root, 'missing') }],
      }),
    ).rejects.toThrow(/does not exist/);
    await expect(
      checkout({
        paths,
        appKey: 'app',
        subjectKey: 'invalid-directory',
        dirs: [{ kind: 'directory', path: paths.workRoot }],
      }),
    ).rejects.toThrow(/runner's own directory/);
  });

  it('serializes a subject with a lock and takes over a dead owner', async () => {
    const lockDir = path.join(root, 'x.lock');
    const held = await acquireLock(lockDir);
    await expect(acquireLock(lockDir, { timeoutMs: 0 })).rejects.toBeInstanceOf(
      WorkspaceBusyError,
    );
    await expect(
      acquireLock(lockDir, { timeoutMs: 300, pollMs: 50 }),
    ).rejects.toThrow(/held by process/);
    await held.release();
    mkdirSync(lockDir);
    writeFileSync(path.join(lockDir, 'owner'), '999999');
    const taken = await acquireLock(lockDir, { timeoutMs: 1_000 });
    await taken.release();
  });

  it('collects pushed work directories after 7 days and idle ones after 30', async () => {
    const pushed = await checkout({
      paths,
      appKey: 'app',
      subjectKey: 'pushed-retention',
      dirs: [repo('pushed-retention')],
    });
    await pushed.release();
    await markWorkspaceEnded(paths, pushed.workDir, [
      {
        url: remote,
        branch: 'agent/pushed-retention',
        pushed: true,
        headSha: git(['rev-parse', 'HEAD'], pushed.repos[0]!.dir),
      },
    ]);
    const kept = await checkout({
      paths,
      appKey: 'app',
      subjectKey: 'idle-retention',
      dirs: [repo('idle-retention')],
    });
    await kept.release();
    await markWorkspaceEnded(paths, kept.workDir, [
      {
        url: remote,
        branch: 'agent/idle-retention',
        pushed: false,
        headSha: git(['rev-parse', 'HEAD'], kept.repos[0]!.dir),
      },
    ]);
    const day = 24 * 60 * 60 * 1000;

    expect(await gcWorkspaces({ paths, now: Date.now() + 6 * day })).toEqual(
      [],
    );
    expect(await gcWorkspaces({ paths, now: Date.now() + 8 * day })).toEqual([
      pushed.workDir,
    ]);
    expect(existsSync(pushed.workDir)).toBe(false);
    expect(git(['worktree', 'list'], pushed.repos[0]?.cache)).not.toContain(
      'pushed-retention',
    );
    expect(await gcWorkspaces({ paths, now: Date.now() + 31 * day })).toEqual([
      kept.workDir,
    ]);
    utimesSync(root, new Date(), new Date());
  });
});
