// db-test-portability: sqlite-only — This standalone quality seed creates disposable SQLite files and never connects to the application database.
import { authorizationToken } from '@nocobase/app-plugin-authorization';
// The approval plugin's quality seed: a fresh application on a temporary SQLite database with one identity per
// permission level of docs/approval/spec/api.md section 2, one approval with a running document, a draft and a task,
// and a manifest of them with their protected records and parameter bindings.
import { randomBytes, randomUUID } from 'node:crypto';
import { mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { signIn } from '@nocobase/app-plugin-authentication/testing';
import { driveManagerToken } from '@nocobase/app-server/drive';
import { startNodeAppServer } from '@nocobase/app-server/node';

import { databaseManagerToken } from '@nocobase/db';
import { z } from 'zod';

import {
  defineApprovalFunction,
  registerApprovalAction,
} from '../../server/index.js';
import {
  approvalDefinitionsServiceToken,
  approvalFunctionsToken,
} from '../../server/tokens.js';
import {
  businessResource,
  SETTINGS_APPROVALS_PAGE_ID,
  type Business,
} from '../../shared/access.js';
import { COLLECTIONS } from '../../shared/names.js';
import { createApprovalFlowsTestServer } from './app.js';

const password = process.env.APPROVAL_FLOWS_QUALITY_PASSWORD;
if (
  process.env.APPROVAL_FLOWS_QUALITY_SEED !== '1' ||
  !password ||
  password.length < 12
)
  throw new Error(
    'Set APPROVAL_FLOWS_QUALITY_SEED=1 and supply a synthetic APPROVAL_FLOWS_QUALITY_PASSWORD of at least 12 characters.',
  );

const directory = await mkdtemp(
  path.join(tmpdir(), 'nocobase-approval-flows-quality-'),
);
const configPath = path.join(directory, 'config.json');
const databaseFile = path.join(directory, 'quality.sqlite');
await writeFile(
  configPath,
  JSON.stringify({
    auth: { secret: randomBytes(32).toString('hex') },
    app: { sampleData: false },
    database: {
      default: 'main',
      connections: {
        main: {
          dialect: 'sqlite',
          filename: databaseFile,
          schemaManagement: 'managed',
        },
      },
    },
    logging: { level: 'error', file: { enabled: false } },
  }),
  { mode: 0o600 },
);

const server = await createApprovalFlowsTestServer().create({
  configPath,
  env: {
    NODE_ENV: 'test',
    DB_DIALECT: 'sqlite',
    DB_FILENAME: databaseFile,
    APP_STORAGE_DIR: path.join(directory, 'storage'),
    INITIAL_ADMIN_USERNAME: 'approvalqualityadmin',
    INITIAL_ADMIN_EMAIL: 'approvalqualityadmin@example.test',
    INITIAL_ADMIN_PASSWORD: password,
  },
  viteDevUrl: false,
});
const { application } = server;
let serving = false;
try {
  const admin = await signIn(
    { fetch: server.fetch, publicBasePath: application.publicBasePath },
    { username: 'approvalqualityadmin', password },
  );
  const post = (body: object) => ({
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Idempotency-Key': `${Date.now()}.${randomUUID()}`,
      Origin: 'http://localhost',
    },
    body: JSON.stringify(body),
  });
  const identities = [
    {
      role: 'administrator',
      username: 'approvalqualityadmin',
      id: admin.user.id,
    },
  ];
  const connection = application.container
    .resolve(databaseManagerToken)
    .connection();
  const catalogTables = [
    'approvalExampleCustomers',
    'approvalExampleProducts',
  ] as const;
  const entries = [
    { code: 'quality-customer', name: 'Quality customer' },
    { code: 'quality-product', name: 'Quality product' },
  ];
  const authorization = application.container.resolve(authorizationToken);
  for (const [index, tableName] of catalogTables.entries()) {
    await connection.builder.createCollection(tableName, (table) => {
      table.string('code').primary().notNull();
      table.string('name').notNull();
      table.boolean('active').notNull();
    });
    await connection
      .repository(tableName)
      .createOne({ values: { ...entries[index], active: true } });
    authorization.database.collections.add({
      name: tableName,
      title: tableName,
    });
  }
  const levels: readonly (readonly [
    string,
    readonly (readonly [Business, readonly string[]])[],
  ])[] = [
    // One action, `manage`, changes approvals: designing and writing code with the commercial extension, importing and
    // enabling without it. The designer and coder levels keep their keys and now hold the same grant.
    ['designer', [['approvalFlows.flows', ['view', 'manage']]]],
    ['coder', [['approvalFlows.flows', ['view', 'manage']]]],
    ['publisher', [['approvalFlows.flows', ['view', 'manage', 'configure']]]],
    ['documents', [['approvalFlows.documents', ['view', 'manage']]]],
    // Every signed-in person opens the to-do center, so these need no page grant.
    ['applicant', []],
    ['approver', []],
    ['unprivileged', []],
  ];
  for (const [role, businesses] of levels) {
    const key = `quality-approval-${role}`;
    const grants = [
      ...(['applicant', 'approver'].includes(role)
        ? catalogTables.map((id) => ({
            resource: { type: 'database.collection', id },
            actions: [
              {
                action: 'read',
                policy: {
                  type: 'database',
                  fields: ['code', 'name', 'active'],
                  recordAccess: ['allRecords'],
                },
              },
            ],
          }))
        : []),
      // Whoever holds an approval business works in approval management, which needs its page.
      ...(businesses.length
        ? [
            {
              resource: { type: 'page', id: SETTINGS_APPROVALS_PAGE_ID },
              actions: [{ action: 'access' }],
            },
          ]
        : []),
      ...businesses.map(([business, actions]) => ({
        resource: businessResource(business),
        actions: actions.map((action) => ({ action })),
      })),
    ];
    const group = await admin.fetch(
      '/authorization/permissionSets',
      post({ key, title: key, grants }),
    );
    if (!group.ok)
      throw new Error(`Quality role setup failed (${group.status}).`);
    const username = `approvalquality${role}`;
    const user = await admin.fetch(
      '/users',
      post({
        name: username,
        email: `${username}@example.test`,
        username,
        password,
        roleScopes: { app: [key] },
      }),
    );
    if (!user.ok)
      throw new Error(`Quality identity setup failed (${user.status}).`);
    const { data } = (await user.json()) as { data: { id: string } };
    identities.push({ role, username, id: data.id });
  }

  // One approval: the applicant starts it, the approver handles it.
  const marker = 'approval-quality-purchase';
  registerApprovalAction(application, {
    key: 'quality.note',
    label: { 'en-US': 'Record a note' },
    nodes: ['approve'],
    statuses: ['running'],
    target: 'task',
    roles: ['assignee'],
    bumpRevision: false,
    schema: z.strictObject({ comment: z.string().min(1) }),
    execute: (_ctx, input) => ({ data: { comment: input.comment } }),
  });
  const functionName = 'quality.echo';
  application.container.resolve(approvalFunctionsToken).register(
    defineApprovalFunction({
      name: functionName,
      title: marker,
      readOnly: true,
      args: z.string(),
      result: z.string(),
      run: (_context, text) => text,
    }),
  );
  const files = new Map(
    Object.entries({
      'approval.json': {
        name: 'Quality purchase',
        refKey: 'quality-purchases:{{title}}',
        title: '{{title}}',
        summary: ['total'],
      },
      'model.json': {
        fields: [
          { name: 'title', type: 'string' },
          { name: 'total', type: 'integer' },
          { name: 'decision', type: 'string' },
          {
            name: 'customer',
            type: 'belongsTo',
            target: catalogTables[0],
            targetKey: 'code',
            snapshot: [{ name: 'name', type: 'string' }],
            filter: { $and: [{ active: { $eq: true } }] },
            fields: [{ name: 'requestedName', type: 'string', from: 'name' }],
          },
          {
            name: 'products',
            type: 'hasMany',
            target: catalogTables[1],
            targetKey: 'code',
            snapshot: [{ name: 'name', type: 'string' }],
            filter: { $and: [{ active: { $eq: true } }] },
          },
        ],
      },
      'flow.json': {
        start: {
          draft: true,
          initiators: [
            { type: 'role', params: { roles: ['quality-approval-applicant'] } },
          ],
        },
        nodes: [
          {
            key: 'review',
            type: 'approve',
            name: 'Review',
            actions: { extensions: { 'quality.note': true } },
            assignee: {
              type: 'role',
              params: { roles: ['quality-approval-approver'] },
            },
          },
          ...['receipt', 'archive'].map((key) => ({
            key,
            name: key,
            type: 'cc',
            to: [{ type: 'applicant' }],
          })),
        ],
      },
      'permissions.json': {
        fields: {
          title: {
            start: 'req',
            resubmit: 'edit',
            review: 'read',
            receipt: 'read',
            archive: 'read',
          },
          total: { start: 'edit', resubmit: 'edit', review: 'read' },
          decision: { review: 'edit' },
          customer: { start: 'edit', resubmit: 'edit', review: 'edit' },
          products: { start: 'edit', resubmit: 'edit', review: 'edit' },
        },
      },
    }).map(([file, value]) => [file, JSON.stringify(value)]),
  );
  files.set(
    'hooks/beforeStart.ts',
    `import { defineHook } from '@nocobase/app-plugin-approvals/hooks';
import type { Values } from '../approval-env';
export default defineHook<Values, 'beforeStart'>({
  id: 'check-total', title: 'Test event', description: 'Check the request', kind: 'custom',
  run(ctx) { if ((ctx.values.total ?? 0) < 0) return ctx.reject({ field: 'total', message: 'Enter a nonnegative total.' }); }
});`,
  );
  const imported = await application.container
    .resolve(approvalDefinitionsServiceToken)
    .importPackage(
      { key: 'quality-purchase', files },
      { activate: true, origin: { commit: marker } },
    );
  const delivery = await connection
    .repository(COLLECTIONS.deliveries)
    .findOne({ filter: { key: 'quality-purchase', reference: marker } });
  if (!delivery) throw new Error('Missing approval delivery.');
  const deliveryId = String(delivery.id);
  if (!imported.activated)
    throw new Error(`Quality approval setup failed (${imported.status}).`);
  await connection.repository(COLLECTIONS.settings).updateMany({
    filter: { key: 'quality-purchase' },
    values: { enabled: true },
  });
  const applicant = await signIn(
    { fetch: server.fetch, publicBasePath: application.publicBasePath },
    { username: 'approvalqualityapplicant', password },
  );
  const { data: form } = (await (
    await applicant.fetch('/approvalFlows/quality-purchase/startForm')
  ).json()) as { data: { versionId: string; revision: number } };
  const start = async (submit: boolean) => {
    const response = await applicant.fetch(
      '/approvalFlows/quality-purchase/documents',
      post({
        versionId: form.versionId,
        revision: form.revision,
        values: { title: marker, total: 120 },
        submit,
        requestId: randomUUID(),
      }),
    );
    if (response.status !== 201)
      throw new Error(
        `Quality document setup failed (${response.status}): ${await response.text()}`,
      );
    return ((await response.json()) as { data: { id: string } }).data.id;
  };
  const runningId = await start(true);
  const draftId = await start(false);
  const [task] = await connection
    .repository<{ id: string }>(COLLECTIONS.tasks)
    .findMany({ filter: { status: 'pending' } });
  if (!task) throw new Error('The seeded task was not created.');
  const taskId = String(task.id);
  // Waiting for longer than the default `overdueAfterHours`, so the Overdue tab has an item.
  const waitingSince = new Date(Date.now() - 4 * 24 * 60 * 60 * 1000);
  await connection.repository(COLLECTIONS.tasks).updateOne({
    filter: { id: taskId },
    values: { createdAt: waitingSince, workStartedAt: waitingSince },
  });
  // Add cases after the original running task and draft so their IDs and bindings stay stable.
  const approver = await signIn(
    { fetch: server.fetch, publicBasePath: application.publicBasePath },
    { username: 'approvalqualityapprover', password },
  );
  const decide = async (action: 'return' | 'approve') => {
    const id = await start(true);
    const path = '/approvalFlows/documents/' + id;
    const { data: opened } = (await (await approver.fetch(path)).json()) as {
      data: { run: { revision: number }; myTasks: { id: string }[] };
    };
    const response = await approver.fetch(
      '/approvalFlows/tasks/' + opened.myTasks[0]!.id + '/' + action,
      post({
        requestId: randomUUID(),
        revision: opened.run.revision,
        ...(action === 'return'
          ? { target: 'applicant', comment: 'Update the order' }
          : {}),
      }),
    );
    if (!response.ok)
      throw new Error('Quality decision failed: ' + response.status);
    return id;
  };
  const returnedId = await decide('return');
  const approvedId = await decide('approve');
  const {
    data: { myCopies },
  } = (await (
    await applicant.fetch('/approvalFlows/documents/' + approvedId)
  ).json()) as { data: { myCopies: { taskId: string }[] } };
  if (myCopies.length !== 2) throw new Error('Expected two copies.');
  const copies = myCopies.map(({ taskId: id }) => ({
    id,
    documentId: approvedId,
    marker,
  }));
  const documentPath = '/approvalFlows/documents/{id}';
  const attachmentId = '92f00e00-4040-4000-8000-000000002144';
  const uploadedById = identities.find(({ role }) => role === 'applicant')!.id;
  const at = new Date('2026-11-30T00:00:00.000Z');
  const attachmentKey = `approvals/attachments/${attachmentId}.txt`;
  await application.container
    .resolve(driveManagerToken)
    .use('local')
    .put(attachmentKey, marker);
  await connection.repository(COLLECTIONS.attachments).createOne({
    values: {
      id: attachmentId,
      documentId: runningId,
      uploadedById,
      key: attachmentKey,
      disk: 'local',
      filename: `${marker}.txt`,
      ext: 'txt',
      mimeType: 'text/plain',
      size: Buffer.byteLength(marker),
      createdAt: at,
      updatedAt: at,
    },
  });
  const participants =
    'Decided by the approval: its initiators, the document’s applicant and its task assignees.';

  const manifestFile = path.join(directory, 'manifest.json');
  await writeFile(
    manifestFile,
    JSON.stringify(
      {
        identities,
        projects: [],
        entities: {
          approvalExampleCustomers: [
            { id: entries[0].code, marker: entries[0].name },
          ],
          approvalExampleProducts: [
            { id: entries[1].code, marker: entries[1].name },
          ],
          approvalFlows: [{ id: 'quality-purchase', marker }],
          approvalFlowVersions: [
            {
              id: form.versionId,
              key: 'quality-purchase',
              versionNo: 1,
              marker,
            },
          ],
          approvalFlowDeliveries: [
            { id: deliveryId, marker, key: 'quality-purchase', versionNo: 1 },
          ],
          approvalFunctions: [{ id: functionName, marker }],
          approvalDocuments: [
            { id: returnedId, status: 'returned', marker },
            { id: approvedId, status: 'approved', marker },
            {
              id: runningId,
              status: 'running',
              marker,
            },
            {
              id: draftId,
              status: 'draft',
              marker,
            },
          ],
          approvalFlowTasks: [
            { id: taskId, documentId: runningId, marker },
            ...copies,
          ],
          approvalFlowAttachments: [
            { id: attachmentId, documentId: runningId, uploadedById, marker },
          ],
        },
        permissions: {
          protectedRecords: [
            ...[
              { entity: 'approvalFlows', id: 'quality-purchase' },
              { entity: 'approvalFlowVersions', id: form.versionId },
            ].map((record) => ({
              ...record,
              marker,
              read: ['administrator', 'designer', 'coder', 'publisher'],
              write: ['administrator', 'designer', 'coder', 'publisher'],
            })),
            {
              entity: 'approvalFlowDeliveries',
              id: deliveryId,
              marker,
              read: ['administrator', 'designer', 'coder', 'publisher'],
              write: [],
            },
            ...catalogTables.map((entity, index) => ({
              entity,
              id: entries[index].code,
              marker: entries[index].name,
              read: ['administrator', 'applicant', 'approver'],
              write: ['administrator'],
            })),
            {
              entity: 'approvalFunctions',
              id: functionName,
              marker,
              read: ['administrator', 'designer', 'coder', 'publisher'],
              write: [],
            },
            {
              entity: 'approvalFlowAttachments',
              id: attachmentId,
              marker,
              read: ['administrator', 'documents', 'applicant', 'approver'],
              write: [],
            },
            {
              entity: 'approvalDocuments',
              id: runningId,
              marker,
              read: ['administrator', 'documents', 'applicant', 'approver'],
              // The participants act on it; approval managers (documents/manage) terminate it.
              write: ['administrator', 'documents', 'applicant', 'approver'],
            },
            {
              entity: 'approvalDocuments',
              id: draftId,
              marker,
              read: ['applicant'],
              write: ['applicant'],
            },
            {
              entity: 'approvalFlowTasks',
              id: taskId,
              marker,
              read: ['approver'],
              write: ['approver'],
            },
            ...copies.map(({ id }) => ({
              entity: 'approvalFlowTasks',
              id,
              marker,
              read: ['applicant'],
              write: ['applicant'],
            })),
            ...[returnedId, approvedId].map((id) => ({
              entity: 'approvalDocuments',
              id,
              marker,
              read: ['administrator', 'documents', 'applicant', 'approver'],
              // The applicant resubmits a returned document and approval managers terminate it.
              write:
                id === returnedId
                  ? ['administrator', 'documents', 'applicant']
                  : [],
            })),
          ],
          parameterBindings: [
            ...['fields', 'initiators', 'versions', 'settings'].map(
              (suffix) => ({
                method: 'GET',
                path: '/approvalFlows/{key}/' + suffix,
                params: { key: 'quality-purchase' },
              }),
            ),
            {
              method: 'GET',
              path: documentPath + '/events',
              params: { id: runningId },
            },
            ...['reject', 'return'].map((action) => ({
              method: 'POST',
              path: '/approvalFlows/tasks/{taskId}/' + action,
              params: { taskId },
            })),
            ...[
              ['cancel', returnedId],
              ['submit', draftId],
              ['comment', runningId],
              ['withdraw', runningId],
            ].map(([action, id]) => ({
              method: 'POST',
              path: documentPath + '/' + action,
              params: { id },
            })),
            {
              method: 'POST',
              path: documentPath + '/executeAction',
              params: { id: runningId },
              body: {
                key: 'quality.note',
                taskId,
                input: { comment: marker },
                requestId: randomUUID(),
              },
            },
            ...copies.map((copy) => ({
              method: 'POST',
              path: '/approvalFlows/tasks/{taskId}/markRead',
              params: { taskId: copy.id },
            })),
            {
              method: 'POST',
              path: documentPath + '/resubmit',
              params: { id: returnedId },
            },
            // Terminating ends a running or returned document; the returned one keeps the running document for the
            // routes that need it in progress.
            {
              method: 'POST',
              path: documentPath + '/terminate',
              params: { id: returnedId },
              body: {
                requestId: randomUUID(),
                reason: `Quality check ${marker}`,
              },
              action: 'approvalFlows.documents/manage',
            },
            {
              method: 'GET',
              path: '/approvalFlows/{key}/relationOptions',
              params: {
                key: 'quality-purchase',
                field: 'customer',
                targetKey: entries[0].code,
              },
            },
            {
              method: 'GET',
              path: '/approvalFlows/{key}/relationOptions',
              params: {
                key: 'quality-purchase',
                documentId: runningId,
                field: 'products',
                all: 'true',
              },
            },
            {
              method: 'POST',
              path: `${documentPath}/precheck`,
              params: { id: draftId },
            },
            {
              method: 'POST',
              path: `${documentPath}/precheck`,
              params: { id: runningId },
            },
            {
              method: 'GET',
              path: documentPath,
              params: { id: runningId },
            },
            {
              method: 'GET',
              path: `${documentPath}/files/{fileId}`,
              params: { id: runningId, fileId: attachmentId },
            },
            {
              method: 'PATCH',
              path: documentPath,
              params: { id: draftId },
            },
            {
              method: 'POST',
              path: '/approvalFlows/tasks/{taskId}/approve',
              params: { taskId },
            },
            {
              method: 'GET',
              path: '/approvalFlows/{key}/overview',
              params: { key: 'quality-purchase' },
            },
            {
              method: 'GET',
              path: '/approvalFlows/{key}/startForm',
              params: { key: 'quality-purchase' },
            },
            {
              method: 'GET',
              path: '/approvalFlows/{key}/deliveries',
              params: { key: 'quality-purchase' },
            },
            {
              method: 'GET',
              path: '/approvalFlows/{key}/versions/{versionNo}',
              params: { key: 'quality-purchase', versionNo: '1' },
            },
          ],
          declarations: [
            ...[
              'functions',
              'noticeTemplates',
              'roles',
              ':key/deliveries',
              ':key/fields',
              ':key/initiators',
              ':key/versions',
            ].map((suffix) => ({
              resource: '/approvalFlows/' + suffix,
              action: 'approvalFlows.flows/view',
            })),
            {
              resource: '/approvalFlows/:key/versions/:versionNo',
              action: 'approvalFlows.flows/view',
              reason:
                'Deleting an unused version also requires approvalFlows.flows/delete.',
            },
            {
              resource: '/approvalFlows/people',
              action: null,
              reason:
                'Available through an eligible people field, an open task or management access.',
            },
            ...['counts', 'groups'].map((suffix) => ({
              resource: '/approvalFlows/tasks/' + suffix,
              action: null,
              reason:
                'The signed-in person sees their own task totals and groups.',
            })),
            ...[
              'submit',
              'cancel',
              'withdraw',
              'resubmit',
              'comment',
              'events',
            ].map((suffix) => ({
              resource: '/approvalFlows/documents/:id/' + suffix,
              action: null,
              reason: participants,
            })),
            {
              resource: '/approvalFlows/documents/:id/executeAction',
              action: null,
              reason:
                'A registered action requires the configured participant role and its enabled node. Quality note requires the pending assignee.',
            },
            {
              resource: '/approvalFlows/:key/relationOptions',
              action: null,
              reason:
                'The acting participant needs a writable relation field and system read access to the selected records and columns.',
            },
            {
              resource: '/approvalFlows/documents/:id/precheck',
              action: null,
              reason:
                'The applicant prechecks submission and the assigned person prechecks handling an open task.',
            },
            {
              resource: '/approvalFlows/attachments',
              action: null,
              reason:
                'Eligible approval initiators and participants in an in-flight document may upload.',
            },
            {
              resource: '/approvalFlows/documents/:id/files/:fileId',
              action: null,
              reason: `${participants} An administrator reads any with approvalFlows.documents/view.`,
            },
            {
              resource: '/approvalFlows/:key/startForm',
              action: null,
              reason: participants,
            },
            {
              resource: '/approvalFlows/:key/previewPath',
              action: null,
              reason: participants,
            },
            {
              resource: '/approvalFlows/:key/documents',
              action: null,
              reason: participants,
            },
            {
              resource: '/approvalFlows/documents/:id',
              action: null,
              reason: `${participants} An administrator reads any with approvalFlows.documents/view.`,
            },
            {
              resource: '/approvalFlows/tasks',
              action: null,
              reason: `${participants}`,
            },
            {
              resource: '/approvalFlows/tasks/:taskId/markRead',
              action: null,
              reason:
                'Only the recipient can change the read status of an individual copy.',
            },
            {
              resource: '/approvalFlows/tasks/:taskId/*',
              action: null,
              reason: `${participants}`,
            },
            {
              resource: '/approvalFlows/documents/:id/terminate',
              action: 'approvalFlows.documents/manage',
            },
            {
              resource: '/approvalFlows/documents',
              action: 'approvalFlows.documents/view',
              reason:
                'mine=true and refKey use approval participant visibility without a business action.',
            },
            {
              resource: '/approvalFlows',
              action: 'approvalFlows.flows/view',
              reason:
                'startable=true lists the signed-in person’s eligible flows.',
            },
            {
              resource: '/approvalFlows/:key/overview',
              action: 'approvalFlows.flows/view',
              reason: 'Reads an approval with its versions and open documents.',
            },
            {
              resource: '/approvalFlows/:key',
              action: 'approvalFlows.flows/delete',
              reason: 'DELETE is the only method on the approval itself.',
            },
            {
              resource: '/approvalFlows/:key/versions/:versionNo/enable',
              action: 'approvalFlows.flows/manage',
            },
            {
              resource: '/approvalFlows/:key/versions/:versionNo/env',
              action: 'approvalFlows.flows/configure',
            },
            {
              resource: '/approvalFlows/:key/settings',
              action: 'approvalFlows.flows/manage',
              reason: 'GET needs approvalFlows.flows/view.',
            },
          ],
        },
        declarations: [
          {
            on: ['GET /api/approvalFlows/tasks/groups'],
            access: 'own',
            reason:
              'Signed-in people only: pending, done and cc group the caller’s own tasks and copies, mine the documents the caller started or drafted.',
          },
        ],
      },
      null,
      2,
    ) + '\n',
    { mode: 0o600 },
  );

  if (process.argv.includes('--serve')) {
    const http = await startNodeAppServer(server, {
      hostname: '127.0.0.1',
      port: 0,
    });
    const address = http.address();
    if (!address || typeof address === 'string')
      throw new Error('Quality listener did not bind a TCP port.');
    console.log(
      JSON.stringify({
        manifestFile,
        url: `http://127.0.0.1:${address.port}${application.publicBasePath}`,
      }),
    );
    serving = true;
  } else {
    console.log(JSON.stringify({ manifestFile }));
  }
} finally {
  if (!serving) await server.close();
}
