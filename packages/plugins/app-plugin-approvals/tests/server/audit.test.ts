// The administrators' interventions on documents reach the application's audit log (roadmap M2.1).
import { randomUUID } from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';

import {
  DEFAULT_ADMIN_CREDENTIALS,
  signIn,
} from '@nocobase/app-plugin-authentication/testing';
import { createAppTest } from '@nocobase/app-testing/server';
import { databaseManagerToken } from '@nocobase/db';
import { z } from 'zod';
import { registerApprovalAction } from '../../server/index.js';
import { expect, vi } from 'vitest';

import { approvalDefinitionsServiceToken } from '../../server/tokens.js';
import { COLLECTIONS } from '../../shared/names.js';
import { createApprovalFlowsTestServer, testConfig } from '../fixtures/app.js';
import { request } from '../helpers/http.js';

// Oracle DDL and requests are slow; the scenario makes many of them.
if (process.env.NOCOBASE_TEST_DB_DIALECT === 'oracle')
  vi.setConfig({ testTimeout: 300_000 });
else vi.setConfig({ testTimeout: 60_000 });

const test = createAppTest({
  createServer: createApprovalFlowsTestServer().create,
  config: {
    ...testConfig,
    audit: {
      transports: {
        localFile: { driver: 'file', options: { path: 'audit/events.jsonl' } },
      },
    },
  },
  scope: 'test',
});

async function auditEvents(
  directory: string,
  wanted = 'approvalFlows.executeAction',
): Promise<{ action: string; outcome: string; targets?: unknown }[]> {
  const deadline = Date.now() + 10_000;
  for (;;) {
    const names = (await readdir(directory).catch(() => [] as string[]))
      .filter((name) => name.endsWith('.jsonl'))
      .sort();
    const lines = (
      await Promise.all(
        names.map((name) => readFile(path.join(directory, name), 'utf8')),
      )
    )
      .join('')
      .split('\n')
      .filter(Boolean)
      .map((line) => JSON.parse(line) as { action: string; outcome: string });
    if (lines.some((line) => line.action === wanted) || Date.now() >= deadline)
      return lines;
    await new Promise<void>((resolve) => setTimeout(resolve, 50));
  }
}

test('audit.executeAction: executing a document extension action is written to the audit log', async ({
  app,
  testApp,
}) => {
  const admin = await signIn(testApp, DEFAULT_ADMIN_CREDENTIALS);
  const connection = app.container.resolve(databaseManagerToken).connection();
  await connection.builder.createCollection('auditRequests', (table) => {
    table.bigInt('id').primary().autoIncrement().notNull();
    table.string('reason');
  });
  registerApprovalAction(app, {
    key: 'audit.note',
    nodes: ['approve'],
    label: { 'en-US': 'Note' },
    target: 'document',
    roles: ['applicant'],
    statuses: ['running'],
    bumpRevision: true,
    schema: z.strictObject({ comment: z.string().min(1) }),
    execute: (_ctx, { comment }) => ({ data: { comment } }),
  });
  const files = new Map(
    Object.entries({
      'approval.json': { name: 'Audit' },
      'model.json': { fields: [{ name: 'reason', type: 'string' }] },
      'flow.json': {
        start: { initiators: [{ type: 'role', params: { roles: ['root'] } }] },
        nodes: [
          {
            key: 'lead',
            type: 'approve',
            name: 'Lead',
            actions: { extensions: { 'audit.note': true } },
            assignee: { type: 'role', params: { roles: ['root'] } },
          },
        ],
      },
      'permissions.json': {
        fields: { reason: { start: 'edit', resubmit: 'edit', lead: 'read' } },
      },
    }).map(([file, value]) => [file, JSON.stringify(value)]),
  );
  const imported = await app.container
    .resolve(approvalDefinitionsServiceToken)
    .importPackage({ key: 'audit', files }, { activate: true });
  expect(imported).toMatchObject({ activated: true });
  await connection
    .repository(COLLECTIONS.settings)
    .updateMany({ filter: { key: 'audit' }, values: { enabled: true } });
  const {
    data: { versionId, revision },
  } = await (await admin.fetch('/approvalFlows/audit/startForm')).json();
  const created = await admin.fetch(
    '/approvalFlows/audit/documents',
    request({
      values: { reason: 'x' },
      versionId,
      revision,
      submit: true,
      requestId: randomUUID(),
    }),
  );
  expect(created.status).toBe(201);
  const { data } = (await created.json()) as {
    data: { id: string; recordId: string; run: { revision: number } };
  };
  const path = '/approvalFlows/documents/' + data.id;
  const packet = {
    key: 'audit.note',
    revision: data.run.revision,
    input: { comment: 'Reviewed' },
  };
  const post = (body: object) =>
    admin.fetch(path + '/executeAction', request(body));
  const body = { ...packet, requestId: randomUUID() };
  expect(
    (
      await admin.fetch(
        path + '/precheck',
        request({ ...packet, event: 'extension' }),
      )
    ).status,
  ).toBe(200);
  expect((await post({ ...body, input: {} })).status).toBe(400);
  const result = await post(body);
  expect(await result.json()).toMatchObject({
    data: { run: { revision: packet.revision + 1 } },
  });
  expect((await post(body)).headers.get('Idempotency-Replayed')).toBe('true');
  expect((await post({ ...body, input: { comment: 'Changed' } })).status).toBe(
    409,
  );
  expect((await post({ ...body, requestId: randomUUID() })).status).toBe(409);
  const history = (await (await admin.fetch(path + '/events')).json()) as {
    data: { action: string }[];
  };
  expect(history.data.filter((e) => e.action === 'extension')).toHaveLength(1);
  const events = await auditEvents(app.paths.storage('audit'));
  expect(
    events.filter(
      (e) =>
        e.action === 'approvalFlows.executeAction' && e.outcome === 'success',
    ),
  ).toHaveLength(1);
  expect(
    (
      await admin.fetch(
        path + '/terminate',
        request({
          requestId: randomUUID(),
          reason: 'Duplicate',
          skipHooks: true,
        }),
      )
    ).status,
  ).toBe(200);
  const log = await auditEvents(
    app.paths.storage('audit'),
    'approvalFlows.terminate',
  );
  expect(log.find((e) => e.action === 'approvalFlows.terminate')).toMatchObject(
    {
      outcome: 'success',
      targets: [
        {
          collection: 'approvalFlowDocuments',
          key: { id: data.id, reason: 'Duplicate', hooksSkipped: true },
        },
      ],
    },
  );
});
