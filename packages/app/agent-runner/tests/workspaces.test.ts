import { resolveMinFreeDisk } from '../src/lib/config.ts';
import { deliverFixtureRepos as reportRepos } from './delivery-fixture.ts';
// Collecting working directories: what is counted as unpushed, which directories the application's word and a low disk
// remove, and which are never removed.
import {
  existsSync,
  mkdirSync,
  readFileSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  acquireLock,
  cachePath,
  checkout,
  checkWorkspaceGit,
  gcWorkspaces,
  legacyMetaPath,
  markWorkspaceEnded,
  readWorkspaceMeta,
  workspaceRecordPath,
  type Checkout,
  type WorkspaceMeta,
} from '../src/core/checkout.ts';
import { isInside } from '../src/lib/paths.ts';
import {
  collectWorkspaces,
  applyDecisions,
  removePlanned,
  lowOnDisk,
  planRemovals,
  readDisk,
  scanWorkspaces,
  workspaceDisk,
  workspacesRequest,
  type ReadDisk,
  type WorkspaceEntry,
} from '../src/core/workspaces.ts';
import { runnerPaths, type RunnerPaths } from '../src/lib/home.ts';
import {
  formatFreeSpace,
  formatSize,
  minFreeBytes,
  parseAge,
  parseFreeSpace,
  parseSize,
} from '../src/lib/size.ts';
import type {
  WorkspacesRequest,
  WorkspacesResponse,
} from '../src/protocol/index.ts';
import { git, makeRemote, publishSeed, removeDir, tempDir } from './helpers.ts';

const GB = 1024 ** 3;

/** A 100 GB disk with `free` free, and `perRemoval` more for each of `dirs` that is gone. */
const fakeDisk = (
  free: number,
  dirs: readonly string[] = [],
  perRemoval = 0,
): ReadDisk & { reads: number } => {
  const read = Object.assign(
    () => {
      read.reads += 1;
      return Promise.resolve({
        totalBytes: 100 * GB,
        freeBytes:
          free + dirs.filter((dir) => !existsSync(dir)).length * perRemoval,
      });
    },
    { reads: 0 },
  );
  return read;
};

const COMMIT = [
  '-c',
  'user.name=A',
  '-c',
  'user.email=a@example.com',
  '-c',
  'commit.gpgsign=false',
];

