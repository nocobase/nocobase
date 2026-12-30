import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';

import {
  checkAnnotationTitle,
  releaseAnnotationTitle,
  waitForProCheckLegs,
  waitForRelease,
} from '../../scripts/wait-for-release-jobs.mjs';

const sha = (letter) => letter.repeat(40);
const names = [
  'Test Pro with this release (build)',
  'Test Pro with this release (packages)',
];
const tag = 'nocobase-v3-beta/2026-11-12.1';

// A GitHub API that serves the run's jobs from `states`, one entry per poll (the last one repeats; a number is an HTTP error), and each job's annotations from `annotations`.
async function fakeApi(t, states, annotations = {}) {
  let polls = 0;
  const server = createServer((request, response) => {
    const url = new URL(request.url, 'http://localhost');
    let body;
    if (url.pathname.endsWith('/actions/runs/7/jobs')) {
      const state = states[Math.min(polls, states.length - 1)];
      polls += 1;
      if (typeof state === 'number') {
        response.writeHead(state).end('{}');
        return;
      }
      body = { jobs: state };
    } else {
      body = annotations[url.pathname.match(/check-runs\/(\d+)\//u)[1]] ?? [];
    }
    response.writeHead(200, { 'content-type': 'application/json' });
    response.end(JSON.stringify(body));
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => server.close());
  return {
    names,
    api: `http://127.0.0.1:${server.address().port}`,
    token: 'token',
    repository: 'nocobase/nocobase',
    runId: '7',
    runAttempt: 1,
    intervalSeconds: 0.01,
    timeoutSeconds: 5,
  };
}

function job(id, name, conclusion, attempt = 1, started = id) {
  return {
    id,
    name,
    status: conclusion ? 'completed' : 'in_progress',
    conclusion,
    run_attempt: attempt,
    started_at: `2026-11-13T08:00:0${started}Z`,
    completed_at: conclusion ? `2026-11-13T08:30:0${started}Z` : null,
    html_url: `https://github.com/nocobase/nocobase/actions/runs/7/job/${id}`,
  };
}

const note = (title, value) => [
  { title: '', message: 'Node.js 20 is deprecated' },
  { title, message: JSON.stringify(value) },
];
const leg = (scope, commit, tree) =>
  note(checkAnnotationTitle, {
    scope,
    sha: commit,
    tree,
    unmerged_tags: 'release-beta/2026-10-10.1 ',
  });
const published = (merge = sha('c')) =>
  note(releaseAnnotationTitle, {
    tag,
    source_sha: sha('a'),
    merge_sha: merge,
  });

test('accepts the Pro checks once every leg passed on the same commit and tree', async (t) => {
  const options = await fakeApi(
    t,
    [
      [job(1, names[0], null)],
      502,
      [job(1, names[0], 'success'), job(2, names[1], null)],
      [job(1, names[0], 'success'), job(2, names[1], 'success')],
    ],
    { 1: leg('part', sha('a'), sha('b')), 2: leg('part', sha('a'), sha('b')) },
  );
  const result = await waitForProCheckLegs(options);
  assert.equal(result.sha, sha('a'));
  assert.equal(result.tree, sha('b'));
  assert.equal(result.unmerged_tags, 'release-beta/2026-10-10.1 ');
});

test('refuses legs that differ in commit or tree, failed, or announced nothing', async (t) => {
  const passed = [job(1, names[0], 'success'), job(2, names[1], 'success')];
  for (const second of [
    leg('part', sha('d'), sha('b')),
    leg('part', sha('a'), sha('d')),
  ]) {
    await assert.rejects(
      waitForProCheckLegs(
        await fakeApi(t, [passed], {
          1: leg('part', sha('a'), sha('b')),
          2: second,
        }),
      ),
      /tested different versioned trees/u,
    );
  }
  // One failed leg ends the wait while the other still runs.
  for (const conclusion of ['failure', 'cancelled', 'skipped', 'timed_out']) {
    await assert.rejects(
      waitForProCheckLegs(
        await fakeApi(t, [
          [job(1, names[0], conclusion), job(2, names[1], null)],
        ]),
      ),
      new RegExp(`\\(build\\) finished as ${conclusion}`, 'u'),
    );
  }
  await assert.rejects(
    waitForProCheckLegs(
      await fakeApi(t, [passed], { 1: leg('part', sha('a'), sha('b')) }),
    ),
    /\(packages\) .* passed without announcing/u,
  );
});

test('on a re-run, counts only the records of the current attempt and lets a leg that checked all of Pro decide', async (t) => {
  const first = [job(1, names[0], 'success'), job(2, names[1], 'failure')];
  const annotations = {
    1: leg('part', sha('a'), sha('b')),
    5: leg('all', sha('d'), sha('e')),
  };
  // GitHub lists the leg it did not re-run as a copy without annotations, and may list the re-run one later.
  const copy = job(4, names[0], 'success', 2, 1);
  const options = await fakeApi(
    t,
    [
      first,
      [...first, copy],
      [...first, copy, job(5, names[1], null, 2)],
      [...first, copy, job(5, names[1], 'success', 2)],
    ],
    annotations,
  );
  const result = await waitForProCheckLegs({ ...options, runAttempt: 2 });
  assert.equal(result.sha, sha('d'));
  assert.equal(result.tree, sha('e'));

  // The same leg repeated on the pinned commit joins the result the other one kept.
  const repeated = await fakeApi(
    t,
    [[...first, copy, job(5, names[1], 'success', 2)]],
    { ...annotations, 5: leg('part', sha('a'), sha('b')) },
  );
  assert.equal(
    (await waitForProCheckLegs({ ...repeated, runAttempt: 2 })).sha,
    sha('a'),
  );
});

test('the open-source release must succeed for exactly this tag and commit', async (t) => {
  const release = {
    names: ['Publish beta'],
    tag,
    source: sha('a'),
  };
  const run = async (state, annotations, extra = {}) =>
    waitForRelease({
      ...(await fakeApi(t, state, annotations)),
      ...release,
      ...extra,
    });
  const other = job(9, 'Publish Pro beta', null);
  assert.equal(
    await run(
      [
        [other],
        [other, job(1, 'Publish beta', null)],
        [other, job(1, 'Publish beta', 'success')],
      ],
      { 1: published() },
    ),
    sha('c'),
  );
  for (const conclusion of ['failure', 'cancelled'])
    await assert.rejects(
      run([[job(1, 'Publish beta', conclusion)]], { 1: published() }),
      new RegExp(`Publish beta finished as ${conclusion}`, 'u'),
    );
  // GitHub does not evaluate the name of a job it skipped, as when an open-source check failed.
  await assert.rejects(
    run([
      [
        other,
        job(1, 'Publish ${{ needs.prepare.outputs.channel }}', 'skipped'),
      ],
    ]),
    /Publish beta finished as skipped/u,
  );
  // "Re-run all jobs" publishes another batch; what an earlier attempt published is not it.
  await assert.rejects(
    run(
      [[job(1, 'Publish beta', 'success')]],
      { 1: published() },
      {
        source: sha('d'),
      },
    ),
    /not nocobase-v3-beta\/2026-11-12\.1 at d{40}/u,
  );
  await assert.rejects(
    run([[job(1, 'Publish beta', 'success')]], { 1: published('') }),
    /announced no merge commit/u,
  );
  await assert.rejects(
    run(
      [[job(1, 'Publish beta', 'success')]],
      { 1: published() },
      {
        runAttempt: 2,
        timeoutSeconds: 0.05,
      },
    ),
    /Gave up after 0\.05 seconds waiting for Publish beta \(not started\)/u,
  );
});

test('the command writes its result for later steps and marks a release that did not publish as aborted', async (t) => {
  const directory = mkdtempSync(path.join(tmpdir(), 'wait-release-'));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const output = path.join(directory, 'output');
  const command = async (args, state, annotations) => {
    const { api } = await fakeApi(t, [state], annotations);
    writeFileSync(output, '');
    const child = spawn(
      process.execPath,
      [
        path.resolve(
          import.meta.dirname,
          '../../scripts/wait-for-release-jobs.mjs',
        ),
        ...args,
      ],
      {
        env: {
          ...process.env,
          GITHUB_API_URL: api,
          GH_TOKEN: 'token',
          GITHUB_REPOSITORY: 'nocobase/nocobase',
          GITHUB_RUN_ID: '7',
          GITHUB_RUN_ATTEMPT: '1',
          GITHUB_OUTPUT: output,
        },
        stdio: ['ignore', 'pipe', 'inherit'],
      },
    );
    let stdout = '';
    child.stdout.on('data', (chunk) => (stdout += chunk));
    const code = await new Promise((resolve) => child.on('close', resolve));
    return { code, stdout, output: readFileSync(output, 'utf8') };
  };
  const checks = await command(
    ['checks', '--job', names[0], '--timeout-minutes', '1'],
    [job(1, names[0], 'success')],
    { 1: leg('part', sha('a'), sha('b')) },
  );
  assert.equal(checks.code, 0, checks.stdout);
  assert.equal(
    checks.output,
    `sha=${sha('a')}\ntree=${sha('b')}\nunmerged_tags=release-beta/2026-10-10.1 \n`,
  );
  const release = [
    'release',
    '--job',
    'Publish beta',
    '--tag',
    tag,
    '--source',
    sha('a'),
  ];
  const done = await command(release, [job(1, 'Publish beta', 'success')], {
    1: published(),
  });
  assert.equal(done.code, 0, done.stdout);
  assert.equal(done.output, `merge_sha=${sha('c')}\n`);
  const failed = await command(release, [job(1, 'Publish beta', 'failure')]);
  assert.equal(failed.code, 1);
  assert.equal(failed.output, 'aborted=true\n');
  assert.match(failed.stdout, /::error::.*so Pro was not published/u);
  assert.equal((await command(['release'], [])).code, 1);
});
