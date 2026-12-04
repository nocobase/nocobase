import { gzipSync } from 'node:zlib';

import { HEADERS, PROTOCOL_VERSION } from '@nocobase/agent-protocol';
import { afterEach, expect, it } from 'vitest';

import { MAX_GZIP_REPORT_BYTES } from '../server/routes/runners/report-body.js';
import { claim, createHarness, type Harness } from './harness.js';

let h: Harness;
afterEach(async () => h?.close());

const prefix = '/agents/runners';
const output = 'Build output: café 🧪';
const sha = 'a'.repeat(40);

function postReport(
  route: string,
  body: string | Uint8Array<ArrayBuffer>,
  runnerKey: string,
  contentType = 'application/gzip',
): Promise<Response> {
  return Promise.resolve(
    h.app.request(`${prefix}/${route}`, {
      method: 'POST',
      headers: {
        'content-type': contentType,
        [HEADERS.runnerKey]: runnerKey,
        [HEADERS.protocol]: String(PROTOCOL_VERSION),
      },
      body,
    }),
  );
}

it.each(['application/json', 'application/gzip'])(
  'processes run and job events, completions and failures sent as %s',
  async (contentType) => {
    h = await createHarness();
    const runner = await h.registerRunner({
      features: ['input', 'checkout', 'secrets', 'jobs.build'],
    });
    await h.services.runners.update(runner.runnerId, { acceptJobs: true });
    h.services.jobs.register('build', {});
    const agentId = await h.createAgent({ maxAttempts: 1 });
    const report = async (route: string, body: unknown, expected: unknown) => {
      const json = JSON.stringify(body);
      const response = await postReport(
        route,
        contentType === 'application/gzip' ? gzipSync(json) : json,
        runner.key,
        contentType,
      );
      expect(response.status).toBe(200);
      expect(await response.json()).toMatchObject({ data: expected });
    };
    const event = { seq: 1, at: h.clock.now().toISOString(), content: output };

    for (const terminal of ['complete', 'fail'] as const) {
      const status = terminal === 'complete' ? 'completed' : 'failed';
      const runId = await h.enqueue(agentId, terminal);
      const [taken] = await claim(h, runner);
      expect(taken.run.id).toBe(runId);
      const run = `runs/${runId}`;
      const started = await h.request('POST', `${prefix}/${run}/start`, {
        runnerKey: runner.key,
        body: {
          workDir: '/run',
          adapter: { kind: 'claude' },
          acceptsInput: true,
        },
      });
      expect(started.status).toBe(200);
      await report(
        `${run}/events`,
        { events: [{ ...event, type: 'text' }] },
        { accepted: 1, duplicates: 0, cancelRequested: false },
      );
      await report(
        `${run}/${terminal}`,
        terminal === 'complete'
          ? {
              summary: output,
              handledInputIds: taken.inputs.map(({ id }: { id: string }) => id),
            }
          : { reason: 'toolProcess', detail: output },
        { status },
      );
      expect((await h.services.runs.get(runId)).status).toBe(status);
      expect((await h.services.runs.events(runId, 0, 10)).events).toMatchObject(
        [event],
      );

      const job = await h.services.jobs.enqueue({
        kind: 'build',
        spec: {
          repo: { url: 'https://example.com/app.git', ref: 'main', sha },
          command: { argv: ['true'] },
          outputs: [],
          timeoutSec: 60,
        },
        actorUserId: 'owner',
      });
      const claimed = await h.request('POST', `${prefix}/claim`, {
        runnerKey: runner.key,
        body: { free: 1 },
      });
      expect(claimed.body.data.jobs).toMatchObject([{ job: { id: job.id } }]);
      const jobRoute = `jobs/${job.id}`;
      expect(
        (
          await h.request('POST', `${prefix}/${jobRoute}/start`, {
            runnerKey: runner.key,
            body: { workDir: '/job' },
          })
        ).status,
      ).toBe(200);
      await report(
        `${jobRoute}/events`,
        { events: [{ ...event, type: 'log', stream: 'stdout' }] },
        { accepted: 1, duplicates: 0, cancelRequested: false },
      );
      await report(
        `${jobRoute}/${terminal}`,
        terminal === 'complete'
          ? {
              result: {
                kind: 'build',
                sha,
                exitCode: 0,
                durationMs: 1,
                outputs: [],
              },
            }
          : { reason: 'commandFailed', detail: output, exitCode: 1 },
        { status },
      );
      expect((await h.services.jobs.get(job.id)).status).toBe(status);
      expect(await h.services.jobs.events(job.id)).toMatchObject([event]);
    }
  },
);

it('authenticates before decompressing and keeps the normal JSON validator', async () => {
  h = await createHarness();
  const { key } = await h.registerRunner();
  const route = 'runs/00000001/events';
  const compressed = gzipSync('{"events":[]}');
  const truncated = compressed.subarray(0, compressed.length - 1);
  expect((await postReport(route, truncated, 'invalid')).status).toBe(401);
  const badGzip = await postReport(route, truncated, key);
  expect(badGzip.status).toBe(400);
  expect(await badGzip.json()).toMatchObject({
    error: { code: 400, status: 'INVALID_ARGUMENT', reason: 'INVALID_GZIP' },
  });
  const badReport = await postReport(
    route,
    gzipSync('{"events":"not an array"}'),
    key,
    'Application/Gzip; charset=utf-8',
  );
  expect(badReport.status).toBe(400);
  expect(await badReport.json()).toMatchObject({
    error: { code: 400, status: 'INVALID_ARGUMENT', reason: 'INVALID_INPUT' },
  });
});

it('rejects a report that expands beyond the byte limit', async () => {
  h = await createHarness();
  const { key } = await h.registerRunner();
  const compressed = gzipSync(Buffer.alloc(MAX_GZIP_REPORT_BYTES + 1, ' '));
  const response = await postReport('jobs/00000001/events', compressed, key);
  expect(response.status).toBe(413);
  expect(await response.json()).toMatchObject({
    error: {
      code: 413,
      status: 'INVALID_ARGUMENT',
      reason: 'GZIP_REPORT_TOO_LARGE',
    },
  });
});

it('announces report compression on heartbeat', async () => {
  h = await createHarness();
  const runner = await h.registerRunner();
  const response = await h.request('POST', `${prefix}/heartbeat`, {
    runnerKey: runner.key,
    body: {
      version: 'test',
      features: [],
      tools: [],
      active: [],
      load: { slots: 2, free: 2 },
    },
  });
  expect(response.status).toBe(200);
  expect(response.body).toMatchObject({ data: { gzipRequests: true } });
});