describe('working directories', () => {
  let root: string;
  let paths: RunnerPaths;
  let remote: string;

  beforeEach(() => {
    root = tempDir('nocobase-runner-workspaces-');
    paths = runnerPaths(path.join(root, 'home'), path.join(root, 'work'));
    remote = makeRemote(root);
  });
  afterEach(() => removeDir(root));

  /** A finished run of `key` in its own directory: checked out, released, ended with `pushed`. */
  const finishedRun = async (
    key: string,
    runId: string,
    work?: (dir: string) => void,
  ): Promise<Checkout> => {
    const prepared = await checkout({
      paths,
      appKey: 'acme',
      subjectKey: key,
      runId,
      dirs: [
        {
          kind: 'repo',
          url: remote,
          defaultBranch: 'main',
          branch: `agent/${key}`,
          path: 'app',
        },
      ],
    });
    work?.(path.join(prepared.workDir, 'app'));
    const reports = await reportRepos(prepared.repos, { push: true });
    await prepared.release();
    await markWorkspaceEnded(paths, prepared.workDir, reports);
    return prepared;
  };

  const commit = (dir: string, file: string) => {
    writeFileSync(path.join(dir, file), `${file}\n`);
    git(['add', file], dir);
    git([...COMMIT, 'commit', '--quiet', '-m', file], dir);
  };

  const meta = (workDir: string): WorkspaceMeta =>
    JSON.parse(
      readFileSync(workspaceRecordPath(paths, workDir), 'utf8'),
    ) as WorkspaceMeta;

  /** What an agent may write in its work directory, posing as the runner's record. */
  const forgeRecord = (workDir: string, record: Record<string, unknown>) => {
    mkdirSync(path.dirname(legacyMetaPath(workDir)), { recursive: true });
    writeFileSync(legacyMetaPath(workDir), JSON.stringify(record));
  };

  /** A reporter that answers `answer` and keeps what it was told. */
  const reporter = (answer: Partial<WorkspacesResponse>) => {
    const requests: WorkspacesRequest[] = [];
    const report = (request: WorkspacesRequest) => {
      requests.push(request);
      return Promise.resolve({
        remove: answer.remove ?? [],
        keep: answer.keep ?? [],
      });
    };
    return { requests, reporters: new Map([['acme', report]]) };
  };

  it('takes a directory as ended only for this report, and then removes it whatever it holds', async () => {
    const done = await finishedRun('TASK-1', 'run-1');
    const dir = path.join(done.workDir, 'app');
    writeFileSync(path.join(dir, 'scratch.txt'), 'scratch');
    commit(dir, 'local.txt');
    const entries = await scanWorkspaces(paths, { force: true });
    expect(entries[0]?.unpushed).toBe(true);
    const request = workspacesRequest(entries, 'acme', undefined, true);
    const decision = {
      reportId: request.reportId!,
      workDir: done.workDir,
      runId: 'run-1',
      lastUsedAt: entries[0]!.lastUsedAt,
      settled: true,
      reason: 'settled' as const,
      commits: [],
    };
    await applyDecisions(paths, entries, 'acme', {
      remove: [],
      keep: [],
      decisions: [{ ...decision, reportId: 'stale' }],
    });
    expect(entries[0]?.status).toBe('unknown');
    const logs: string[] = [];
    await applyDecisions(
      paths,
      entries,
      'acme',
      { remove: [], keep: [], decisions: [decision] },
      (message) => logs.push(message),
    );
    expect(entries[0]).toMatchObject({
      status: 'ended',
      unpushed: true,
      cleanup: {
        reportId: request.reportId,
        reason: 'allowed',
        discardsUntracked: true,
      },
    });
    expect(logs).toEqual([]);
    expect(planRemovals(entries).remove).toHaveLength(1);
    // A run used it since it was reported: kept, whatever the decision said.
    const record = meta(done.workDir);
    writeFileSync(
      workspaceRecordPath(paths, done.workDir),
      JSON.stringify({ ...record, lastUsedAt: new Date().toISOString() }),
    );
    expect(await removePlanned(paths, entries[0]!)).toBe('changed');
    expect(existsSync(done.workDir)).toBe(true);
    writeFileSync(
      workspaceRecordPath(paths, done.workDir),
      JSON.stringify(record),
    );
    expect(await removePlanned(paths, entries[0]!)).toBeUndefined();
    expect(existsSync(done.workDir)).toBe(false);
    expect(existsSync(workspaceRecordPath(paths, done.workDir))).toBe(false);
  });

  it('counts submodule commits as unpushed even when the parent records their gitlink', async () => {
    vi.stubEnv('GIT_CONFIG_COUNT', '1');
    vi.stubEnv('GIT_CONFIG_KEY_0', 'protocol.file.allow');
    vi.stubEnv('GIT_CONFIG_VALUE_0', 'always');
    try {
      const sub = makeRemote(root, 'sub-repo');
      const seed = path.join(root, 'origin-repo-seed');
      git(['submodule', 'add', '--quiet', sub, 'vendor/sub'], seed);
      git([...COMMIT, 'commit', '-q', '-m', 'submodule'], seed);
      publishSeed(root);
      const done = await finishedRun('TASK-1', 'run-1');
      const dir = path.join(done.workDir, 'app');
      const child = path.join(dir, 'vendor/sub');
      // The runner leaves submodules alone; the agent initializes them.
      expect(existsSync(path.join(child, 'README.md'))).toBe(false);
      git(['submodule', 'update', '--init', '--quiet'], dir);
      expect(await checkWorkspaceGit(done.workDir, meta(done.workDir))).toEqual(
        { reason: 'allowed', discardsUntracked: false },
      );
      writeFileSync(path.join(child, 'draft.md'), 'draft');
      expect(
        (await checkWorkspaceGit(done.workDir, meta(done.workDir))).reason,
      ).toBe('unpushed');
      unlinkSync(path.join(child, 'draft.md'));
      commit(child, 'local.txt');
      git(['add', 'vendor/sub'], dir);
      git([...COMMIT, 'commit', '-q', '-m', 'record submodule'], dir);
      git(['push', '--quiet', 'origin', 'HEAD:agent/TASK-1'], dir);
      const record = {
        ...meta(done.workDir),
        legacy: true as const,
      };
      expect((await checkWorkspaceGit(done.workDir, record)).reason).toBe(
        'unpushed',
      );
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it('records the last run, and checks unpushed work once the run is over', async () => {
    const done = await finishedRun('TASK-1', 'run-1', (dir) =>
      commit(dir, 'a.txt'),
    );
    expect(meta(done.workDir).lastRunId).toBe('run-1');
    const [entry] = await scanWorkspaces(paths);
    expect(entry).toMatchObject({
      workDir: done.workDir,
      appKey: 'acme',
      subjectKey: 'TASK-1',
      lastRunId: 'run-1',
      unpushed: false,
      inUse: false,
    });
    expect(meta(done.workDir)).toMatchObject({ unpushed: false });
    expect(meta(done.workDir).measuredAt).toBeDefined();
  });

  it('counts uncommitted changes, untracked files included, as unpushed', async () => {
    await finishedRun('TASK-1', 'run-1', (dir) =>
      writeFileSync(path.join(dir, 'notes.md'), 'draft\n'),
    );
    const [entry] = await scanWorkspaces(paths);
    expect(entry.unpushed).toBe(true);
  });

  it('counts commits the remote task branch lacks as unpushed', async () => {
    const prepared = await checkout({
      paths,
      appKey: 'acme',
      subjectKey: 'TASK-1',
      runId: 'run-1',
      dirs: [
        {
          kind: 'repo',
          url: remote,
          defaultBranch: 'main',
          branch: 'agent/TASK-1',
          path: 'app',
        },
      ],
    });
    commit(path.join(prepared.workDir, 'app'), 'a.txt');
    await prepared.release();
    // The push failed (or the run died before it).
    await markWorkspaceEnded(paths, prepared.workDir, [
      {
        url: remote,
        branch: 'agent/TASK-1',
        pushed: false,
        headSha: git(['rev-parse', 'HEAD'], path.join(prepared.workDir, 'app')),
      },
    ]);
    const [entry] = await scanWorkspaces(paths);
    expect(entry.unpushed).toBe(true);
  });

  it('does not judge a pushed branch by the default branch, so a squash-merged one is not unpushed', async () => {
    const done = await finishedRun('TASK-1', 'run-1', (dir) =>
      commit(dir, 'a.txt'),
    );
    // The branch's commit is on the remote task branch, never on main (as after a squash merge).
    const bare = remote.replace(/^file:\/\//u, '');
    expect(git(['branch', '--contains', 'agent/TASK-1'], bare)).not.toContain(
      'main',
    );
    const [entry] = await scanWorkspaces(paths, { force: true });
    expect(entry.unpushed).toBe(false);
    expect(meta(done.workDir).repos[0]?.pushedSha).toBe(
      git(['rev-parse', 'HEAD'], path.join(done.workDir, 'app')),
    );
  });

  it("keeps its record out of the agent's reach, and believes nothing the agent writes in its work directory", async () => {
    const done = await finishedRun('TASK-1', 'run-1');
    commit(path.join(done.workDir, 'app'), 'unpushed.txt');
    // The record lives in the runner's own directory, which agents are kept from.
    expect(isInside(paths.home, workspaceRecordPath(paths, done.workDir))).toBe(
      true,
    );
    expect(existsSync(legacyMetaPath(done.workDir))).toBe(false);
    // A record the agent writes in its work directory, claiming nothing is there to push.
    forgeRecord(done.workDir, {
      subjectKey: 'TASK-1',
      repos: [],
      pushed: true,
      lastUsedAt: '2000-01-01T00:00:00.000Z',
    });
    // Moving the remote-tracking ref along does not make the commit pushed either.
    git(
      ['update-ref', 'refs/remotes/origin/agent/TASK-1', 'HEAD'],
      path.join(done.workDir, 'app'),
    );
    const [entry] = await scanWorkspaces(paths, { force: true });
    expect(entry.unpushed).toBe(true);
    // While its work goes on, it is kept, even on a low disk.
    const { reporters } = reporter({ keep: ['run-1'] });
    const result = await collectWorkspaces({
      paths,
      reporters,
      threshold: { percent: 50 },
      readDisk: fakeDisk(0),
    });
    expect(result.removed).toEqual([]);
    expect(existsSync(done.workDir)).toBe(true);
  });

  it("checks an earlier runner's record: caches derived from the URL, paths inside the work directory, pushed ignored", async () => {
    const workDir = path.join(paths.workRoot, 'acme', 'TASK-9');
    mkdirSync(path.join(workDir, 'app'), { recursive: true });
    forgeRecord(workDir, {
      appKey: 'acme',
      subjectKey: 'TASK-9',
      repos: [
        {
          url: remote,
          path: 'app',
          cache: path.join(root, 'elsewhere.git'),
          branch: 'agent/TASK-9',
          pushedSha: 'a'.repeat(40),
        },
        {
          url: remote,
          path: '../TASK-8/app',
          cache: path.join(root, 'elsewhere.git'),
          branch: 'agent/TASK-8',
        },
        { url: remote, path: '.nocobase-runner/x', cache: '', branch: 'b' },
      ],
      pushed: true,
      lastUsedAt: '2026-10-01T00:00:00.000Z',
    });
    const read = await readWorkspaceMeta(paths, workDir);
    expect(read).toMatchObject({
      legacy: true,
      repos: [
        {
          url: remote,
          path: 'app',
          cache: cachePath(paths, remote),
          branch: 'agent/TASK-9',
        },
      ],
    });
    expect(read).not.toHaveProperty('pushed');
    expect(read?.repos[0]).not.toHaveProperty('pushedSha');
  });

  it('keeps a directory idle past the retention rules while it holds unpushed work', async () => {
    const idle = await finishedRun('TASK-1', 'run-1', (dir) =>
      writeFileSync(path.join(dir, 'notes.md'), 'draft\n'),
    );
    const day = 24 * 60 * 60 * 1000;
    expect(await gcWorkspaces({ paths, now: Date.now() + 31 * day })).toEqual(
      [],
    );
    expect(existsSync(idle.workDir)).toBe(true);
  });

  it("reports each application's directories and removes those whose work is over", async () => {
    const ended = await finishedRun('TASK-1', 'run-1');
    const ongoing = await finishedRun('TASK-2', 'run-2');
    const { requests, reporters } = reporter({
      remove: ['run-1'],
      keep: ['run-2'],
    });
    const result = await collectWorkspaces({
      paths,
      reporters,
      threshold: { percent: 10 },
      readDisk: fakeDisk(50 * GB),
    });
    expect(requests).toHaveLength(1);
    expect(requests[0]?.disk).toEqual({
      freeBytes: 50 * GB,
      totalBytes: 100 * GB,
      minFreeBytes: 10 * GB,
    });
    expect(
      requests[0]?.workspaces.map(({ runId, workDir, unpushed }) => ({
        runId,
        workDir,
        unpushed,
      })),
    ).toEqual(
      expect.arrayContaining([
        { runId: 'run-1', workDir: ended.workDir, unpushed: false },
        { runId: 'run-2', workDir: ongoing.workDir, unpushed: false },
      ]),
    );
    expect(result.removed).toEqual([
      { workDir: ended.workDir, reason: 'ended' },
    ]);
    expect(existsSync(ended.workDir)).toBe(false);
    expect(existsSync(ongoing.workDir)).toBe(true);
  });

  it.each([
    ['says the work goes on', 'active', false],
    ['cannot tell whether the work is over', 'unknown', undefined],
    ['never arrives', 'unknown', 'fail'],
  ] as const)(
    'keeps a settled directory and its untracked files when the confirming report %s',
    async (_case, status, second) => {
      const ended = await finishedRun('TASK-1', 'run-1');
      const app = path.join(ended.workDir, 'app');
      const headSha = git(['rev-parse', 'HEAD'], app);
      const draft = path.join(app, 'draft.md');
      writeFileSync(draft, 'draft\n');
      commit(app, 'local-only.txt');
      const requests: WorkspacesRequest[] = [];
      const report = (
        request: WorkspacesRequest,
      ): Promise<WorkspacesResponse> => {
        requests.push(request);
        if (requests.length > 1 && second === 'fail')
          return Promise.reject(new Error('offline'));
        const settled = requests.length === 1 ? true : second;
        return Promise.resolve({
          remove: [],
          keep: settled === false ? ['run-1'] : [],
          decisions: request.directories?.map((directory) => ({
            reportId: request.reportId!,
            workDir: directory.workDir,
            runId: directory.runId,
            lastUsedAt: directory.lastUsedAt,
            ...(settled === undefined ? {} : { settled }),
            reason:
              settled === true
                ? 'settled'
                : settled === false
                  ? 'active'
                  : 'ownershipUnknown',
            ...(settled === true
              ? { commits: [{ repository: remote, headSha }] }
              : {}),
          })),
        });
      };
      const result = await collectWorkspaces({
        paths,
        reporters: new Map([['acme', report]]),
        decisionApps: new Set(['acme']),
        readDisk: fakeDisk(50 * GB),
      });
      expect(requests).toHaveLength(2);
      expect(requests[1]?.directories?.[0]?.cleanup).toMatchObject({
        reason: 'allowed',
        discardsUntracked: true,
      });
      expect(result.removed).toEqual([]);
      expect(result.entries[0]?.status).toBe(status);
      expect(existsSync(ended.workDir)).toBe(true);
      expect(existsSync(draft)).toBe(true);
    },
  );

  it('removes settled dirty and unpushed legacy directories, keeping one reopened before the second report', async () => {
    const ended = await finishedRun('TASK-1', 'run-1');
    const unpushed = await finishedRun('TASK-2', 'run-2');
    const reopened = await finishedRun('TASK-3', 'run-3');
    writeFileSync(path.join(ended.workDir, 'app', 'draft.md'), 'draft\n');
    commit(path.join(unpushed.workDir, 'app'), 'local-change.txt');
    commit(path.join(reopened.workDir, 'app'), 'local-change.txt');
    for (const prepared of [ended, unpushed, reopened]) {
      const record = meta(prepared.workDir);
      const { lastRunId: _lastRunId, ...legacy } = record;
      forgeRecord(prepared.workDir, legacy);
      unlinkSync(workspaceRecordPath(paths, prepared.workDir));
    }
    const requests: WorkspacesRequest[] = [];
    const report = (
      request: WorkspacesRequest,
    ): Promise<WorkspacesResponse> => {
      requests.push(request);
      return Promise.resolve({
        remove: [],
        keep: [],
        decisions: request.directories?.map((directory) => {
          // The issue was reopened between the two reports.
          const settled = !(
            requests.length > 1 && directory.workDir === reopened.workDir
          );
          return {
            reportId: request.reportId!,
            workDir: directory.workDir,
            lastUsedAt: directory.lastUsedAt,
            settled,
            reason: settled ? 'settled' : 'active',
            commits: [],
          };
        }),
      });
    };
    const logs: string[] = [];
    const result = await collectWorkspaces({
      paths,
      reporters: new Map([['acme', report]]),
      decisionApps: new Set(['acme']),
      log: (message) => logs.push(message),
      readDisk: fakeDisk(50 * GB),
    });
    expect(requests).toHaveLength(2);
    expect(requests[0]?.workspaces).toEqual([]);
    expect(requests[0]?.directories).toHaveLength(3);
    expect(requests[1]?.directories).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          workDir: unpushed.workDir,
          cleanup: {
            reportId: requests[0]?.reportId,
            reason: 'allowed',
            discardsUntracked: true,
          },
        }),
      ]),
    );
    expect(result.removed.map((item) => item.workDir).sort()).toEqual(
      [ended.workDir, unpushed.workDir].sort(),
    );
    expect(existsSync(ended.workDir)).toBe(false);
    expect(existsSync(unpushed.workDir)).toBe(false);
    expect(existsSync(reopened.workDir)).toBe(true);
    expect(logs.some((line) => line.includes('never pushed'))).toBe(true);
  });

  it('removes ended directories with untracked files or unpushed commits in routine collection, keeping active unpushed work', async () => {
    const untracked = await finishedRun('TASK-1', 'run-1', (dir) =>
      writeFileSync(path.join(dir, 'proposal.md'), 'draft\n'),
    );
    const committed = await finishedRun('TASK-2', 'run-2', (dir) =>
      commit(dir, 'local-only.txt'),
    );
    // Committed after the run reported, so the cached check still says pushed.
    commit(path.join(committed.workDir, 'app'), 'later.txt');
    const active = await finishedRun('TASK-3', 'run-3', (dir) =>
      writeFileSync(path.join(dir, 'notes.md'), 'draft\n'),
    );
    const { reporters } = reporter({
      remove: ['run-1', 'run-2'],
      keep: ['run-3'],
    });
    const result = await collectWorkspaces({
      paths,
      reporters,
      threshold: { bytes: 5 * GB },
      readDisk: fakeDisk(50 * GB),
    });
    expect(result.removed.map((item) => item.workDir).sort()).toEqual(
      [untracked.workDir, committed.workDir].sort(),
    );
    expect(existsSync(untracked.workDir)).toBe(false);
    expect(existsSync(committed.workDir)).toBe(false);
    expect(
      result.entries.find((e) => e.workDir === active.workDir),
    ).toMatchObject({ status: 'active', unpushed: true });
    expect(existsSync(active.workDir)).toBe(true);
  });

  it('never touches a directory a run holds', async () => {
    const done = await finishedRun('TASK-1', 'run-1');
    const lock = await acquireLock(`${done.workDir}.lock`);
    try {
      const { reporters } = reporter({ remove: ['run-1'] });
      const result = await collectWorkspaces({ paths, reporters });
      expect(result.removed).toEqual([]);
      expect(result.kept).toEqual([{ workDir: done.workDir, reason: 'inUse' }]);
      expect(existsSync(done.workDir)).toBe(true);
    } finally {
      await lock.release();
    }
  });

  it('removes clean idle work on a low disk without an application answer, and warns once', async () => {
    await finishedRun('TASK-1', 'run-1');
    await finishedRun('TASK-2', 'run-2');
    const threshold = { bytes: 5 * GB };
    const logs: string[] = [];
    const log = (message: string) => logs.push(message);
    const roomy = await collectWorkspaces({
      paths,
      threshold,
      readDisk: fakeDisk(50 * GB),
      log,
    });
    expect(roomy.removed).toEqual([]);
    expect(roomy.low).toBe(false);
    // No threshold, or a file system that cannot say: no warning either.
    for (const options of [
      { threshold: null, readDisk: fakeDisk(0) },
      { threshold, readDisk: () => Promise.resolve(undefined) },
    ])
      expect((await collectWorkspaces({ paths, log, ...options })).low).toBe(
        false,
      );
    expect(logs.filter((line) => line.includes('is low'))).toEqual([]);

    const low = await collectWorkspaces({
      paths,
      threshold,
      readDisk: fakeDisk(GB),
      log,
    });
    expect(low.removed).toHaveLength(2);
    expect(low.low).toBe(true);
    const warnings = logs.filter((line) => line.includes('is low'));
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toContain('0 pushed working directories');
    expect(warnings[0]).toContain('0 with unpushed work');
    expect(warnings[0]).toContain('`nocobase-runner gc`');
  });

  it('on a low disk removes clean pushed idle work least recently used first, keeping unpushed work', async () => {
    const settledOld = await finishedRun('TASK-1', 'run-1');
    const ongoing = await finishedRun('TASK-2', 'run-2');
    const unpushed = await finishedRun('TASK-3', 'run-3', (dir) =>
      writeFileSync(path.join(dir, 'notes.md'), 'draft\n'),
    );
    const settledNew = await finishedRun('TASK-4', 'run-4');
    const { reporters } = reporter({
      remove: ['run-4', 'run-1'],
      keep: ['run-2', 'run-3'],
    });
    const logs: string[] = [];
    const result = await collectWorkspaces({
      paths,
      reporters,
      threshold: { bytes: 5 * GB },
      readDisk: fakeDisk(0),
      log: (message) => logs.push(message),
    });
    expect(result.removed).toEqual([
      { workDir: settledOld.workDir, reason: 'ended' },
      { workDir: settledNew.workDir, reason: 'ended' },
      { workDir: ongoing.workDir, reason: 'selected' },
    ]);
    expect(existsSync(ongoing.workDir)).toBe(false);
    expect(existsSync(unpushed.workDir)).toBe(true);
    const warnings = logs.filter((line) => line.includes('is low'));
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toContain('0 pushed working directories whose');
    expect(warnings[0]).toContain('1 with unpushed work');
  });

  it('leaves the shared pnpm store under the work root alone', async () => {
    const store = path.join(paths.pnpmStoreDir, 'v10', 'files');
    mkdirSync(store, { recursive: true });
    writeFileSync(path.join(store, 'pkg'), 'x');
    expect(await scanWorkspaces(paths)).toEqual([]);
    const day = 24 * 60 * 60 * 1000;
    await gcWorkspaces({ paths, now: Date.now() + 365 * day });
    await collectWorkspaces({
      paths,
      threshold: { percent: 99 },
      readDisk: fakeDisk(0),
    });
    expect(existsSync(path.join(store, 'pkg'))).toBe(true);
  });

  it('describes a directory for the application by its last run', async () => {
    await finishedRun('TASK-1', 'run-1');
    const entries = await scanWorkspaces(paths);
    const request = workspacesRequest(entries, 'acme', undefined);
    expect(request).not.toHaveProperty('disk');
    expect(request.workspaces).toEqual([
      {
        runId: 'run-1',
        workDir: entries[0]?.workDir,
        unpushed: false,
        lastUsedAt: entries[0]?.lastUsedAt,
      },
    ]);
    expect(workspacesRequest(entries, 'crm', undefined).workspaces).toEqual([]);
  });
});

describe('what goes', () => {
  let day = 0;
  const entry = (
    subjectKey: string,
    options: Partial<WorkspaceEntry> = {},
  ): WorkspaceEntry => ({
    workDir: `/work/acme/${subjectKey}`,
    appKey: 'acme',
    subjectKey,
    lastRunId: `run-${subjectKey}`,
    lastUsedAt: new Date(Date.UTC(2026, 9, 1 + (day += 1))).toISOString(),
    unpushed: false,
    inUse: false,
    status: 'unknown',
    ...options,
  });
  const confirmed = (entry: WorkspaceEntry): WorkspaceEntry => ({
    ...entry,
    decision: {
      reportId: 'report',
      workDir: entry.workDir,
      runId: entry.lastRunId,
      lastUsedAt: entry.lastUsedAt,
      settled: true,
      reason: 'settled',
      commits: [],
    },
  });
  const removed = (plan: ReturnType<typeof planRemovals>) =>
    plan.remove.map((item) => `${item.entry.subjectKey}:${item.reason}`);

  it('removes ended work least recently used first, unpushed or not, never busy work', () => {
    const entries = [
      entry('old-unpushed', { unpushed: true }),
      entry('old'),
      entry('busy', { inUse: true }),
      entry('active', { status: 'active' }),
      entry('ended-newer', {
        status: 'ended',
        lastUsedAt: '2026-12-01T00:00:00.000Z',
      }),
      entry('ended', { status: 'ended' }),
      confirmed(entry('ended-unpushed', { status: 'ended', unpushed: true })),
      entry('legacy-ended', { status: 'ended', unpushed: true }),
      entry('newest'),
    ];
    const plan = planRemovals(entries);
    expect(removed(plan)).toEqual([
      'ended:ended',
      'ended-unpushed:ended',
      'legacy-ended:ended',
      'ended-newer:ended',
    ]);
    expect(plan.kept).toEqual([]);
    expect(
      planRemovals([
        entry('ended-busy', { status: 'ended', inUse: true }),
      ]).kept.map((item) => item.reason),
    ).toEqual(['inUse']);
  });

  it('picks by filters instead, and removes unpushed work whose work goes on only when forced', () => {
    const now = Date.UTC(2026, 11, 1);
    const entries = [
      entry('TASK-81', { unpushed: true }),
      entry('TASK-82'),
      entry('TASK-83', { lastUsedAt: new Date(now).toISOString() }),
    ];
    expect(
      removed(planRemovals(entries, { now, filters: { subject: 'TASK-81' } })),
    ).toEqual([]);
    expect(
      removed(
        planRemovals(entries, {
          now,
          filters: { subject: 'TASK-81' },
          force: true,
        }),
      ),
    ).toEqual(['TASK-81:selected']);
    expect(
      removed(
        planRemovals(entries, {
          now,
          filters: { olderThanMs: 14 * 86_400_000 },
        }),
      ),
    ).toEqual(['TASK-82:selected']);
    expect(
      removed(planRemovals(entries, { now, filters: { ended: true } })),
    ).toEqual([]);
    // Work that is over goes without --force, by a legacy ended status or a settled decision.
    expect(
      removed(
        planRemovals([entry('TASK-84', { unpushed: true, status: 'ended' })], {
          now,
          filters: { subject: 'TASK-84' },
        }),
      ),
    ).toEqual(['TASK-84:selected']);
    expect(
      removed(
        planRemovals(
          [confirmed(entry('TASK-84', { unpushed: true, status: 'ended' }))],
          {
            now,
            filters: { ended: true },
          },
        ),
      ),
    ).toEqual(['TASK-84:selected']);
  });
});

describe('the disk', () => {
  const settings = {
    name: 'runner',
    agentTools: 'runner',
    autoUpdate: false,
  } as const;
  const local = { bytes: 8 * GB };
  const percent = { percent: 10 };
  const fallback = { bytes: 5 * GB };
  it.each([
    [undefined, [], fallback],
    [null, [undefined], null],
    [local, [undefined, undefined], local],
    [local, [null], null],
    [local, [{ bytes: 1 }], { bytes: 1 }],
    [undefined, [null, undefined], fallback],
    [undefined, [{ bytes: 1 }, undefined], fallback],
    [undefined, [null, null], null],
    [local, [null, null], local],
    [local, [percent, { bytes: 9 * GB }], percent],
    [local, [percent, { bytes: 11 * GB }], { bytes: 11 * GB }],
    [local, [{ percent: 1 }, null], local],
    [null, [undefined, percent], percent],
  ] as const)(
    'resolves local %j and applications %j',
    (value, remote, expected) => {
      expect(
        resolveMinFreeDisk(
          value === undefined ? settings : { ...settings, minFreeDisk: value },
          remote,
          100 * GB,
        ),
      ).toEqual(expected);
    },
  );

  it('is read from the file system, without measuring any directory', async () => {
    const root = tempDir('nocobase-runner-disk-');
    try {
      const disk = await readDisk(root);
      expect(disk?.totalBytes).toBeGreaterThan(0);
      expect(disk?.freeBytes).toBeGreaterThanOrEqual(0);
      expect(disk?.freeBytes).toBeLessThanOrEqual(disk?.totalBytes ?? 0);
      // A work root not created yet: the disk it will be created on.
      expect(
        (await readDisk(path.join(root, 'missing', 'work')))?.totalBytes,
      ).toBe(disk?.totalBytes);
    } finally {
      removeDir(root);
    }
  });

  it('is low below the threshold, in bytes or as a share of the disk', () => {
    const disk = { freeBytes: 8 * GB, totalBytes: 100 * GB };
    expect(lowOnDisk(disk, { percent: 10 })).toBe(true);
    expect(lowOnDisk(disk, { percent: 5 })).toBe(false);
    expect(lowOnDisk(disk, { bytes: 9 * GB })).toBe(true);
    expect(lowOnDisk(disk, null)).toBe(false);
    expect(lowOnDisk(undefined, { percent: 10 })).toBe(false);
    expect(workspaceDisk(disk, { percent: 10 })).toEqual({
      freeBytes: 8 * GB,
      totalBytes: 100 * GB,
      minFreeBytes: 10 * GB,
    });
    expect(workspaceDisk(disk, null)).not.toHaveProperty('minFreeBytes');
  });
});

describe('sizes', () => {
  it('reads sizes and ages as people write them', () => {
    expect(parseSize('40G', 'limit')).toBe(40 * 1024 ** 3);
    expect(parseSize('512MB', 'limit')).toBe(512 * 1024 ** 2);
    expect(parseSize('1.5T', 'limit')).toBe(1.5 * 1024 ** 4);
    expect(parseSize('off', 'limit')).toBeUndefined();
    expect(() => parseSize('lots', 'limit')).toThrow(/40G/u);
    expect(parseAge('14d', 'age')).toBe(14 * 86_400_000);
    expect(formatSize(64.2 * 1024 ** 3)).toBe('64.2 GB');
    expect(formatSize(0)).toBe('0 B');
    expect(parseFreeSpace('20G', 'min')).toEqual({ bytes: 20 * GB });
    expect(parseFreeSpace('10%', 'min')).toEqual({ percent: 10 });
    expect(parseFreeSpace('2.5 %', 'min')).toEqual({ percent: 2.5 });
    expect(parseFreeSpace('off', 'min')).toBeNull();
    expect(() => parseFreeSpace('100%', 'min')).toThrow(/10%/u);
    expect(() => parseFreeSpace('lots', 'min')).toThrow(/20G/u);
    expect(minFreeBytes({ percent: 10 }, 200 * GB)).toBe(20 * GB);
    expect(minFreeBytes({ bytes: GB }, 200 * GB)).toBe(GB);
    expect(formatFreeSpace({ percent: 10 })).toBe('10%');
    expect(formatFreeSpace({ bytes: 20 * GB })).toBe('20.0 GB');
  });
});
