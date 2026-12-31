import { checkApprovalPackageFully } from '../../server/code/check.js';
import { loggingToken } from '@nocobase/app-server/logging';
import * as templates from '../../server/notifications/application-templates.js';
import { authenticationToken } from '@nocobase/app-plugin-authentication';
import { authorizationToken } from '@nocobase/app-plugin-authorization';
// The approval center's routes in a running application: who may start, read and handle a document, what each
// identity sees, and how errors answer (docs/approval/spec/api.md sections 2–8).
import { randomUUID } from 'node:crypto';

import {
  DEFAULT_ADMIN_CREDENTIALS,
  signIn,
} from '@nocobase/app-plugin-authentication/testing';
import { driveManagerToken } from '@nocobase/app-server/drive';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  apiDocsToken,
  deriveAllCliCommands,
  findApiDocumentSchemaProblems,
  findUndeclaredApiRoutes,
} from '@nocobase/app-server/router';
import { SmtpChannel } from '@nocobase/app-plugin-notification-providers/server';
import { WebPushChannel } from '@nocobase/app-plugin-notification-web-push/server';
import { inAppNotificationStoreToken } from '@nocobase/app-plugin-notification-in-app/server';
import {
  userPreferencesServiceToken,
  USER_LOCALE_PREFERENCE_KEY,
} from '@nocobase/app-plugin-users/server';
import {
  cleanOrphanAttachments,
  type AttachmentRow,
} from '../../server/documents/attachments.js';
import { concurrencyServiceToken } from '@nocobase/app-plugin-concurrency/server';
import { createAppTest } from '@nocobase/app-testing/server';
import {
  databaseManagerToken,
  type DatabaseDriverRuntimeContext,
} from '@nocobase/db';
import { ServiceContainer } from '@nocobase/service-provider';
import { ApprovalNoticeExtensions } from '../../server/notifications/extensions.js';
import { approvalNoticeExtensionsToken } from '../../server/tokens.js';
import { describe, expect, vi, it as unit } from 'vitest';
import { z } from 'zod';
import {
  registerApprovalAction,
  registerApprovalNoticeEvent,
} from '../../server/index.js';
import type { ApprovalNotice } from '../../server/engine/engine.js';
import type { NodeResult } from '../../server/node-types.js';
import { createApprovalNotifier } from '../../server/notifications/index.js';
import {
  notificationServiceToken,
  type NotificationSendInput,
} from '@nocobase/notification';

import {
  approvalEngineToken,
  approvalExtensionsToken,
  approvalDefinitionsServiceToken,
  approvalViewsToken,
} from '../../server/tokens.js';
import { COLLECTIONS } from '../../shared/names.js';
import type { ApprovalStartForm } from '../../shared/views.js';
import { createApprovalFlowsTestServer, testConfig } from '../fixtures/app.js';
import { account, request } from '../helpers/http.js';

// Oracle DDL and requests are slow; the scenario makes many of them.
if (process.env.NOCOBASE_TEST_DB_DIALECT === 'oracle')
  vi.setConfig({ testTimeout: 300_000 });
else vi.setConfig({ testTimeout: 60_000 });

const test = createAppTest({
  createServer: createApprovalFlowsTestServer().create,
  config: testConfig,
  scope: 'test',
});

type Session = Awaited<ReturnType<typeof signIn>>;

const requestId = () => randomUUID();
const get = (session: Session, path: string) =>
  session.fetch(path, { headers: { 'Accept-Language': 'en-US' } });
async function data<T = any>(response: Response, status = 200): Promise<T> {
  const body = (await response.json()) as { data: T; error?: unknown };
  expect({ status: response.status, error: body.error ?? null }).toEqual({
    status,
    error: null,
  });
  return body.data;
}

const connection = (app: AppPluginApplication) =>
  app.container.resolve(databaseManagerToken).connection();

async function role(admin: Session, key: string, grants: unknown[] = []) {
  expect(
    (
      await admin.fetch(
        '/authorization/permissionSets',
        request({ key, title: key, grants }),
      )
    ).status,
  ).toBe(201);
}

async function person(
  admin: Session,
  testApp: Parameters<typeof signIn>[0],
  username: string,
  roleKey: string,
) {
  const user = account(username, roleKey);
  const created = await data<{ id: string }>(
    await admin.fetch('/users', request(user)),
    201,
  );
  return {
    id: String(created.id),
    session: await signIn(testApp, {
      username: user.username,
      password: user.password,
    }),
  };
}

const leaveFlow = {
  start: {
    draft: true,
    initiators: [{ type: 'role', params: { roles: ['staff'] } }],
  },
  nodes: [
    {
      key: 'lead',
      type: 'approve',
      name: 'Team lead',
      assignee: { type: 'role', params: { roles: ['leads'] } },
    },
  ],
};

/** A leave approval: staff start it, a lead approves (and fills `decision`), the applicant is copied. */
async function setUp(
  app: AppPluginApplication,
  testApp: any,
  overrides: Record<string, unknown> = {},
  grants: { staff?: unknown[]; lead?: unknown[] } = {},
) {
  const admin = await signIn(testApp, DEFAULT_ADMIN_CREDENTIALS);
  await role(admin, 'staff', grants.staff);
  await role(admin, 'leads', grants.lead);
  await role(admin, 'outsiders');
  await role(admin, 'auditors', [
    {
      resource: { type: 'approvalFlows', id: 'approvalFlows.documents' },
      actions: [{ action: 'view' }],
    },
  ]);
  const staff = await person(admin, testApp, 'stafftest', 'staff');
  const lead = await person(admin, testApp, 'leadtest', 'leads');
  const outsider = await person(admin, testApp, 'outsidertest', 'outsiders');
  const auditor = await person(admin, testApp, 'auditortest', 'auditors');

  const connection = app.container.resolve(databaseManagerToken).connection();
  await connection.builder.createCollection('leaveRequests', (table) => {
    table.bigInt('id').primary().autoIncrement().notNull();
    table.string('reason');
    table.integer('days');
    table.string('decision');
    table.string('secret');
  });
  const files = new Map(
    Object.entries({
      'approval.json': {
        name: 'Leave',

        title: '{{reason}}',
        summary: ['days', 'secret'],
      },
      'model.json': {
        fields: [
          { name: 'reason', type: 'string' },
          { name: 'days', type: 'integer' },
          { name: 'decision', type: 'string' },
          { name: 'secret', type: 'string' },
          {
            name: 'attachment',
            type: 'belongsTo',
            target: 'files',
            ui: { widget: 'file' },
          },
        ],
      },
      'flow.json': leaveFlow,
      'permissions.json': {
        fields: {
          reason: { start: 'req', resubmit: 'edit', lead: 'read' },
          days: { start: 'edit', resubmit: 'edit', lead: 'read' },
          decision: { lead: 'req' },
          attachment: { start: 'edit', resubmit: 'edit', lead: 'edit' },
        },
      },
      ...overrides,
    }).map(([file, value]) => [file, JSON.stringify(value)]),
  );
  const imported = await app.container
    .resolve(approvalDefinitionsServiceToken)
    .importPackage({ key: 'leave', files }, { activate: true });
  expect(imported.problems.filter(({ level }) => level === 'error')).toEqual(
    [],
  );
  await connection
    .repository(COLLECTIONS.settings)
    .updateMany({ filter: { key: 'leave' }, values: { enabled: true } });
  const { versionId, revision } = await data(
    await get(staff.session, '/approvalFlows/leave/startForm'),
  );
  return {
    admin,
    staff,
    lead,
    outsider,
    auditor,
    files,
    stamp: { versionId, revision },
  };
}

test('approval center query counts stay constant as flows and drafts grow', async ({
  app,
  testApp,
}) => {
  const { staff, outsider, files } = await setUp(app, testApp);
  const db = connection(app);
  const knex =
    await db.client<ReturnType<DatabaseDriverRuntimeContext['getClient']>>();
  const definitions = app.container.resolve(approvalDefinitionsServiceToken);
  const startable = '/approvalFlows?startable=true';
  const paths = [
    '/approvalFlows/tasks/groups',
    startable,
    '/approvalFlows/documents?mine=true',
  ];
  async function measure(size: number) {
    const counts: number[] = [];
    for (const path of paths) {
      // Exclude one-time schema discovery on the first request.
      await data(await get(staff.session, path));
      let queries = 0;
      const count = () => {
        queries++;
      };
      knex.on('query', count);
      try {
        const result = await data(await get(staff.session, path));
        expect(result.mine ?? result).toHaveLength(size);
        expect(queries).toBeGreaterThan(0);
        counts.push(queries);
      } finally {
        knex.off('query', count);
      }
    }
    return counts;
  }
  let baseline: number[] = [];
  for (let index = 1; index <= 10; index++) {
    const key = index === 1 ? 'leave' : 'leave' + index;
    if (index > 1) {
      await definitions.importPackage({ key, files }, { activate: true });
      await db
        .repository(COLLECTIONS.settings)
        .updateMany({ filter: { key }, values: { enabled: true } });
    }
    const { versionId, revision } = await data(
      await get(staff.session, '/approvalFlows/' + key + '/startForm'),
    );
    await data(
      await staff.session.fetch(
        '/approvalFlows/' + key + '/documents',
        request({
          versionId,
          revision,
          values: { reason: 'Trip' },
          submit: false,
          requestId: requestId(),
        }),
      ),
      201,
    );
    if (index === 3) baseline = await measure(index);
  }
  expect(await measure(10)).toEqual(baseline);
  expect(await data(await get(outsider.session, startable))).toEqual([]);
  const roles = app.container.resolve(authorizationToken).permissionSets;
  const assignment = randomUUID();
  await roles.assign({
    id: assignment,
    subject: { type: 'user', id: outsider.id },
    permissionSet: 'staff',
  });
  expect(await data(await get(outsider.session, startable))).toHaveLength(10);
  await db
    .repository(COLLECTIONS.settings)
    .updateMany({ filter: { key: 'leave' }, values: { enabled: false } });
  expect(await data(await get(outsider.session, startable))).toHaveLength(9);
  expect(
    (await data(await get(staff.session, '/approvalFlows/tasks/groups'))).mine,
  ).toContainEqual(
    expect.objectContaining({ approvalKey: 'leave', name: 'Leave' }),
  );
  await roles.revoke(assignment);
  expect(await data(await get(outsider.session, startable))).toEqual([]);

  const next = new Map(files);
  next.set(
    'approval.json',
    JSON.stringify({ name: 'Annual leave', title: '{{reason}}' }),
  );
  next.set(
    'flow.json',
    JSON.stringify({ ...leaveFlow, start: { draft: true, allUsers: true } }),
  );
  await definitions.importPackage(
    { key: 'leave2', files: next },
    { activate: true },
  );
  expect(await data(await get(outsider.session, startable))).toEqual([
    expect.objectContaining({ key: 'leave2', name: 'Annual leave' }),
  ]);
  expect(
    (await data(await get(staff.session, '/approvalFlows/tasks/groups'))).mine,
  ).toContainEqual(
    expect.objectContaining({ approvalKey: 'leave2', name: 'Annual leave' }),
  );
});

test('writes required start defaults without giving the applicant permission to set them', async ({
  app,
  testApp,
}) => {
  const { staff, stamp } = await setUp(app, testApp, {
    'approval.json': { name: 'Leave', title: '{{reason}}' },
    'model.json': {
      fields: [
        { name: 'reason', type: 'string', nullable: false },
        { name: 'balance', type: 'integer', nullable: false, defaultValue: 0 },
        {
          name: 'today',
          type: 'date',
          defaultValue: '{{today}}',
        },
        { name: 'localTime', type: 'time', defaultValue: '{{now}}' },
        { name: 'localDateTime', type: 'datetime', defaultValue: '{{now}}' },
        { name: 'instant', type: 'datetimeTz', defaultValue: '{{now}}' },
        {
          name: 'owner',
          type: 'belongsTo',
          target: 'users',
          nullable: false,
          defaultValue: '{{actor.id}}',
        },
      ],
    },
    'permissions.json': {
      fields: {
        reason: { start: 'edit', resubmit: 'edit', lead: 'read' },
        balance: { lead: 'read' },
        today: { start: 'read', lead: 'read' },
        localTime: { start: 'edit', lead: 'read' },
        localDateTime: { start: 'edit', lead: 'read' },
        instant: { start: 'edit', lead: 'read' },
        owner: { start: 'read', lead: 'read' },
      },
    },
  });
  const create = (values: object, submit: boolean) => {
    const init = request({ values, submit, ...stamp, requestId: requestId() });
    const headers = new Headers(init.headers);
    headers.set('x-timezone', 'Asia/Shanghai');
    return staff.session.fetch('/approvalFlows/leave/documents', {
      ...init,
      headers,
    });
  };
  const incomplete = await create({}, false);
  expect(incomplete.status).toBe(400);
  expect(await incomplete.json()).toMatchObject({
    error: { reason: 'INVALID_ARGUMENT' },
  });
  const forged = await create({ reason: 'Holiday', balance: 0 }, true);
  expect(forged.status).toBe(400);
  expect(await forged.json()).toMatchObject({
    error: { reason: 'FIELD_NOT_WRITABLE' },
  });

  const documents = connection(app).repository<{ id: string; data: string }>(
    COLLECTIONS.documents,
  );
  vi.useFakeTimers({ toFake: ['Date'] });
  try {
    vi.setSystemTime(new Date('2026-01-15T23:30:45.123Z'));
    expect(
      (await create({ reason: 'Holiday', today: '2026-01-01' }, true)).status,
    ).toBe(400);
    const expected = {
      today: '2026-01-16',
      localTime: '07:30:45',
      localDateTime: '2026-01-16T07:30:45.123',
      instant: '2026-01-15T23:30:45.123Z',
    };
    const formDefaults = async (timeZone: string) => {
      const form = await data<ApprovalStartForm>(
        await staff.session.fetch('/approvalFlows/leave/startForm', {
          headers: { 'x-timezone': timeZone },
        }),
      );
      return Object.fromEntries(
        form.fields.map(({ name, defaultValue }) => [name, defaultValue]),
      );
    };
    expect(await formDefaults('Asia/Shanghai')).toMatchObject(expected);
    expect(await formDefaults('Not/AZone')).toMatchObject({
      today: '2026-01-15',
      localTime: '23:30:45',
      localDateTime: '2026-01-15T23:30:45.123',
      instant: expected.instant,
    });

    for (const submit of [false, true]) {
      const result = await data<{ id: string }>(
        await create({ reason: '' }, submit),
        201,
      );
      expect(result).toHaveProperty('actions');
      expect(result).not.toHaveProperty('actions.urge');
      const stored = await documents.findOne({ filter: { id: result.id } });
      expect(JSON.parse(stored!.data)).toMatchObject({
        reason: '',
        balance: 0,
        ...expected,
        owner: { id: staff.id },
      });
      if (!submit) {
        vi.setSystemTime(new Date('2026-01-18T01:00:00Z'));
        const path = `/approvalFlows/documents/${result.id}`;
        expect(await data(await get(staff.session, path))).toMatchObject({
          values: { today: expected.today },
        });
        expect(
          await data(
            await staff.session.fetch(
              path + '/submit',
              request({ ...stamp, requestId: requestId() }),
            ),
          ),
        ).toMatchObject({
          values: { today: expected.today },
          initialValues: { today: expected.today },
        });
        vi.setSystemTime(new Date('2026-01-15T23:30:45.123Z'));
      }
    }
  } finally {
    vi.useRealTimers();
  }
});

test('shows snapshotted translated titles in detail, documents and tasks across a version change', async ({
  app,
  testApp,
}) => {
  // A single-select field reads as its option's label in each language, never as its stored value.
  const approval = {
    name: 'Leave',
    title: 'Original {{reason}}',
    localizedTitles: {
      'en-US': 'Leave for {{reason}} ({{kind}})',
      'zh-CN': '请假：{{reason}}（{{kind}}）',
    },
  };
  const { files, staff, lead, stamp } = await setUp(app, testApp, {
    'approval.json': approval,
    'model.json': {
      fields: [
        { name: 'reason', type: 'string', validation: { maxLength: 8 } },
        { name: 'kind', type: 'enum', values: ['annual', 'sick'] },
      ],
    },
    'permissions.json': {
      fields: {
        reason: { start: 'req', resubmit: 'edit', lead: 'read' },
        kind: { start: 'edit', resubmit: 'edit', lead: 'read' },
      },
    },
    'locales/en-US.json': { option: { kind: { annual: 'Annual leave' } } },
    'locales/zh-CN.json': { option: { kind: { annual: '年假' } } },
  });
  // A value the model refuses is explained in the reader's language.
  const tooLong = await staff.session.fetch(
    '/approvalFlows/leave/documents',
    request(
      {
        ...stamp,
        requestId: requestId(),
        submit: true,
        values: { reason: 'A long holiday', kind: 'annual' },
      },
      { locale: 'zh-CN' },
    ),
  );
  expect(tooLong.status).toBe(400);
  expect(await tooLong.json()).toMatchObject({
    error: {
      fieldViolations: [
        {
          field: 'values.reason',
          reason: 'MAX_LENGTH',
          description: '最多输入 8 个字符。',
        },
      ],
    },
  });
  // So is a required field left empty, without naming the field's stored name.
  const empty = await staff.session.fetch(
    '/approvalFlows/leave/documents',
    request(
      {
        ...stamp,
        requestId: requestId(),
        submit: true,
        values: { kind: 'annual' },
      },
      { locale: 'zh-CN' },
    ),
  );
  expect(await empty.json()).toMatchObject({
    error: {
      reason: 'FIELD_REQUIRED',
      fieldViolations: [
        {
          field: 'values.reason',
          reason: 'REQUIRED',
          description: '此字段必填。',
        },
      ],
    },
  });
  const created = await data(
    await staff.session.fetch(
      '/approvalFlows/leave/documents',
      request({
        ...stamp,
        requestId: requestId(),
        submit: true,
        values: { reason: 'Holiday', kind: 'annual' },
      }),
    ),
    201,
  );
  const next = new Map(files);
  next.set(
    'approval.json',
    JSON.stringify({
      ...approval,
      localizedTitles: { 'zh-CN': '新版 {{reason}}' },
    }),
  );
  await app.container
    .resolve(approvalDefinitionsServiceToken)
    .importPackage({ key: 'leave', files: next }, { activate: true });
  for (const [locale, title] of [
    ['en-US', 'Leave for Holiday (Annual leave)'],
    ['zh-CN', '请假：Holiday（年假）'],
    ['fr-FR', 'Leave for Holiday (Annual leave)'],
  ]) {
    expect(
      await data(
        await get(
          staff.session,
          `/approvalFlows/documents/${created.id}?locale=${locale}`,
        ),
      ),
    ).toMatchObject({ title });
    expect(
      await data(
        await get(
          staff.session,
          `/approvalFlows/documents?mine=true&locale=${locale}`,
        ),
      ),
    ).toMatchObject([{ title }]);
    expect(
      await data(
        await get(
          lead.session,
          `/approvalFlows/tasks?box=pending&locale=${locale}`,
        ),
      ),
    ).toMatchObject([{ document: { title } }]);
  }
});

test('shows an option labelled in Chinese only in the title of one untranslated template', async ({
  app,
  testApp,
}) => {
  // The application speaks English and the package names the option only in Chinese: the title still reads as the
  // label a Chinese reader and assignee already have, as the summary does, rather than as the stored value.
  const { staff, lead, stamp } = await setUp(app, testApp, {
    'approval.json': {
      name: 'Leave',
      title: '报销 · {{expenseType}}',
      summary: ['expenseType'],
    },
    'model.json': {
      fields: [
        { name: 'reason', type: 'string' },
        { name: 'expenseType', type: 'enum', values: ['travel', 'meal'] },
      ],
    },
    'permissions.json': {
      fields: {
        reason: { start: 'edit', resubmit: 'edit', lead: 'read' },
        expenseType: { start: 'edit', resubmit: 'edit', lead: 'read' },
      },
    },
    'locales/zh-CN.json': {
      option: { expenseType: { travel: '差旅' } },
    },
  });
  await app.container
    .resolve(userPreferencesServiceToken)
    .set(lead.id, USER_LOCALE_PREFERENCE_KEY, 'zh-CN');
  const created = await data<{ id: string }>(
    await staff.session.fetch(
      '/approvalFlows/leave/documents',
      request(
        {
          ...stamp,
          requestId: requestId(),
          submit: true,
          values: { expenseType: 'travel' },
        },
        { locale: 'zh-CN' },
      ),
    ),
    201,
  );
  const title = '报销 · 差旅';
  const zh = '?locale=zh-CN';
  expect(
    await data(
      await get(staff.session, `/approvalFlows/documents/${created.id}${zh}`),
    ),
  ).toMatchObject({ title });
  expect(
    await data(
      await get(
        staff.session,
        `/approvalFlows/documents?mine=true&locale=zh-CN`,
      ),
    ),
  ).toMatchObject([{ title }]);
  expect(
    await data(
      await get(lead.session, `/approvalFlows/tasks?box=pending&locale=zh-CN`),
    ),
  ).toMatchObject([{ document: { title } }]);
  expect((await inbox(app, lead.id, 1))[0]?.title).toContain(title);
});

test("fills {{applicant.nickname}} in a title with the applicant's shown name", async ({
  app,
  testApp,
}) => {
  // The users collection stores `name`, not `nickname`: a submitted title read ": Holiday" when it was taken literally.
  const template = '{{applicant.nickname}}: {{reason}}';
  const { staff, lead, stamp } = await setUp(app, testApp, {
    'approval.json': {
      name: 'Leave',
      title: template,
      localizedTitles: { 'zh-CN': `请假 ${template}` },
    },
  });
  await connection(app)
    .repository('user')
    .updateMany({ filter: { id: staff.id }, values: { name: 'Mia Member' } });
  const refKey = 'leave:42';
  const create = (submit: boolean) =>
    staff.session
      .fetch(
        '/approvalFlows/leave/documents',
        request({
          ...stamp,
          requestId: requestId(),
          submit,
          refKey,
          values: { reason: 'Holiday' },
        }),
      )
      .then((response) => data<{ id: string }>(response, 201));
  const documents = [await create(true), await create(false)];
  for (const [locale, title] of [
    ['en-US', 'Mia Member: Holiday'],
    ['zh-CN', '请假 Mia Member: Holiday'],
  ]) {
    for (const { id } of documents)
      expect(
        await data(
          await get(
            staff.session,
            `/approvalFlows/documents/${id}?locale=${locale}`,
          ),
        ),
      ).toMatchObject({ title });
    expect(
      await data(
        await get(
          staff.session,
          `/approvalFlows/documents?mine=true&locale=${locale}`,
        ),
      ),
    ).toMatchObject([{ title }, { title }]);
    expect(
      await data(
        await get(
          lead.session,
          `/approvalFlows/tasks?box=pending&locale=${locale}`,
        ),
      ),
    ).toMatchObject([{ document: { title } }]);
  }
  // Drafts linked to a record are searched by the same title.
  const linked = `/approvalFlows/documents?mine=true&refKey=${refKey}&q=`;
  expect(
    await data(await get(staff.session, `${linked}Mia%20Member`)),
  ).toHaveLength(2);
});

test('titles an approval without a title template with its name and number only', async ({
  app,
  testApp,
}) => {
  const { staff, stamp } = await setUp(app, testApp, {
    'approval.json': { name: 'Leave' },
  });
  for (const submit of [true, false]) {
    const { id } = await data<{ id: string }>(
      await staff.session.fetch(
        '/approvalFlows/leave/documents',
        request({
          ...stamp,
          requestId: requestId(),
          submit,
          values: { reason: 'Holiday' },
        }),
      ),
      201,
    );
    expect(
      await data(await get(staff.session, `/approvalFlows/documents/${id}`)),
    ).toMatchObject({ title: `Leave #${id}` });
  }
});

test('ui.document.submit data.document: existing drafts can be saved and submitted after a field is removed', async ({
  app,
  testApp,
}) => {
  const { staff, files, stamp } = await setUp(app, testApp, {
    'locales/en-US.json': {
      'field.privateNote': 'Project number',
      'field.days': 'Duration',
      'field.changedType': 'Explanation',
    },
    'model.json': {
      fields: ['reason', 'decision', 'privateNote', 'changedType']
        .map((name) => ({ name, type: 'string' }))
        .concat([{ name: 'days', type: 'integer' }]),
    },
    'permissions.json': {
      fields: {
        reason: { start: 'req', lead: 'read' },
        days: { start: 'edit' },
        privateNote: { start: 'edit', resubmit: 'read', lead: 'read' },
        changedType: { start: 'edit' },
        decision: { lead: 'req' },
      },
    },
    'approval.json': { name: 'Leave', title: '{{privateNote}}' },
  });
  const createDraft = (reason: string) =>
    staff.session
      .fetch(
        '/approvalFlows/leave/documents',
        request({
          values: {
            reason,
            days: 3,
            privateNote: 'confidential memo',
            changedType: 'incompatible',
          },
          ...stamp,
          submit: false,
          requestId: requestId(),
        }),
      )
      .then((response) => data<{ id: string }>(response, 201));
  const edited = await createDraft('Edit me');
  const untouched = await createDraft('Submit me');

  const next = new Map(files);
  next.set(
    'approval.json',
    JSON.stringify({ name: 'Leave', title: '{{reason}}' }),
  );
  next.set(
    'model.json',
    JSON.stringify({
      fields: [
        { name: 'reason', type: 'string' },
        { name: 'decision', type: 'string' },
        { name: 'privateNote', type: 'string' },
        { name: 'changedType', type: 'integer' },
      ],
    }),
  );
  next.set(
    'permissions.json',
    JSON.stringify({
      fields: {
        reason: { start: 'req', resubmit: 'edit', lead: 'read' },
        decision: { lead: 'req' },
        changedType: { start: 'edit' },
        privateNote: { lead: 'read' },
      },
    }),
  );
  const version = await app.container
    .resolve(approvalDefinitionsServiceToken)
    .importPackage({ key: 'leave', files: next }, { activate: true });
  expect(version).toMatchObject({ activated: true, versionNo: 2 });

  const editPath = `/approvalFlows/documents/${edited.id}`;
  const searched = await get(
    staff.session,
    '/approvalFlows/documents?mine=true&q=confidential',
  );
  expect(await searched.json()).toMatchObject({ data: [], meta: { total: 0 } });
  const reopened = await data(await get(staff.session, editPath));
  expect(reopened).toMatchObject({
    title: 'Edit me',
    values: { reason: 'Edit me', changedType: null },
    draftLoss: { fields: ['changedType'], concealed: true },
  });
  expect(reopened.draftLoss.labels.sort()).toEqual([
    'Duration',
    'Explanation',
    'Project number',
  ]);
  expect(JSON.stringify(reopened)).not.toMatch(
    /confidential memo|privateNote|incompatible/,
  );
  expect(
    JSON.parse(
      (await connection(app)
        .repository(COLLECTIONS.documents)
        .findOne({ filter: { id: edited.id } }))!.data as string,
    ),
  ).toMatchObject({ privateNote: 'confidential memo', days: 3 });
  const forbidden = await staff.session.fetch(
    editPath,
    request({ values: { days: 10 } }, { method: 'PATCH' }),
  );
  expect(forbidden.status).toBe(400);
  expect(await forbidden.json()).toMatchObject({
    error: { reason: 'FIELD_NOT_WRITABLE' },
  });
  expect(
    await data(
      await staff.session.fetch(
        editPath,
        request(
          { values: { reason: 'Saved after publishing' } },
          { method: 'PATCH' },
        ),
      ),
    ),
  ).toMatchObject({ status: 'draft' });

  const submitPath = `/approvalFlows/documents/${untouched.id}`;
  expect(
    await data(
      await staff.session.fetch(
        `${submitPath}/submit`,
        request({
          versionId: version.versionId,
          revision: 0,
          requestId: requestId(),
        }),
      ),
    ),
  ).toMatchObject({ status: 'running' });

  const db = connection(app);
  const documents = db.repository<{ id: string; data: string }>(
    COLLECTIONS.documents,
  );
  expect(
    JSON.parse((await documents.findOne({ filter: { id: edited.id } }))!.data),
  ).toEqual({ reason: 'Saved after publishing' });
  expect(
    JSON.parse(
      (await documents.findOne({ filter: { id: untouched.id } }))!.data,
    ),
  ).toEqual({ reason: 'Submit me' });
  const run = await db
    .repository<{ documentId: string; initialData: string }>(COLLECTIONS.runs)
    .findOne({ filter: { documentId: untouched.id } });
  expect(JSON.parse(run!.initialData)).toEqual({ reason: 'Submit me' });
});

test('ui.admin.documents ui.todo.list: document and pending task pages each read their snapshots in one query', async ({
  app,
  testApp,
}) => {
  const { auditor, lead, staff, stamp } = await setUp(app, testApp);
  const daysById = new Map<string, number>();
  for (const days of [1, 2, 3]) {
    const created = await data<{ id: string }>(
      await staff.session.fetch(
        '/approvalFlows/leave/documents',
        request({
          values: { reason: `Leave ${days}`, days },
          ...stamp,
          submit: true,
          requestId: requestId(),
        }),
      ),
      201,
    );
    daysById.set(created.id, days);
  }

  const db = connection(app);
  const table = COLLECTIONS.documents.toLowerCase();
  type Statement = { sql: string; bindings: readonly unknown[] };
  type QueryListener = (query: Statement) => void;
  const client = await db.client<{
    on(event: 'query', listener: QueryListener): void;
    removeListener(event: 'query', listener: QueryListener): void;
  }>();
  const statements: Statement[] = [];
  const listener: QueryListener = (query) => {
    if (
      /^\s*select\b/i.test(query.sql) &&
      query.sql.replaceAll('_', '').toLowerCase().includes(table)
    )
      statements.push(query);
  };
  client.on('query', listener);
  try {
    type Summary = { id: string; summary: Record<string, unknown> };
    const documents = await get(
      auditor.session,
      '/approvalFlows/documents?pageSize=2',
    );
    expect(documents.status).toBe(200);
    const page = (await documents.json()) as {
      data: Summary[];
      meta: { total: number };
    };
    expect(page.meta.total).toBe(3);
    expect(page.data).toHaveLength(2);
    for (const document of page.data) {
      expect(document.summary).toEqual({ days: daysById.get(document.id) });
    }
    const documentReads = statements.splice(0);
    const tasks = await data<{ document: Summary }[]>(
      await get(lead.session, '/approvalFlows/tasks?box=pending&pageSize=2'),
    );
    expect(tasks).toHaveLength(2);
    for (const { document } of tasks) {
      expect(document.summary).toEqual({ days: daysById.get(document.id) });
    }
    expect({
      documents: documentReads.map(({ bindings }) =>
        bindings.map(String).sort(),
      ),
      tasks: statements.map(({ bindings }) => bindings.map(String).sort()),
    }).toEqual({
      documents: [page.data.map(({ id }) => id).sort()],
      tasks: [tasks.map(({ document }) => document.id).sort()],
    });
  } finally {
    client.removeListener('query', listener);
  }
});

test('ui.detail.diff data.document data.document.diffFilter data.document.blindCheck ui.start.list ui.document.submit ui.todo.approve: each identity sees its own fields and the assignee can approve after a comment and reminder', async ({
  app,
  testApp,
}) => {
  const { admin, staff, lead, outsider, auditor, stamp } = await setUp(
    app,
    testApp,
  );

  // Starting: only the approval's initiators see it.
  const cards = await data<{ key: string }[]>(
    await get(staff.session, '/approvalFlows?startable=true'),
  );
  expect(cards.map((card) => card.key)).toEqual(['leave']);
  expect(
    await data(await get(outsider.session, '/approvalFlows?startable=true')),
  ).toEqual([]);
  expect((await get(outsider.session, '/approvalFlows')).status).toBe(403);
  const form = await data(
    await get(staff.session, '/approvalFlows/leave/startForm'),
  );
  expect(form).toMatchObject({ key: 'leave' });
  expect(form.fields).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ name: 'reason', permission: 'req' }),
    ]),
  );
  expect(JSON.stringify(form.fields)).not.toContain('secret');

  const path = await data(
    await staff.session.fetch(
      '/approvalFlows/leave/previewPath',
      request({ values: { reason: 'Trip', days: 2 } }),
    ),
  );
  expect(path).toMatchObject([
    { nodeKey: 'lead', assignees: [expect.objectContaining({ id: lead.id })] },
  ]);

  // Only a server plugin may grant exemptions. Draft ids must fit the database column.
  expect(
    (
      await get(
        staff.session,
        '/approvalFlows/leave/startForm?draftId=9223372036854775808',
      )
    ).status,
  ).toBe(400);
  expect(
    (
      await outsider.session.fetch(
        '/approvalFlows/leave/documents',
        request({
          ...stamp,
          values: { reason: 'Trip', days: 2 },
          submit: true,
          requestId: requestId(),
          skipEnabled: true,
          skipInitiator: true,
        }),
      )
    ).status,
  ).toBe(400);
  // A required start field is missing.
  const missing = await staff.session.fetch(
    '/approvalFlows/leave/documents',
    request({
      values: { days: 2 },
      ...stamp,
      submit: true,
      requestId: requestId(),
    }),
  );
  expect(missing.status).toBe(400);
  expect(await missing.json()).toMatchObject({
    error: {
      reason: 'FIELD_REQUIRED',
      fieldViolations: [expect.objectContaining({ field: 'values.reason' })],
    },
  });
  // A field the start node cannot write.
  const forbidden = await staff.session.fetch(
    '/approvalFlows/leave/documents',
    request({
      values: { reason: 'Trip', secret: 'x' },
      ...stamp,
      submit: true,
      requestId: requestId(),
    }),
  );
  expect(forbidden.status).toBe(400);
  expect(await forbidden.json()).toMatchObject({
    error: { reason: 'FIELD_NOT_WRITABLE' },
  });
  // Someone who is not an initiator.
  expect(
    (
      await outsider.session.fetch(
        '/approvalFlows/leave/documents',
        request({
          values: { reason: 'Trip' },
          ...stamp,
          submit: true,
          requestId: requestId(),
        }),
      )
    ).status,
  ).toBe(403);

  // A draft, changed, then submitted; the same requestId answers the same.
  const draft = await data(
    await staff.session.fetch(
      '/approvalFlows/leave/documents',
      request({
        values: { reason: 'Trip' },
        ...stamp,
        submit: false,
        requestId: requestId(),
      }),
    ),
    201,
  );
  expect(draft).toMatchObject({ status: 'draft', initialValues: null });
  const documentPath = `/approvalFlows/documents/${draft.id}`;
  expect(
    await data(
      await staff.session.fetch(
        documentPath,
        request({ values: { days: 3 } }, { method: 'PATCH' }),
      ),
    ),
  ).toMatchObject({ status: 'draft' });
  expect((await get(lead.session, documentPath)).status).toBe(403);
  const mine = await data<{ id: string; status: string }[]>(
    await get(staff.session, '/approvalFlows/documents?mine=true'),
  );
  expect(mine).toEqual([
    expect.objectContaining({ id: draft.id, status: 'draft' }),
  ]);

  const submitId = requestId();
  const submitted = await data(
    await staff.session.fetch(
      `${documentPath}/submit`,
      request({ ...stamp, requestId: submitId }),
    ),
  );
  expect(submitted).toMatchObject({ status: 'running' });
  const replay = await data(
    await staff.session.fetch(
      `${documentPath}/submit`,
      request({ ...stamp, requestId: submitId }),
    ),
  );
  expect(replay).toMatchObject({ status: 'running' });

  // The assignee's todo list and badge.
  const counts = await data(
    await get(lead.session, '/approvalFlows/tasks/counts'),
  );
  expect(counts).toMatchObject({ pending: 1 });
  // The todo center's navigation: the approval under each source that holds it.
  const leave = { approvalKey: 'leave', name: expect.any(String) };
  expect(
    await data(await get(lead.session, '/approvalFlows/tasks/groups')),
  ).toEqual({
    pending: [expect.objectContaining({ ...leave, count: 1 })],
    done: [],
    cc: [],
    mine: [],
  });
  expect(
    await data(await get(staff.session, '/approvalFlows/tasks/groups')),
  ).toMatchObject({
    pending: [],
    mine: [expect.objectContaining({ ...leave, count: 1, alert: 0 })],
  });
  const tasks = await data<{ task: { id: string } }[]>(
    await get(lead.session, '/approvalFlows/tasks?box=pending'),
  );
  expect(tasks).toHaveLength(1);
  const taskId = tasks[0]!.task.id;
  expect(
    await data(await get(staff.session, '/approvalFlows/tasks?box=pending')),
  ).toEqual([]);

  // Each identity reads its own fields and buttons.
  const asLead = await data(await get(lead.session, documentPath));
  expect(asLead.initialValues).toMatchObject({
    reason: 'Trip',
    days: 3,
    decision: null,
  });
  expect(asLead.myTasks).toEqual([
    expect.objectContaining({
      id: taskId,
      allowed: expect.arrayContaining(['approve', 'reject']),
    }),
  ]);
  expect(
    Object.fromEntries(
      asLead.fields.map((f: { name: string; permission: string }) => [
        f.name,
        f.permission,
      ]),
    ),
  ).toMatchObject({ reason: 'read', decision: 'req' });
  const asAuditor = await data(await get(auditor.session, documentPath));
  expect(asAuditor.myTasks).toEqual([]);
  expect(asAuditor.actions).toMatchObject({
    withdraw: { allowed: false },
    terminate: false,
    manage: false,
  });
  expect((await get(outsider.session, documentPath)).status).toBe(403);
  expect((await get(outsider.session, '/approvalFlows/documents')).status).toBe(
    403,
  );
  expect(
    (await data(await get(auditor.session, '/approvalFlows/documents'))).length,
  ).toBe(1);

  // Only the assignee handles the task, with the node's required field.
  expect(
    (
      await staff.session.fetch(
        `/approvalFlows/tasks/${taskId}/approve`,
        request({ requestId: requestId(), revision: asLead.run.revision }),
      )
    ).status,
  ).toBe(403);
  const noDecision = await lead.session.fetch(
    `/approvalFlows/tasks/${taskId}/approve`,
    request({ requestId: requestId(), revision: asLead.run.revision }),
  );
  expect(noDecision.status).toBe(400);
  expect(await noDecision.json()).toMatchObject({
    error: { reason: 'FIELD_REQUIRED' },
  });
  const commented = await data(
    await staff.session.fetch(
      `${documentPath}/comment`,
      request({ requestId: requestId(), comment: 'Please review this week' }),
    ),
  );
  expect(commented.run.revision).toBe(asLead.run.revision);
  const approved = await data(
    await lead.session.fetch(
      `/approvalFlows/tasks/${taskId}/approve`,
      request({
        requestId: requestId(),
        revision: asLead.run.revision,
        values: { decision: 'ok' },
      }),
    ),
  );
  expect(approved).toMatchObject({
    document: {
      status: 'approved',
      values: { decision: 'ok' },
      initialValues: asLead.initialValues,
    },
    task: { id: taskId, status: 'approved' },
    next: null,
  });
  const stale = await lead.session.fetch(
    `/approvalFlows/tasks/${taskId}/approve`,
    request({
      requestId: requestId(),
      revision: asLead.run.revision,
    }),
  );
  expect(stale.status).toBe(409);
  expect(await stale.json()).toMatchObject({
    error: { reason: 'DOCUMENT_CHANGED' },
  });
  const done = await data(
    await get(lead.session, '/approvalFlows/tasks?box=done'),
  );
  expect(done).toHaveLength(1);
  const asApplicant = await data(await get(staff.session, documentPath));
  expect(asApplicant.initialValues).toMatchObject({ reason: 'Trip', days: 3 });
  expect(asApplicant.initialValues).not.toHaveProperty('decision');
  // A disabled extension can leave a restricted event in the database.
  await connection(app)
    .repository(COLLECTIONS.events)
    .createOne({
      values: {
        runId: asLead.run.id,
        action: 'former_extension',
        at: new Date(),
        data: '{}',
        automated: false,
      },
    });
  const events = await data<
    { action: string; data: Record<string, unknown> }[]
  >(await get(staff.session, `${documentPath}/events`));
  expect(events.map((event) => event.action)).toEqual([
    'submit',
    'comment',
    'approve',
  ]);
  expect(events[0]?.data['initialValues']).toMatchObject({
    reason: 'Trip',
    days: 3,
  });
  expect(events[0]?.data['initialValues']).not.toHaveProperty('decision');
  expect(
    events.find((event) => event.action === 'approve')?.data['changes'],
  ).toEqual({});
  const leadEvents = await data(
    await get(lead.session, `${documentPath}/events`),
  );
  expect(
    leadEvents.find((event: { action: string }) => event.action === 'approve')
      .data.changes,
  ).toEqual({
    decision: { from: null, to: 'ok' },
  });

  expect((await admin.fetch('/approvalFlows', { headers: {} })).status).toBe(
    200,
  );
});

test('ui.document.withdraw ui.document.delete: the applicant withdraws a running document to change, resubmit or cancel it, and deletes a draft', async ({
  app,
  testApp,
}) => {
  const { admin, staff, lead, stamp } = await setUp(app, testApp);
  const start = (submit: boolean) =>
    staff.session.fetch(
      '/approvalFlows/leave/documents',
      request({
        values: { reason: 'Trip' },
        ...stamp,
        submit,
        requestId: requestId(),
      }),
    );
  const running = await data(await start(true), 201);
  const runningPath = `/approvalFlows/documents/${running.id}`;
  expect(running.actions).toMatchObject({ withdraw: { allowed: true } });
  expect(
    (
      await lead.session.fetch(
        `${runningPath}/withdraw`,
        request({ requestId: requestId() }),
      )
    ).status,
  ).toBe(403);
  expect(
    await data(
      await staff.session.fetch(
        `${runningPath}/withdraw`,
        request({ requestId: requestId() }),
      ),
    ),
  ).toMatchObject({ status: 'returned', revisionCause: 'withdraw' });
  // The step it waited at was not skipped: the run ended while it was in progress.
  const withdrawn = await data(await staff.session.fetch(runningPath));
  expect(withdrawn.run.nodes[0]).toMatchObject({ status: 'stopped' });
  expect(withdrawn.actions).toMatchObject({ resubmit: true, cancel: true });
  // It waits for its applicant: counted and listed for them, and gone from the approver's tasks.
  const counts = async (session: typeof staff.session) =>
    data(await get(session, '/approvalFlows/tasks/counts'));
  expect(await counts(lead.session)).toMatchObject({ pending: 0, toRevise: 0 });
  expect(await counts(staff.session)).toMatchObject({
    pending: 0,
    toRevise: 1,
  });
  expect(
    await data(await get(staff.session, '/approvalFlows/tasks/groups')),
  ).toMatchObject({
    pending: [],
    mine: [{ approvalKey: 'leave', count: 1, alert: 1 }],
  });
  const toRevise = async () =>
    data(
      await get(
        staff.session,
        '/approvalFlows/documents?mine=true&status=returned',
      ),
    );
  expect(await toRevise()).toMatchObject([
    { id: running.id, status: 'returned', revisionCause: 'withdraw' },
  ]);
  expect(
    (
      await staff.session.fetch(runningPath, {
        method: 'DELETE',
        headers: { Origin: 'http://localhost' },
      })
    ).status,
  ).toBe(400);

  const again = await data(
    await staff.session.fetch(
      `${runningPath}/resubmit`,
      request({
        requestId: requestId(),
        runId: withdrawn.run.id,
        revision: withdrawn.run.revision,
        values: { reason: 'Later trip' },
      }),
    ),
  );
  expect(again).toMatchObject({
    id: running.id,
    status: 'running',
    values: { reason: 'Later trip' },
    run: { seq: 2 },
  });
  expect(again).not.toHaveProperty('revisionCause');
  expect(await counts(lead.session)).toMatchObject({ pending: 1 });
  expect(await counts(staff.session)).toMatchObject({ toRevise: 0 });

  // Returned instead of withdrawn: the same list, told apart by the cause; canceling takes it off for good.
  const [task] = (await data(await get(lead.session, runningPath))).myTasks;
  await data(
    await lead.session.fetch(
      `/approvalFlows/tasks/${task.id}/return`,
      request({
        requestId: requestId(),
        revision: again.run.revision,
        target: 'applicant',
        comment: 'Add the dates',
      }),
    ),
  );
  expect(await toRevise()).toMatchObject([
    { id: running.id, revisionCause: 'return' },
  ]);
  expect(
    await data(
      await staff.session.fetch(
        `${runningPath}/cancel`,
        request({ requestId: requestId() }),
      ),
    ),
  ).toMatchObject({
    status: 'withdrawn',
    actions: { resubmit: false, cancel: false, edit: false },
  });
  expect(await toRevise()).toEqual([]);
  expect(await counts(staff.session)).toMatchObject({ toRevise: 0 });

  const draft = await data(await start(false), 201);
  const draftPath = `/approvalFlows/documents/${draft.id}`;
  expect(
    (
      await staff.session.fetch(draftPath, {
        method: 'DELETE',
        headers: { Origin: 'http://localhost' },
      })
    ).status,
  ).toBe(204);
  // Identity comes before existence: nobody is a participant of a missing record, only an administrator learns it.
  expect((await get(staff.session, draftPath)).status).toBe(403);
  expect((await get(admin, draftPath)).status).toBe(404);
  // Document routes take numeric ids only; another segment is no document route.
  expect(
    (await get(staff.session, '/approvalFlows/documents/unbound')).status,
  ).toBe(404);
});

test('documents.manage: an approval manager terminates and takes administrator actions without transfer', async ({
  app,
  testApp,
}) => {
  registerApprovalAction(app, {
    key: 'manage.note',
    nodes: ['approve'],
    label: { 'en-US': 'Manager note' },
    target: 'document',
    roles: ['admin'],
    statuses: ['running'],
    bumpRevision: false,
    schema: z.strictObject({ comment: z.string().min(1) }),
    execute: (_context, { comment }) => ({ data: { comment } }),
  });
  const { admin, staff, lead, auditor, stamp } = await setUp(app, testApp, {
    'flow.json': {
      ...leaveFlow,
      nodes: [
        {
          ...leaveFlow.nodes[0],
          actions: { extensions: { 'manage.note': true } },
        },
      ],
    },
  });
  await role(admin, 'managers', [
    {
      resource: { type: 'approvalFlows', id: 'approvalFlows.documents' },
      actions: [{ action: 'view' }, { action: 'manage' }],
    },
  ]);
  const manager = await person(admin, testApp, 'managertest', 'managers');
  const start = async () =>
    data(
      await staff.session.fetch(
        '/approvalFlows/leave/documents',
        request({
          values: { reason: 'Trip' },
          ...stamp,
          submit: true,
          requestId: requestId(),
        }),
      ),
      201,
    );
  const document = await start();
  const path = `/approvalFlows/documents/${document.id}`;
  const terminate = (session: Session, reason = 'Duplicate request') =>
    session.fetch(
      `${path}/terminate`,
      request({ requestId: requestId(), reason, skipHooks: true }),
    );

  // Only a holder of documents/manage is offered terminating and the administrator's custom action.
  const asManager = await data(await get(manager.session, path));
  expect(asManager.actions).toMatchObject({ terminate: true, manage: true });
  expect(asManager.actions.extensions).toEqual([
    expect.objectContaining({ key: 'manage.note' }),
  ]);
  const asAuditor = await data(await get(auditor.session, path));
  expect(asAuditor.actions).toMatchObject({ terminate: false, manage: false });
  expect(asAuditor.actions.extensions).toEqual([]);
  const denied = await terminate(auditor.session);
  expect(denied.status).toBe(403);
  expect(JSON.stringify(await denied.json())).toContain(
    'approvalFlows.documents/manage',
  );
  const note = (session: Session) =>
    session.fetch(
      `${path}/executeAction`,
      request({
        key: 'manage.note',
        revision: asManager.run.revision,
        input: { comment: 'Checked' },
        requestId: requestId(),
      }),
    );
  expect((await note(auditor.session)).status).toBe(403);
  await data(await note(manager.session));

  const [task] = asManager.run.nodes[0].tasks;
  const transfer = (session: Session, userId: string) =>
    session.fetch(
      `/approvalFlows/tasks/${task.id}/transfer`,
      request({ requestId: requestId(), userId }),
    );
  for (const session of [manager.session, admin, lead.session])
    expect((await transfer(session, manager.id)).status).toBe(404);
  // A terminated document stays terminated, with the reason in its history.
  expect((await terminate(manager.session, ' ')).status).toBe(400);
  expect(await data(await terminate(manager.session))).toMatchObject({
    status: 'terminated',
    actions: { terminate: false },
  });
  expect((await terminate(manager.session)).status).toBe(400);

  const other = await start();
  const given: Record<string, readonly string[]> = {
    'run-1': ['approvalFlows.documents/view', 'approvalFlows.documents/manage'],
    'run-view': ['approvalFlows.documents/view'],
    'run-manage': ['approvalFlows.documents/manage'],
  };
  const release = app.container
    .resolve(authenticationToken)
    .addCredentialResolver(async (headers) =>
      headers.has('x-test-agent')
        ? {
            type: 'run',
            id: headers.get('x-test-agent')!,
            userId: manager.id,
            scheme: 'runToken',
            actions: async () => new Set(given[headers.get('x-test-agent')!]),
          }
        : undefined,
    );
  try {
    for (const [id, agent] of [[other.id, 'run-1']]) {
      const init = request({ requestId: requestId(), reason: 'Out of date' });
      await data(
        await testApp.request(`/approvalFlows/documents/${id}/terminate`, {
          ...init,
          headers: { ...init.headers, 'x-test-agent': agent },
        }),
      );
    }
    const viaAgent = (url: string) =>
      testApp.request(url, { headers: { 'x-test-agent': 'run-view' } });
    const documentUrl = `/approvalFlows/documents/${other.id}`;
    expect((await viaAgent(documentUrl)).status).toBe(200);
    expect((await viaAgent(documentUrl + '/files/1')).status).toBe(403);
    expect((await viaAgent('/approvalFlows/tasks')).status).toBe(403);
    // Managing approvals is enough to look people up, together with the view it requires; viewing alone is not.
    const people = (agent: string) =>
      testApp.request('/approvalFlows/people?q=stafftest', {
        headers: { 'x-test-agent': agent },
      });
    expect(await data(await people('run-1'))).toEqual([
      expect.objectContaining({ id: staff.id, username: 'stafftest' }),
    ]);
    for (const agent of ['run-view', 'run-manage'])
      expect((await people(agent)).status).toBe(403);
  } finally {
    release();
  }
  for (const [id, viaAgent] of [
    [document.id, false],
    [other.id, true],
  ] as const) {
    const events = await data<{ id: string; action: string }[]>(
      await get(manager.session, `/approvalFlows/documents/${id}/events`),
    );
    const terminated = events.filter((event) => event.action === 'terminate');
    expect(terminated).toEqual([
      expect.objectContaining({
        actor: expect.objectContaining({ id: manager.id }),
        viaAgent,
        ...(id === document.id
          ? {
              data: expect.objectContaining({
                hooksSkipped: true,
                reason: 'Duplicate request',
              }),
            }
          : {}),
      }),
    ]);
    const stored = await connection(app)
      .repository<{ automated: unknown }>(COLLECTIONS.events)
      .findOne({ filter: { id: terminated[0]!.id } });
    expect(Boolean(stored?.automated)).toBe(viaAgent);
  }
});

test('ui.todo.list: list summaries keep only what the list may see, with titles; people search is for participants', async ({
  app,
  testApp,
}) => {
  const { staff, lead, outsider, admin, stamp } = await setUp(app, testApp);
  const created = await data<{ id: string }>(
    await staff.session.fetch(
      '/approvalFlows/leave/documents',
      request({
        values: { reason: 'Trip', days: 2 },
        ...stamp,
        submit: true,
        requestId: requestId(),
      }),
    ),
    201,
  );
  const directory = app.container.resolve(approvalViewsToken);
  expect(await directory.people(undefined, 1, { allowedIds: [] })).toEqual([]);
  expect(
    await directory.people(undefined, 1, {
      allowedIds: [staff.id, lead.id, outsider.id],
      excludeIds: [staff.id],
      excludeId: lead.id,
    }),
  ).toMatchObject([{ id: outsider.id }]);
  // The summary is projected from stored data: store a field the approvers' columns do not show.
  await connection(app)
    .repository(COLLECTIONS.documents)
    .updateMany({
      filter: { id: created.id },
      values: {
        data: JSON.stringify({ reason: 'Trip', days: 2, secret: 'hidden' }),
      },
    });

  const [item] = await data<
    {
      document: {
        summary: Record<string, unknown>;
        summaryTitles: Record<string, string>;
        summaryDisplay: Record<string, { interface: string; widget: string }>;
      };
    }[]
  >(await get(lead.session, '/approvalFlows/tasks?box=pending'));
  expect(item?.document.summary).toEqual({ days: 2 });
  expect(Object.keys(item?.document.summaryTitles ?? {})).toEqual(['days']);
  // The list formats each summary value by its field, as the document page does.
  expect(item?.document.summaryDisplay).toEqual({
    days: expect.objectContaining({ interface: 'integer', widget: 'number' }),
  });
  const [mine] = await data<{ summary: Record<string, unknown> }[]>(
    await get(staff.session, '/approvalFlows/documents?mine=true'),
  );
  expect(mine?.summary).toEqual({ days: 2 });
  const [managed] = await data<{ summary: Record<string, unknown> }[]>(
    await get(admin, '/approvalFlows/documents'),
  );
  // A field no column shows stays out of every summary, management's included.
  expect(managed?.summary).toEqual({ days: 2 });
  // Management's list says who holds the open tasks and when the document last changed (ui.md 5.15).
  expect(managed).toMatchObject({
    assignees: [{ id: lead.id }],
    lastActionAt: expect.any(String),
  });

  // People: whoever has an open task may search; nobody else.
  const found = await data<{ id: string; nickname: string }[]>(
    await get(lead.session, '/approvalFlows/people?q=stafftest'),
  );
  expect(found.map((person) => person.id)).toContain(staff.id);
  // A task holder sees names only; whoever configures or manages also sees what tells namesakes apart.
  expect(found.find((person) => person.id === staff.id)).toEqual({
    id: staff.id,
    nickname: 'stafftest',
  });
  const namesake = await data<{ id: string }>(
    await admin.fetch(
      '/users',
      request({ ...account('stafftwin', 'leads'), name: 'stafftest' }),
    ),
    201,
  );
  const twins = await data<Record<string, unknown>[]>(
    await get(admin, '/approvalFlows/people?q=stafft'),
  );
  expect(twins).toEqual([
    {
      id: staff.id,
      nickname: 'stafftest',
      username: 'stafftest',
      email: 's***@example.test',
      roles: ['staff'],
      ambiguous: true,
    },
    {
      id: String(namesake.id),
      nickname: 'stafftest',
      username: 'stafftwin',
      email: 's***@example.test',
      roles: ['leads'],
      ambiguous: true,
    },
  ]);
  const refused = await get(outsider.session, '/approvalFlows/people?q=staff');
  expect(refused.status).toBe(403);
  expect(await refused.json()).toMatchObject({
    error: { reason: 'PERMISSION_DENIED' },
  });
  // The search over the whole list matches the applicant's name and the record's number.
  const applicant = found.find((person) => person.id === staff.id)!;
  const byApplicant = await data<{ id: string }[]>(
    await get(
      admin,
      `/approvalFlows/documents?q=${encodeURIComponent(applicant.nickname)}`,
    ),
  );
  expect(byApplicant.map((entry) => entry.id)).toEqual([String(created.id)]);
  const byNumber = await data<{ id: string }[]>(
    await get(admin, `/approvalFlows/documents?q=${created.id}`),
  );
  expect(byNumber).toHaveLength(1);
  // Disabled people are listed only to someone who holds the handover permission.
  expect(
    (await get(lead.session, '/approvalFlows/people?disabled=true')).status,
  ).toBe(403);
});

test('ui.admin.documents: the whole list counts its tabs, orders by waiting and marks the tasks nobody holds', async ({
  app,
  testApp,
}) => {
  const { staff, admin, stamp } = await setUp(app, testApp);
  const submit = async (reason: string) =>
    data<{ id: string }>(
      await staff.session.fetch(
        '/approvalFlows/leave/documents',
        request({
          values: { reason, days: 1 },
          ...stamp,
          submit: true,
          requestId: requestId(),
        }),
      ),
      201,
    );
  const older = await submit('First');
  const newer = await submit('Second');
  // The older document's step lost its people.
  const db = connection(app);
  const run = await db
    .repository<{ id: string }>(COLLECTIONS.runs)
    .findOne({ filter: { documentId: older.id, latest: true } });
  await db.repository(COLLECTIONS.tasks).updateMany({
    filter: { runId: run!.id },
    values: { status: 'unassigned', assigneeId: null },
  });

  const list = async (query: string) =>
    (await get(admin, `/approvalFlows/documents?${query}`)).json() as Promise<{
      data: {
        id: string;
        waitingSince?: string | null;
        unassigned?: boolean;
      }[];
      meta: { counts?: Record<string, number> };
    }>;
  const submitted = await list('status=running,returned');
  expect(submitted.data.map((item) => item.id)).toEqual([newer.id, older.id]);
  expect(submitted.meta.counts).toEqual({
    running: 2,
    returned: 0,
    finished: 0,
    all: 2,
  });
  expect(submitted.data[0]).toMatchObject({
    waitingSince: expect.any(String),
    unassigned: false,
  });
  expect(submitted.data[1]).toMatchObject({ unassigned: true });
  const waiting = await list('status=running,returned&sort=waiting');
  expect(waiting.data.map((item) => item.id)).toEqual([older.id, newer.id]);
  // The counts follow the search and the approval, not the tab.
  const returned = await list('status=returned');
  expect(returned.data).toEqual([]);
  expect(returned.meta.counts?.running).toBe(2);
  expect((await list('q=Nothing-like-this')).meta.counts?.all).toBe(0);
  // An applicant's own list has no counts.
  const mine = await (
    await get(staff.session, '/approvalFlows/documents?mine=true')
  ).json();
  expect(mine.meta.counts).toBeUndefined();
});

test('every approval center route is declared in the API document', async ({
  app,
}) => {
  expect(findUndeclaredApiRoutes(app)).toEqual([]);
  const document = await app.container.resolve(apiDocsToken).getDocument();
  expect(findApiDocumentSchemaProblems(document)).toEqual([]);
  expect(document.components?.schemas?.ApprovalFlowsVersion).toMatchObject({
    properties: {
      inFlight: {
        description: 'Running and returned documents locked to this version.',
      },
    },
  });
  expect(
    document.components?.schemas?.ApprovalFlowsVersionDetail,
  ).toMatchObject({
    properties: { inFlight: { type: 'integer' }, files: { type: 'object' } },
  });
  const paths = Object.entries(document.paths ?? {}).filter(([path]) =>
    path.startsWith('/api/approvalFlows'),
  );
  const schemas = Object.entries(document.components?.schemas ?? {}).filter(
    ([key]) => key.startsWith('ApprovalFlows'),
  );
  expect(JSON.stringify([paths, schemas])).not.toMatch(
    /delegat|vacantSince|recall|assignVacant|giveBack|\burge\b/i,
  );
  expect(
    document.paths?.['/api/approvalFlows/tasks']?.get?.parameters,
  ).toContainEqual(
    expect.objectContaining({
      name: 'box',
      schema: expect.objectContaining({ enum: ['pending', 'done', 'cc'] }),
    }),
  );
  expect(
    document.paths?.['/api/approvalFlows/{key}/versions/{versionNo}/copy']
      ?.post,
  ).toMatchObject({
    operationId: 'approvalFlowsCopyVersion',
    'x-cli': {
      command: 'approvals versions copy',
      action: 'approvalFlows.flows/view',
      requiresAny: [
        'approvalFlows.flows/configure',
        'approvalFlows.flows/manage',
      ],
    },
  });
  expect(document.paths?.['/api/approvalFlows/{key}']?.delete).toBeDefined();
  expect(
    document.paths?.['/api/approvalFlows/{key}/versions/{versionNo}']?.delete,
  ).toBeDefined();
  expect(
    document.paths?.['/api/approvalFlows/documents/{id}/terminate']?.post,
  ).toMatchObject({
    operationId: 'approvalFlowsTerminateDocument',
    security: expect.arrayContaining([{ runToken: [] }]),
    'x-cli': {
      action: 'approvalFlows.documents/manage',
      requiresAll: ['approvalFlows.documents/view'],
    },
  });
  // What a person does in their own name takes no business action, so no agent can be given it.
  for (const operation of [
    document.paths?.['/api/approvalFlows/tasks/{taskId}/approve']?.post,
    document.paths?.['/api/approvalFlows/documents/{id}/executeAction']?.post,
    document.paths?.['/api/approvalFlows/{key}/documents']?.post,
  ]) {
    expect(operation).toMatchObject({
      'x-cli': { hidden: true, identities: ['person'] },
    });
    expect(JSON.stringify(operation?.security)).not.toContain('runToken');
  }
  expect(
    document.paths?.['/api/approvalFlows/{key}/versions/{versionNo}/enable']
      ?.post,
  ).toMatchObject({ operationId: 'approvalFlowsEnableVersion' });
  for (const name of [
    'ListNoticeTemplates',
    'ListFields',
    'GetSettings',
    'ListInitiators',
  ]) {
    const operation = paths
      .flatMap(([, item]) => Object.values(item ?? {}))
      .find((op) => op?.operationId === 'approvalFlows' + name);
    expect(operation).toMatchObject({
      'x-cli': { hidden: true, action: 'approvalFlows.flows/view' },
    });
  }
  const commands = deriveAllCliCommands(document).filter((command) =>
    command.path.includes('/approvalFlows'),
  );
  expect(commands).toHaveLength(19);
  expect(
    commands
      .filter(({ confirm }) => confirm)
      .map(({ id }) => id)
      .sort(),
  ).toEqual([
    'approvals:delete',
    'approvals:documents:terminate',
    'approvals:settings:update',
    'approvals:versions:delete',
    'approvals:versions:enable',
  ]);
  expect(
    commands.find(({ id }) => id === 'approvals:versions:env:set'),
  ).toMatchObject({ body: { file: 'file' } });
  expect(
    Object.fromEntries(commands.map((command) => [command.id, command.action])),
  ).toMatchInlineSnapshot(`
    {
      "approvals:delete": "approvalFlows.flows/delete",
      "approvals:deliveries:list": "approvalFlows.flows/view",
      "approvals:documents:events:list": "approvalFlows.documents/view",
      "approvals:documents:get": "approvalFlows.documents/view",
      "approvals:documents:list": "approvalFlows.documents/view",
      "approvals:documents:terminate": "approvalFlows.documents/manage",
      "approvals:functions:list": "approvalFlows.flows/view",
      "approvals:get": "approvalFlows.flows/view",
      "approvals:list": "approvalFlows.flows/view",
      "approvals:people:list": undefined,
      "approvals:roles:list": "approvalFlows.flows/view",
      "approvals:settings:update": "approvalFlows.flows/publish",
      "approvals:tasks:list": undefined,
      "approvals:versions:copy": "approvalFlows.flows/view",
      "approvals:versions:delete": "approvalFlows.flows/delete",
      "approvals:versions:enable": "approvalFlows.flows/publish",
      "approvals:versions:env:set": "approvalFlows.flows/configure",
      "approvals:versions:get": "approvalFlows.flows/view",
      "approvals:versions:list": "approvalFlows.flows/view",
    }
  `);
  expect(
    commands.find((command) => command.id === 'approvals:people:list')
      ?.requiresAny,
  ).toEqual([
    'approvalFlows.flows/configure',
    'approvalFlows.documents/manage',
  ]);
  // Without the commercial extension the document names none of its permissions.
  expect(JSON.stringify(document)).not.toMatch(
    /flows\/(create|design)|documents\/handover|approvalFlows\.delegations/,
  );
  const ids = JSON.stringify(document);
  for (const id of [
    'approvalFlowsListFlows',
    'approvalFlowsCreateDocument',
    'approvalFlowsGetDocument',
    'approvalFlowsListTasks',
    'approvalFlowsApproveTask',
  ])
    expect(ids).toContain(id);
});

async function inbox(app: AppPluginApplication, userId: string, count: number) {
  const store = app.container.resolve(inAppNotificationStoreToken);
  const deadline = Date.now() + 10_000;
  for (;;) {
    const items = await store.list({ userId });
    if (items.length >= count || Date.now() >= deadline) return items;
    await new Promise<void>((resolve) => setTimeout(resolve, 50));
  }
}

unit(
  'keeps extension registration available without a notification host',
  async () => {
    const container = new ServiceContainer();
    const extensions = new ApprovalNoticeExtensions();
    container.instance(approvalNoticeExtensionsToken, extensions);
    const app = { container } as AppPluginApplication;
    expect(createApprovalNotifier(app, () => [])).toBeUndefined();
    const handle = await registerApprovalNoticeEvent(app, {
      event: 'leave.confirmed',
      context: 'approved',
      contributor: 'leave',
      contributorLabel: 'Leave',
      name: 'Confirmed',
      trigger: 'Confirmed',
      recipients: 'Applicant',
      locales: ['en-US'],
      variables: [],
      defaults: () => ({ title: 'Confirmed', body: 'Leave confirmed' }),
    });
    expect(extensions.list()).toHaveLength(1);
    await handle.notify({ documentId: '1', factId: 'confirmed' });
    handle.unregister();
    expect(extensions.list()).toHaveLength(0);
  },
);

test('engine.notify: the assignee is told of a new task, the applicant of the result, once each', async ({
  app,
  testApp,
}) => {
  const { staff, lead, stamp } = await setUp(app, testApp);
  const started = await data(
    await staff.session.fetch(
      '/approvalFlows/leave/documents',
      request({
        values: { reason: 'Moving house' },
        ...stamp,
        submit: true,
        requestId: requestId(),
      }),
    ),
    201,
  );
  const [todo] = await inbox(app, lead.id, 1);
  expect(todo).toMatchObject({
    kind: 'approvalFlows.todo',
    title: 'Leave: “Moving house” is waiting for you',
    body: '“Moving house” is at step “Team lead” and waiting for your action.',
    target: {
      type: 'route',
      path: `/approvals/${started.id}`,
    },
  });
  const [task] = await data<{ task: { id: string } }[]>(
    await get(lead.session, '/approvalFlows/tasks?box=pending'),
  );
  const approve = request({
    revision: started.run.revision,
    requestId: requestId(),
    values: { decision: 'ok' },
  });
  await data(
    await lead.session.fetch(
      `/approvalFlows/tasks/${task!.task.id}/approve`,
      approve,
    ),
  );
  const [result] = await inbox(app, staff.id, 1);
  expect(result).toMatchObject({
    kind: 'approvalFlows.approved',
    title: 'Your Leave “Moving house” was approved',
  });
  // A replayed request sends nothing again.
  await lead.session.fetch(
    `/approvalFlows/tasks/${task!.task.id}/approve`,
    approve,
  );
  // Nothing more arrives: give a stray notification a second, then count without waiting for more (waiting for a
  // second item would sit out the whole deadline and push the test past its timeout).
  await new Promise<void>((resolve) => setTimeout(resolve, 1000));
  expect(await inbox(app, staff.id, 0)).toHaveLength(1);
  expect(await inbox(app, lead.id, 0)).toHaveLength(1);
  const extension = await registerApprovalNoticeEvent(app, {
    event: 'leave.confirmed',
    context: 'approved',
    contributor: 'leave',
    contributorLabel: 'Leave',
    name: 'Confirmed',
    trigger: 'Confirmed',
    recipients: 'Applicant',
    locales: ['en-US'],
    variables: [],
    defaults: () => ({
      title: 'Confirmed {{document.title}}',
      body: 'Leave confirmed',
    }),
  });
  const templates = app.container.resolve(notificationServiceToken).templates;
  expect(templates.kind(extension.kind)?.policies).toContainEqual({
    type: 'in-app',
    policy: 'sender',
    adjustable: false,
  });
  await extension.notify({
    documentId: String(started.id),
    factId: 'confirmed',
  });
  expect(await inbox(app, staff.id, 2)).toContainEqual(
    expect.objectContaining({
      kind: extension.kind,
      title: 'Confirmed Moving house',
    }),
  );
  extension.unregister();
  expect(templates.kind(extension.kind)).toBeUndefined();
});

describe('notice.channels', () => {
  const it = createAppTest({
    scope: 'test',
    createServer: createApprovalFlowsTestServer().create,
    config: {
      ...testConfig,
      auth: { ...testConfig.auth, trustedOrigins: ['http://localhost'] },
      app: {
        publicOrigin: 'https://app.example.test',
        publicBasePath: '/team',
      },
      notification: {
        channels: {
          ...testConfig.notification.channels,
          mail: {
            type: 'smtp',
            host: '127.0.0.1',
            port: 25,
            secure: false,
            from: 'team@example.test',
          },
          // A group robot reaches nobody in particular, and a disabled channel nobody at all.
          robot: {
            type: 'feishu-webhook',
            webhookUrl: 'https://open.feishu.cn/open-apis/bot/v2/hook/test',
          },
          off: {
            type: 'sms',
            enabled: false,
          },
        },
      },
    },
  });
  it('stores one notification with separate inbox, email and browser deliveries', async ({
    app,
    testApp,
  }) => {
    const { staff, lead, stamp, admin } = await setUp(app, testApp);
    const mail = vi
      .spyOn(SmtpChannel.prototype, 'send')
      .mockResolvedValue({ status: 'accepted' });
    const push = vi
      .spyOn(WebPushChannel.prototype, 'send')
      .mockResolvedValue({ status: 'accepted' });
    const devices = vi
      .spyOn(WebPushChannel.prototype, 'resolveUsers')
      .mockResolvedValue(
        new Map([[lead.id, [{ id: 'browser', userId: lead.id }]]]),
      );
    const service = app.container.resolve(notificationServiceToken);
    const send = vi.spyOn(service, 'send');
    try {
      const submit = () =>
        staff.session
          .fetch(
            '/approvalFlows/leave/documents',
            request({
              values: { reason: 'Trip' },
              ...stamp,
              submit: true,
              requestId: requestId(),
            }),
          )
          .then((r) => data(r, 201));
      const doc = await submit();
      expect(send).toHaveBeenCalledTimes(1);
      const sent = await service.getByIdempotencyKey(
        send.mock.calls[0]![0].idempotencyKey!,
      );
      expect(sent?.deliveries).toHaveLength(3);
      // The page shows the channels a notification goes to, and none is recorded as skipped.
      const to = send.mock.calls[0]![0].to as { channelTypes: string[] };
      const shown = await data<{ channelTypes: string[] }>(
        await get(admin, '/notifications/preferences'),
      );
      expect([...to.channelTypes].sort()).toEqual(
        [...shown.channelTypes].sort(),
      );
      expect(await send.mock.results[0]!.value).toMatchObject({ skipped: [] });
      const [item] = await inbox(app, lead.id, 1);
      expect(item).toMatchObject({
        notificationId: sent!.notificationId,
        body: '“Trip” is at step “Team lead” and waiting for your action.',
        target: { type: 'route', path: '/approvals/' + doc.id },
      });
      await vi.waitFor(() => {
        expect(mail).toHaveBeenCalledTimes(1);
        expect(push).toHaveBeenCalledTimes(1);
      });
      expect(mail.mock.calls[0]![0].message.content.text).toBe(
        '“Trip” is at step “Team lead” and waiting for your action.\n\nhttps://app.example.test/team/approvals/' +
          doc.id,
      );
      expect(push.mock.calls[0]![0].message.message).toMatchObject({
        body: '“Trip” is at step “Team lead” and waiting for your action.',
        url: expect.stringMatching('/approvals/' + doc.id + '$'),
      });
      await data(
        await admin.fetch(
          '/notifications/kinds/approvalFlows.todo/template',
          request(
            {
              locale: 'en-US',
              channelType: 'email',
              revision: 0,
              overrides: { body: 'Review {{document.title}}' },
            },
            { method: 'PUT' },
          ),
        ),
      );
      const secondDoc = await submit();
      await vi.waitFor(() => expect(mail).toHaveBeenCalledTimes(2));
      expect(mail.mock.calls[1]![0].message.content.text).toBe(
        'Review Trip\n\nhttps://app.example.test/team/approvals/' +
          secondDoc.id,
      );
    } finally {
      devices.mockRestore();
      mail.mockRestore();
      push.mockRestore();
      send.mockRestore();
    }
  });
});

test('notice.applicationDefaults: live application templates resolve per part', async ({
  app,
  testApp,
}) => {
  const { admin, staff, lead, stamp } = await setUp(app, testApp);
  const update = (
    session: Session,
    event: string,
    revision: number,
    overrides: Record<string, string>,
    locale = 'en-US',
  ) =>
    session.fetch(
      '/notifications/templates/approvalFlows.' + event,
      request(
        { locale, channelType: 'in-app', revision, overrides },
        { method: 'PUT' },
      ),
    );
  const preview = (event: string, locale = 'en-US') =>
    admin
      .fetch(
        '/notifications/templates/approvalFlows.' + event + '/preview',
        request({ locale, channelType: 'in-app' }),
      )
      .then((r) => data(r));

  const kinds = await data(await get(admin, '/notifications/kinds'));
  expect(
    kinds
      .map((kind: { id: string }) => kind.id)
      .filter((id: string) => id.startsWith('approvalFlows.'))
      .sort(),
  ).toEqual(
    // Reminders and vacant steps take their texts from Approvals Pro and are not offered without it.
    ['approved', 'cc', 'rejected', 'returned', 'terminated', 'todo'].map(
      (event) => 'approvalFlows.' + event,
    ),
  );
  const initial = await preview('todo');
  const pushPreview = async () =>
    data(
      await admin.fetch(
        '/notifications/kinds/approvalFlows.todo/preview',
        request({ locale: 'en-US', channelType: 'web-push' }),
      ),
    );
  await data(
    await admin.fetch(
      '/notifications/kinds/approvalFlows.todo/template',
      request(
        {
          locale: 'en-US',
          channelType: 'web-push',
          revision: 0,
          overrides: { body: 'Open {{document.url}}' },
        },
        { method: 'PUT' },
      ),
    ),
  );
  expect((await pushPreview()).content.body).toBe(
    'Open https://app.example.test/approvals/123',
  );
  expect(initial.definition.title).toContain('{{document.title}}');
  expect(initial.content.title).toContain('Moving house');
  expect(
    (await update(staff.session, 'todo', 0, { title: 'Denied' })).status,
  ).toBe(403);
  expect(
    (await update(admin, 'todo', 0, { title: '{{values.secret}}' })).status,
  ).toBe(400);
  await data(
    await update(admin, 'todo', 0, {
      title: 'Global {{document.title}}',
      body: 'Global body',
    }),
  );
  expect((await update(admin, 'todo', 0, {})).status).toBe(409);
  expect((await preview('todo', 'zh-CN')).edition.overrides).toEqual({});
  await data(
    await staff.session.fetch(
      '/approvalFlows/leave/documents',
      request({
        values: { reason: 'Travel' },
        ...stamp,
        submit: true,
        requestId: requestId(),
      }),
    ),
    201,
  );
  expect(await inbox(app, lead.id, 1)).toContainEqual(
    expect.objectContaining({
      title: 'Global Travel',
      body: 'Global body',
    }),
  );
  await data(
    await admin.fetch(
      '/notifications/templates/approvalFlows.todo',
      request(
        { locale: 'en-US', channelType: 'in-app', revision: 1 },
        { method: 'DELETE' },
      ),
    ),
  );
  expect((await preview('todo')).definition).toEqual(initial.definition);
  expect((await pushPreview()).edition.overrides.body).toBe(
    'Open {{document.url}}',
  );
});

test('notice.delivery: a failed recipient leaves the document committed and the next assignee is notified', async ({
  app,
  testApp,
}) => {
  const { staff, lead, admin, stamp, outsider } = await setUp(app, testApp);
  const other = await person(admin, testApp, 'nextlead', 'leads');
  const service = app.container.resolve(notificationServiceToken);
  const logger = app.container
    .resolve(loggingToken)
    .getLogger('approval-flows');
  const warn = vi.spyOn(logger, 'warn');
  const notify = service.send.bind(service);
  const send = vi
    .spyOn(service, 'send')
    .mockRejectedValueOnce(new Error('Sensitive body'))
    .mockImplementationOnce(async (input) => {
      await notify(input);
      throw new Error('Lost acknowledgement');
    });
  const started = await data(
    await staff.session.fetch(
      '/approvalFlows/leave/documents',
      request({
        values: { reason: 'Trip' },
        ...stamp,
        submit: true,
        requestId: requestId(),
      }),
    ),
    201,
  );
  expect(started.status).toBe('running');
  const sends = send.mock.calls
    .map(([input]) => input)
    .filter(
      (
        input,
      ): input is NotificationSendInput & {
        template: string;
        to: { users: readonly string[]; channelTypes?: readonly string[] };
        data?: Record<string, unknown>;
      } =>
        'template' in input &&
        input.template === 'approvalFlows.todo' &&
        'users' in input.to,
    );
  expect(sends).toHaveLength(2);
  expect(sends.map((input) => input.to.users[0]).sort()).toEqual(
    [lead.id, other.id].sort(),
  );
  for (const input of sends) {
    expect([...(input.to.channelTypes ?? [])].sort()).toEqual([
      'in-app',
      'web-push',
    ]);
    expect(input.idempotencyKey).toMatch(
      new RegExp(':user:' + input.to.users[0] + '$'),
    );
    expect(Object.keys(input.data ?? {}).sort()).toEqual([
      'in-app',
      'web-push',
    ]);
  }
  const [missing, delivered] = sends;
  expect(
    await service.getByIdempotencyKey(missing.idempotencyKey!),
  ).toBeUndefined();
  const accepted = await service.getByIdempotencyKey(delivered.idempotencyKey!);
  expect(accepted?.notificationId).toBeTruthy();
  for (const input of sends) {
    expect(warn).toHaveBeenCalledWith(
      {
        key: input.idempotencyKey!.split(':user:')[0],
        userId: input.to.users[0],
      },
      expect.any(String),
    );
  }
  const repeated = await service.send(delivered);
  expect(repeated).toMatchObject({
    notificationId: accepted!.notificationId,
    deduplicated: true,
  });
  await expect(
    service.send({
      ...delivered,
      data: {
        ...delivered.data,
        'in-app': { title: 'Changed', body: 'Different' },
      },
    }),
  ).rejects.toMatchObject({ code: 'IDEMPOTENCY_KEY_CONFLICT' });
  expect(await inbox(app, delivered.to.users[0]!, 1)).toHaveLength(1);
  expect(await inbox(app, missing.to.users[0]!, 0)).toHaveLength(0);
  // The operator still has the exact safe request. Recheck access before replaying it.
  const recipient = missing.to.users[0] === lead.id ? lead : other;
  expect(
    (await get(outsider.session, '/approvalFlows/documents/' + started.id))
      .status,
  ).toBe(403);
  expect(
    (await get(recipient.session, '/approvalFlows/documents/' + started.id))
      .status,
  ).toBe(200);
  const store = app.container.resolve(inAppNotificationStoreToken);
  const offline = vi
    .spyOn(store, 'deliver')
    .mockRejectedValueOnce(new Error('Inbox unavailable'));
  const recovery = await service.send(missing);
  const deliveryId = recovery.deliveries[0]!.id;
  await vi.waitFor(async () =>
    expect(
      (await service.getByIdempotencyKey(missing.idempotencyKey!))?.summary
        .failed,
    ).toBe(1),
  );
  offline.mockRestore();
  await service.retryDelivery({ deliveryId, reason: 'Inbox restored' });
  expect(await inbox(app, recipient.id, 1)).toMatchObject([{ deliveryId }]);
  await vi.waitFor(async () =>
    expect(
      (await service.getByIdempotencyKey(missing.idempotencyKey!))?.summary
        .accepted,
    ).toBe(1),
  );
});

test('notice.delivery: preparation failures identify affected recipients without logging content and disabled users are skipped', async ({
  app,
  testApp,
}) => {
  const { staff, lead, stamp, outsider } = await setUp(app, testApp);
  const warn = vi.spyOn(
    app.container.resolve(loggingToken).getLogger('approval-flows'),
    'warn',
  );
  const prepare = vi
    .spyOn(templates, 'applicationTemplates')
    .mockRejectedValueOnce(new Error('Sensitive values'));
  const service = app.container.resolve(notificationServiceToken);
  const send = vi.spyOn(service, 'send');
  const created = await data(
    await staff.session.fetch(
      '/approvalFlows/leave/documents',
      request({
        values: { reason: 'Trip' },
        ...stamp,
        submit: true,
        requestId: requestId(),
      }),
    ),
    201,
  );
  prepare.mockRestore();
  expect(created.status).toBe('running');
  expect(send).not.toHaveBeenCalled();
  expect(warn).toHaveBeenCalledWith(
    { key: expect.stringMatching(/^approvalFlows:.*:todo:/), userId: lead.id },
    expect.any(String),
  );
  const db = connection(app);
  const document = await db
    .repository<ApprovalNotice['document']>(COLLECTIONS.documents)
    .findOne({ filter: { id: created.id } });
  const model = await app.container
    .resolve(approvalDefinitionsServiceToken)
    .model(stamp.versionId);
  await db.repository('user').updateMany({
    filter: { id: outsider.id },
    values: { disabledAt: new Date() },
  });
  const notifier = createApprovalNotifier(
    app,

    () => ['in-app'],
  )!;
  const notice: ApprovalNotice = {
    type: 'todo',
    channelTypes: ['in-app'],
    userIds: [outsider.id, lead.id, lead.id],
    model,
    key: requestId(),
    status: 'running',
    document: document!,
    nodeKey: 'lead',
    taskId: null,
    action: { type: 'submit', comment: null, actorId: staff.id },
  };
  warn.mockClear();
  // Without Approvals Pro a vacant step has no texts and is not sent.
  await notifier.send([
    { ...notice, channelTypes: [] },
    { ...notice, type: 'unassigned', key: requestId() },
    notice,
  ]);
  expect(send).toHaveBeenCalledTimes(1);
  expect(send).toHaveBeenCalledWith(
    expect.objectContaining({
      template: 'approvalFlows.todo',
      to: expect.objectContaining({ users: [lead.id] }),
    }),
  );
  expect(warn).not.toHaveBeenCalled();
  const [item] = await inbox(app, lead.id, 1);
  expect(item.target).toMatchObject({
    path: '/approvals/' + created.id,
  });
  expect(await inbox(app, outsider.id, 0)).toEqual([]);
  // A send without the engine's rule follows the version's own: its channels, or none for a muted event.
  const resolver = vi.spyOn(
    app.container.resolve(approvalExtensionsToken),
    'noticeResolver',
    'get',
  );
  send.mockClear();
  for (const channels of [['email'], []]) {
    resolver.mockReturnValue(() => ({ channels, byChannel: {} }));
    await notifier.send([
      { ...notice, channelTypes: ['in-app', 'email'], key: requestId() },
    ]);
  }
  resolver.mockRestore();
  expect(send).toHaveBeenCalledTimes(1);
  expect(send).toHaveBeenCalledWith(
    expect.objectContaining({
      template: 'approvalFlows.todo',
      to: { users: [lead.id], channelTypes: ['email'] },
    }),
  );
  // A plugin words why its step ended the document for each recipient.
  await notifier.send([
    {
      ...notice,
      type: 'terminated',
      status: 'withdrawn',
      key: requestId(),
      describe: async ({ userId, locale }) =>
        `Canceled for ${userId} ${locale}`,
    },
  ]);
  expect(send).toHaveBeenLastCalledWith(
    expect.objectContaining({
      template: 'approvalFlows.terminated',
      data: {
        'in-app': expect.objectContaining({
          body: expect.stringContaining(`Canceled for ${lead.id} en-US`),
        }),
      },
    }),
  );
  // A reader the plugin has no words for does not get the recorded reason instead.
  await notifier.send([
    {
      ...notice,
      type: 'terminated',
      status: 'withdrawn',
      key: requestId(),
      action: { type: 'terminate', comment: 'Restricted', actorId: null },
      describe: async () => undefined,
    },
  ]);
  expect(send).toHaveBeenCalledTimes(3);
  expect(JSON.stringify(send.mock.lastCall)).not.toContain('Restricted');
});

test('engine.cc: only the recipient may mark one copy, including previous rounds', async ({
  app,
  testApp,
}) => {
  const copy = (key: string) => ({
    key,
    name: key,
    type: 'cc',
    to: [{ type: 'applicant' }],
  });
  const { admin, staff, lead, outsider, stamp } = await setUp(app, testApp, {
    'approval.json': { name: 'Leave' },
    'flow.json': {
      ...leaveFlow,
      nodes: [copy('first'), copy('second'), ...leaveFlow.nodes],
    },
  });
  const created = await data(
    await staff.session.fetch(
      '/approvalFlows/leave/documents',
      request({
        ...stamp,
        requestId: requestId(),
        values: { reason: 'Trip' },
        submit: true,
      }),
    ),
    201,
  );
  const path = '/approvalFlows/documents/' + created.id;
  const detail = async (session: Session) => data(await get(session, path));
  expect(created.myTasks).toEqual([]);
  expect(created.myCopies).toMatchObject([
    { nodeName: 'first', runSeq: 1, status: 'unread' },
    { nodeName: 'second', runSeq: 1, status: 'unread' },
  ]);
  const [first, second] = created.myCopies;
  expect((await detail(admin)).myCopies).toEqual([]);
  const opened = await detail(lead.session);
  const mark = (session: Session, id: string, body: object) =>
    session.fetch('/approvalFlows/tasks/' + id + '/markRead', request(body));
  const legacy = { requestId: requestId() };
  const marked = await data(await mark(staff.session, first.taskId, legacy));
  expect(marked.task).toMatchObject({ id: first.taskId, status: 'read' });
  for (const session of [outsider.session, admin, lead.session])
    expect((await mark(session, first.taskId, legacy)).status).toBe(403);
  expect((await mark(lead.session, opened.myTasks[0].id, legacy)).status).toBe(
    400,
  );
  expect((await mark(staff.session, second.taskId, legacy)).status).toBe(409);
  expect(
    (
      await mark(staff.session, first.taskId, {
        requestId: requestId(),
        read: 'false',
      })
    ).status,
  ).toBe(400);
  expect(
    await data(
      await get(staff.session, '/approvalFlows/tasks?box=cc&read=false'),
    ),
  ).toMatchObject([{ copy: second }]);
  expect(
    await data(await get(staff.session, '/approvalFlows/tasks/counts')),
  ).toMatchObject({ ccUnread: 1 });
  await data(
    await lead.session.fetch(
      '/approvalFlows/tasks/' + opened.myTasks[0].id + '/return',
      request({
        requestId: requestId(),
        revision: opened.run.revision,
        target: 'applicant',
        comment: 'Revise',
      }),
    ),
  );
  const returned = await data(
    await mark(staff.session, first.taskId, {
      requestId: requestId(),
      read: false,
    }),
  );
  expect(returned.document.status).toBe('returned');
  expect(
    (await data(await mark(staff.session, first.taskId, legacy))).task.status,
  ).toBe('unread');
  const next = await data(
    await staff.session.fetch(
      path + '/resubmit',
      request({
        requestId: requestId(),
        runId: returned.document.run.id,
        revision: returned.document.run.revision,
        values: { reason: 'New trip' },
      }),
    ),
  );
  const old = await data(
    await mark(staff.session, second.taskId, {
      requestId: requestId(),
      read: true,
    }),
  );
  expect(old.document.myCopies).toMatchObject([
    first,
    { ...second, status: 'read' },
    { runSeq: 2, status: 'unread' },
    { runSeq: 2, status: 'unread' },
  ]);
  expect(old.document.run.revision).toBe(next.run.revision);
  expect(
    await data(await get(staff.session, '/approvalFlows/tasks/counts')),
  ).toMatchObject({ ccUnread: 3 });
});

test('data.document.diffFilter data.document.resubmit: a return narrows every applicant read until resubmission', async ({
  app,
  testApp,
}) => {
  const { staff, lead, outsider, auditor, stamp } = await setUp(app, testApp, {
    'approval.json': { name: 'Leave', summary: ['reason', 'decision', 'days'] },
    'flow.json': {
      ...leaveFlow,
      start: {
        ...leaveFlow.start,
        initiators: [
          ...leaveFlow.start.initiators,
          { type: 'role', params: { roles: ['leads'] } },
        ],
      },
      nodes: [
        ...leaveFlow.nodes,
        { key: 'copy', name: 'Copy', type: 'cc', to: [{ type: 'applicant' }] },
      ],
    },
    'permissions.json': {
      fields: {
        reason: { start: 'edit', lead: 'edit' },
        decision: { lead: 'edit', copy: 'read' },
        days: { resubmit: 'req', lead: 'read' },
      },
    },
  });
  const start = {
    ...stamp,
    requestId: requestId(),
    values: { reason: 'StartMarker' },
    submit: true,
    refKey: 'leave:42',
  };
  const create = () =>
    staff.session.fetch('/approvalFlows/leave/documents', request(start));
  const created = await data(await create(), 201);
  const lookup = '/approvalFlows/leave/startForm?requestId=' + start.requestId;
  expect(await data(await get(staff.session, lookup))).toMatchObject({
    createdDocumentId: created.id,
  });
  expect(await data(await get(lead.session, lookup))).not.toHaveProperty(
    'createdDocumentId',
  );
  const path = '/approvalFlows/documents/' + created.id;
  const act = async (action: string, values: object) => {
    const task = await data(await get(lead.session, path));
    return data(
      await lead.session.fetch(
        '/approvalFlows/tasks/' + task.myTasks[0].id + '/' + action,
        request({
          revision: task.run.revision,
          requestId: requestId(),
          values,
          ...(action === 'return'
            ? { target: 'applicant', comment: 'Revise' }
            : {}),
        }),
      ),
    );
  };
  await act('return', { reason: 'LeadMarker', decision: 'CopyMarker' });
  const hidden = /StartMarker|LeadMarker|CopyMarker|"reason"|"decision"/;
  const checkReturned = async () => {
    const replay = await data(await create(), 201);
    expect(replay).toMatchObject({ id: created.id, status: 'returned' });
    expect(JSON.stringify(replay)).not.toMatch(hidden);
    const detail = await data(await get(staff.session, path));
    expect(detail.status).toBe('returned');
    expect(JSON.stringify(detail)).not.toMatch(hidden);
    expect(detail.fields).toMatchObject([{ name: 'days', permission: 'req' }]);
    for (const query of ['mine=true', 'refKey=leave:42']) {
      const list = await data(
        await get(staff.session, '/approvalFlows/documents?' + query),
      );
      expect(list).toHaveLength(1);
      expect(JSON.stringify(list)).not.toMatch(hidden);
    }
    let token = '';
    do {
      const response = await get(
        staff.session,
        path +
          '/events?pageSize=1' +
          (token ? '&pageToken=' + encodeURIComponent(token) : ''),
      );
      const page = (await response.json()) as {
        meta: { nextPageToken?: string };
      };
      expect(response.status).toBe(200);
      expect(JSON.stringify(page)).not.toMatch(hidden);
      token = page.meta.nextPageToken ?? '';
    } while (token);
  };
  await checkReturned();
  for (const { session } of [lead, auditor]) {
    expect((await data(await get(session, path))).values).toMatchObject({
      reason: 'LeadMarker',
      decision: 'CopyMarker',
    });
  }
  expect((await get(outsider.session, path)).status).toBe(403);
  const first = (await data(await get(staff.session, path))).run;
  const packet = {
    requestId: requestId(),
    runId: first.id,
    revision: first.revision,
    values: { days: 3 },
  };
  const retry = (body: object) =>
    staff.session.fetch(path + '/resubmit', request(body));
  expect(
    (await retry({ ...packet, values: { reason: 'forged', days: 3 } })).status,
  ).toBe(400);
  const running = await data(await retry(packet));
  expect(running).toMatchObject({
    status: 'running',
    values: { reason: 'LeadMarker', decision: 'CopyMarker' },
    run: { seq: 2 },
  });
  await act('return', { reason: 'LeadMarker2' });
  await checkReturned();
  const replay = await data(await retry(packet));
  expect(replay.status).toBe('returned');
  expect(JSON.stringify(replay)).not.toMatch(hidden);
  expect((await retry({ ...packet, values: { days: 4 } })).status).toBe(409);
  expect((await retry({ requestId: requestId() })).status).toBe(409);
  await data(
    await retry({
      requestId: requestId(),
      runId: replay.run.id,
      revision: replay.run.revision,
      values: { days: 4 },
    }),
  );
  await act('approve', {});
  expect(await data(await get(staff.session, path))).toMatchObject({
    status: 'approved',
    values: { reason: 'LeadMarker2', decision: 'CopyMarker' },
  });
});

test('notice.permission notice.version: unsafe frozen templates and unverified keys cannot be read or searched', async ({
  app,
  testApp,
}) => {
  const { staff, lead, auditor, stamp, files } = await setUp(app, testApp);
  // Simulate a previously accepted version without passing it through today's activation checks.
  const legacy = Object.fromEntries(files);
  legacy['approval.json'] = JSON.stringify({
    name: 'Leave',
    title: '{{decision}}',
    localizedTitles: {
      'en-US': 'Secret {{decision}}',
      'zh-CN': '{{decision}}',
    },
    refKey: 'leave:{{decision}}',
  });
  const db = connection(app);
  await db.repository(COLLECTIONS.versions).updateMany({
    filter: { id: stamp.versionId },
    values: { files: JSON.stringify(legacy), hash: randomUUID() },
  });
  await expect(
    app.container
      .resolve(approvalDefinitionsServiceToken)
      .activate('leave', stamp.versionId),
  ).rejects.toMatchObject({ code: 'DEFINITION_INVALID' });
  const send = vi.spyOn(
    app.container.resolve(notificationServiceToken),
    'send',
  );
  const created = await data(
    await staff.session.fetch(
      '/approvalFlows/leave/documents',
      request({
        ...stamp,
        requestId: requestId(),
        values: { reason: 'Trip' },
        submit: true,
        refKey: 'leave:HiddenMarker',
      }),
    ),
    201,
  );
  const path = '/approvalFlows/documents/' + created.id;
  const task = await data(await get(lead.session, path));
  await data(
    await lead.session.fetch(
      '/approvalFlows/tasks/' + task.myTasks[0].id + '/return',
      request({
        revision: task.run.revision,
        requestId: requestId(),
        target: 'applicant',
        comment: 'Revise',
        values: { decision: 'HiddenMarker' },
      }),
    ),
  );
  for (const locale of ['en-US', 'zh-CN', 'fr-FR']) {
    expect(
      await data(await get(staff.session, path + '?locale=' + locale)),
    ).toMatchObject({ title: 'Leave #' + created.id, refKey: null });
  }
  for (const query of [
    'mine=true&q=HiddenMarker',
    'refKey=leave:HiddenMarker',
  ]) {
    const response = await get(
      staff.session,
      '/approvalFlows/documents?' + query,
    );
    expect(await response.json()).toMatchObject({
      data: [],
      meta: { total: 0 },
    });
  }
  expect(
    await (
      await get(auditor.session, '/approvalFlows/documents?q=HiddenMarker')
    ).json(),
  ).toMatchObject({ data: [], meta: { total: 0, counts: { all: 0 } } });
  expect(
    await data(
      await get(lead.session, '/approvalFlows/tasks?box=done&q=HiddenMarker'),
    ),
  ).toEqual([]);
  expect(
    await app.container
      .resolve(approvalViewsToken)
      .listSummaryByRefKey('leave:HiddenMarker'),
  ).toEqual([]);
  expect(JSON.stringify(await inbox(app, staff.id, 1))).not.toContain(
    'HiddenMarker',
  );
  expect(
    send.mock.calls.some(
      ([input]) =>
        'template' in input && input.template === 'approvalFlows.returned',
    ),
  ).toBe(true);
  expect(JSON.stringify(send.mock.calls)).not.toContain('HiddenMarker');
  const stored = await db
    .repository<ApprovalNotice['document']>(COLLECTIONS.documents)
    .findOne({ filter: { id: created.id } });
  expect(stored).toMatchObject({
    title: 'HiddenMarker',
    refKey: 'leave:HiddenMarker',
  });
  // Exercise the outbound payload without requiring an SMTP or Web Push server.
  const channels = ['email', 'web-push'];
  const notifier = createApprovalNotifier(
    app,

    () => channels,
  )!;
  const model = await app.container
    .resolve(approvalDefinitionsServiceToken)
    .model(stamp.versionId);
  send.mockClear();
  send.mockResolvedValueOnce({
    template: 'approvalFlows.returned',
    skipped: [],
    deduplicated: false,
    deliveries: [],
  });
  await notifier.send([
    {
      type: 'returned',
      channelTypes: channels,
      userIds: [staff.id],
      model,
      key: requestId(),
      status: 'returned',
      document: stored!,
      nodeKey: null,
      taskId: null,
      action: { type: 'return', comment: null, actorId: lead.id },
    },
  ]);
  expect(send).toHaveBeenCalledWith(
    expect.objectContaining({
      template: 'approvalFlows.returned',
      to: expect.objectContaining({ channelTypes: channels }),
      data: expect.objectContaining({
        email: expect.objectContaining({
          title: expect.stringContaining('Leave #' + created.id),
        }),
      }),
    }),
  );
  expect(JSON.stringify(send.mock.calls)).not.toContain('HiddenMarker');
});

test('data.document.refKey: reference lookups keep participant visibility and list summaries', async ({
  app,
  testApp,
}) => {
  const { staff, lead, auditor, outsider, stamp } = await setUp(app, testApp);
  const unknown = await data(
    await staff.session.fetch(
      '/approvalFlows/leave/documents',
      request({
        values: { reason: 'Vacation' },
        ...stamp,
        submit: true,
        refKey: 'leave:PrivateExplicitMarker',
        requestId: requestId(),
      }),
    ),
    201,
  );
  expect(unknown.refKey).toBeNull();
  expect(
    await app.container
      .resolve(approvalViewsToken)
      .listSummaryByRefKey('leave:PrivateExplicitMarker'),
  ).toEqual([]);
  const refKey = 'leave:42';
  const started = await data(
    await staff.session.fetch(
      '/approvalFlows/leave/documents',
      request({
        values: { reason: 'Vacation', days: 5 },
        ...stamp,
        submit: true,
        refKey,
        requestId: requestId(),
      }),
    ),
    201,
  );
  const path = '/approvalFlows/documents?refKey=' + encodeURIComponent(refKey);
  for (const { session } of [staff, lead, auditor]) {
    expect(await data(await get(session, path))).toMatchObject([
      { id: started.id, refKey, summary: { days: 5 } },
    ]);
  }
  const unlisted = await get(outsider.session, path);
  expect(await unlisted.json()).toMatchObject({ data: [], meta: { total: 0 } });
  const draft = await data(
    await staff.session.fetch(
      '/approvalFlows/leave/documents',
      request({
        values: { reason: 'Private draft' },
        ...stamp,
        submit: false,
        refKey,
        requestId: requestId(),
      }),
    ),
    201,
  );
  expect(await data(await get(staff.session, path))).toEqual(
    expect.arrayContaining([expect.objectContaining({ id: draft.id })]),
  );
  const progress = await app.container
    .resolve(approvalViewsToken)
    .listSummaryByRefKey(refKey);
  expect(progress).toMatchObject([
    { id: started.id, status: 'running', currentNodeKey: 'lead' },
  ]);
  expect(progress[0]).not.toHaveProperty('values');
  expect(progress[0]).not.toHaveProperty('initialValues');
  expect(progress[0]).not.toHaveProperty('summary');
});

test('deleting an unused flow removes draft files and extension data atomically', async ({
  app,
  testApp,
}) => {
  const { admin, staff, stamp } = await setUp(app, testApp);
  const body = new FormData();
  body.set('file', new File(['draft'], 'draft.txt', { type: 'text/plain' }));
  const attachment = await data(
    await staff.session.fetch('/approvalFlows/attachments?approvalKey=leave', {
      method: 'POST',
      headers: { Origin: 'http://localhost' },
      body,
    }),
    201,
  );
  const draft = await data(
    await staff.session.fetch(
      '/approvalFlows/leave/documents',
      request({
        ...stamp,
        submit: false,
        values: { reason: 'Trip', attachment },
        requestId: requestId(),
      }),
    ),
    201,
  );
  const db = connection(app);
  const rows = db.repository<AttachmentRow>(COLLECTIONS.attachments);
  const file = await rows.findOne({ filter: { id: attachment.fileId } });
  const disk = app.container.resolve(driveManagerToken).use(file!.disk);
  let removed = '';
  app.container.resolve(approvalExtensionsToken).definitionHooks = {
    removing: async (tx, key) => {
      expect(
        await tx
          .repository(COLLECTIONS.documents)
          .exists({ filter: { id: draft.id } }),
      ).toBe(false);
      removed = key;
    },
  };
  expect(
    (
      await admin.fetch(
        '/approvalFlows/leave',
        request(undefined, { method: 'DELETE' }),
      )
    ).status,
  ).toBe(204);
  expect(removed).toBe('leave');
  expect(await rows.exists({ filter: { id: attachment.fileId } })).toBe(false);
  expect(await disk.exists(file!.key)).toBe(false);
});

const upload = (session: Session, query = '?approvalKey=leave') => {
  const body = new FormData();
  body.set(
    'file',
    new File(['quoted price'], 'quote.txt', { type: 'text/plain' }),
  );
  return session.fetch('/approvalFlows/attachments' + query, {
    method: 'POST',
    headers: { Origin: 'http://localhost' },
    body,
  });
};

for (const mode of ['read', 'hide', 'absent'])
  test(
    'start disallows attachment upload: ' + mode,
    async ({ app, testApp }) => {
      const { staff } = await setUp(app, testApp, {
        'approval.json': { name: 'Leave' },
        ...(mode === 'absent'
          ? { 'model.json': { fields: [{ name: 'reason', type: 'string' }] } }
          : {}),
        'permissions.json': {
          fields: {
            reason: { start: 'req', lead: 'read' },
            ...(mode === 'absent'
              ? {}
              : { attachment: { start: mode, lead: 'read' } }),
          },
        },
      });
      expect((await upload(staff.session)).status).toBe(403);
    },
  );

test('a read-only reviewer can download nested files but cannot upload, even after returning the request', async ({
  app,
  testApp,
}) => {
  const { staff, lead, stamp } = await setUp(app, testApp, {
    'approval.json': { name: 'Leave' },
    'model.json': {
      fields: [
        { name: 'reason', type: 'string' },
        {
          name: 'group',
          type: 'hasOne',
          fields: [{ name: 'file', type: 'belongsTo', target: 'files' }],
        },
      ],
    },
    'permissions.json': {
      fields: {
        reason: { start: 'req', lead: 'read', resubmit: 'edit' },
        group: { start: 'edit', lead: 'read', resubmit: 'read' },
      },
    },
  });
  const file = await data(await upload(staff.session), 201);
  const started = await data(
    await staff.session.fetch(
      '/approvalFlows/leave/documents',
      request({
        ...stamp,
        submit: true,
        requestId: requestId(),
        values: { reason: 'Trip', group: { file } },
      }),
    ),
    201,
  );
  const path = '/approvalFlows/documents/' + started.id;
  const query = '?documentId=' + started.id;
  expect((await upload(lead.session, query)).status).toBe(403);
  expect((await get(lead.session, path + '/files/' + file.fileId)).status).toBe(
    200,
  );
  const view = await data(await get(lead.session, path));
  await data(
    await lead.session.fetch(
      '/approvalFlows/tasks/' + view.myTasks[0].id + '/return',
      request({
        requestId: requestId(),
        revision: view.run.revision,
        target: 'applicant',
        comment: 'Revise',
      }),
    ),
  );
  expect((await upload(staff.session, query)).status).toBe(403);
  expect(
    (await get(staff.session, path + '/files/' + file.fileId)).status,
  ).toBe(200);
});

test('only visible attachments can be reused across fields and rounds', async ({
  app,
  testApp,
}) => {
  const { staff, lead, stamp, auditor } = await setUp(app, testApp, {
    'approval.json': { name: 'Leave' },
    'model.json': {
      fields: [
        { name: 'reason', type: 'string' },
        { name: 'privateFile', type: 'belongsTo', target: 'files' },
        { name: 'proofs', type: 'hasMany', target: 'files' },
      ],
    },
    'permissions.json': {
      fields: {
        reason: { start: 'req', lead: 'read', resubmit: 'read' },
        privateFile: { start: 'req' },
        proofs: { lead: 'edit', resubmit: 'req' },
      },
    },
  });
  const privateFile = await data(await upload(staff.session), 201);
  const started = await data(
    await staff.session.fetch(
      '/approvalFlows/leave/documents',
      request({
        ...stamp,
        submit: true,
        requestId: requestId(),
        values: { reason: 'Trip', privateFile },
      }),
    ),
    201,
  );
  const path = '/approvalFlows/documents/' + started.id;
  const query = '?documentId=' + started.id;
  const hidden = path + '/files/' + privateFile.fileId;
  expect((await get(staff.session, hidden)).status).toBe(200);
  expect((await get(auditor.session, hidden)).status).toBe(200);
  const denied = await get(lead.session, hidden);
  expect(denied.status).toBe(404);
  expect(await denied.json()).toMatchObject({
    error: { reason: 'ATTACHMENT_NOT_FOUND' },
  });
  const view = await data(await get(lead.session, path));
  const task = '/approvalFlows/tasks/' + view.myTasks[0].id;
  const decide = (action: string, proof: unknown) =>
    lead.session.fetch(
      task + '/' + action,
      request({
        requestId: requestId(),
        revision: view.run.revision,
        values: { proofs: [proof] },
        ...(action === 'return'
          ? { target: 'applicant', comment: 'Please revise' }
          : {}),
      }),
    );
  const refused = await decide('approve', privateFile);
  expect(refused.status).toBe(400);
  expect(await refused.json()).toMatchObject({
    error: { reason: 'INVALID_ARGUMENT' },
  });
  const proof = await data(await upload(lead.session, query), 201);
  await data(await decide('return', proof));
  expect((await get(lead.session, hidden)).status).toBe(404);
  expect((await upload(lead.session, query)).status).toBe(403);
  expect((await get(staff.session, hidden)).status).toBe(404);
  const returned = await data(await get(staff.session, path));
  const replacement = await data(await upload(staff.session, query), 201);
  await data(
    await staff.session.fetch(
      path + '/resubmit',
      request({
        requestId: requestId(),
        runId: returned.run.id,
        revision: returned.run.revision,
        values: { proofs: [replacement] },
      }),
    ),
  );
  for (const ref of [proof, replacement])
    expect(
      (await get(lead.session, path + '/files/' + ref.fileId)).status,
    ).toBe(200);

  const second = await data(await get(lead.session, path));
  await data(
    await lead.session.fetch(
      '/approvalFlows/tasks/' + second.myTasks[0].id + '/approve',
      request({
        requestId: requestId(),
        revision: second.run.revision,
        values: { proofs: [proof] },
      }),
    ),
  );
  expect(
    (await get(staff.session, path + '/files/' + proof.fileId)).status,
  ).toBe(404);
});

test('nested and related-record attachments stay with the accounts whose step shows them', async ({
  app,
  testApp,
}) => {
  const db = connection(app);
  await db.builder.createCollection('customerFiles', (table) => {
    table.string('id').primary().notNull();
    for (const name of ['disk', 'key', 'filename', 'ext', 'mimeType'])
      table.string(name).notNull();
    table.bigInt('size').notNull();
    table.datetimeTz('createdAt').notNull();
    table.datetimeTz('updatedAt').notNull();
  });
  await db.builder.createCollection('fileCustomers', (table) => {
    table.string('id').primary().notNull();
    table.string('name').notNull();
    table.string('contractId');
    table
      .belongsTo('contract', 'customerFiles')
      .targetKey('id')
      .foreignKey('contractId')
      .constraints(false);
  });
  const { collections } = app.container.resolve(authorizationToken).database;
  collections.add({ name: 'customerFiles', title: 'Customer files' });
  collections.add({ name: 'fileCustomers', title: 'Customers' });
  const fileRows = (name: string) => ({
    name,
    type: 'hasMany',
    fields: [
      { name: 'note', type: 'string' },
      { name: 'files', type: 'hasMany', target: 'files' },
    ],
  });
  const {
    staff,
    lead,
    outsider: finance,
    auditor,
    stamp,
  } = await setUp(
    app,
    testApp,
    {
      'approval.json': { name: 'Purchase' },
      'model.json': {
        fields: [
          { name: 'reason', type: 'string' },
          fileRows('quotes'),
          {
            name: 'customer',
            type: 'belongsTo',
            target: 'fileCustomers',
            targetKey: 'id',
            snapshot: [
              { name: 'name', type: 'string' },
              { name: 'contract', type: 'belongsTo', target: 'files' },
            ],
          },
          fileRows('checks'),
        ],
      },
      // The lead sees neither applicant file, finance sees both, and the applicant never sees the lead's checks.
      'permissions.json': {
        fields: {
          reason: { start: 'req', lead: 'read', finance: 'read' },
          quotes: { start: 'edit', finance: 'read' },
          customer: { start: 'edit', finance: 'read' },
          checks: { lead: 'edit', finance: 'read' },
        },
      },
      'flow.json': {
        ...leaveFlow,
        nodes: [
          ...leaveFlow.nodes,
          {
            key: 'finance',
            type: 'approve',
            name: 'Finance',
            assignee: { type: 'role', params: { roles: ['outsiders'] } },
          },
        ],
      },
    },
    {
      staff: [
        {
          resource: { type: 'database.collection', id: 'fileCustomers' },
          actions: [
            {
              action: 'read',
              policy: {
                type: 'database',
                fields: ['id', 'name'],
                recordAccess: ['allRecords'],
                relations: { contract: { fields: '*' } },
              },
            },
          ],
        },
      ],
    },
  );
  const quote = await data(await upload(staff.session), 201);
  const stored = await db
    .repository<AttachmentRow>(COLLECTIONS.attachments)
    .findOne({ filter: { id: quote.fileId } });
  const now = new Date();
  await app.container
    .resolve(driveManagerToken)
    .use(stored!.disk)
    .put('contract.txt', 'signed contract');
  await db.repository('customerFiles').createOne({
    values: {
      id: 'contract',
      disk: stored!.disk,
      key: 'contract.txt',
      filename: 'contract.txt',
      ext: 'txt',
      mimeType: 'text/plain',
      size: 15,
      createdAt: now,
      updatedAt: now,
    },
  });
  await db.repository('fileCustomers').createOne({
    values: { id: 'acme', name: 'Acme', contractId: 'contract' },
  });
  const started = await data(
    await staff.session.fetch(
      '/approvalFlows/leave/documents',
      request({
        ...stamp,
        submit: true,
        requestId: requestId(),
        values: {
          reason: 'Order',
          quotes: [{ note: 'Quote', files: [quote] }],
          customer: 'acme',
        },
      }),
    ),
    201,
  );
  const contract = started.values.customer.contract;
  const path = '/approvalFlows/documents/' + started.id;
  const query = '?documentId=' + started.id;
  const download = (session: Session, file: { fileId: string }) =>
    get(session, path + '/files/' + file.fileId);
  for (const { session } of [staff, auditor]) {
    expect(await (await download(session, quote)).text()).toBe('quoted price');
    expect(await (await download(session, contract)).text()).toBe(
      'signed contract',
    );
  }

  const view = await data(await get(lead.session, path));
  const approve = (file: unknown) =>
    lead.session.fetch(
      '/approvalFlows/tasks/' + view.myTasks[0].id + '/approve',
      request({
        requestId: requestId(),
        revision: view.run.revision,
        values: { checks: [{ note: 'Checked', files: [file] }] },
      }),
    );
  for (const hidden of [quote, contract]) {
    expect((await download(lead.session, hidden)).status).toBe(404);
    const refused = await approve(hidden);
    expect(refused.status).toBe(400);
    expect(await refused.json()).toMatchObject({
      error: { reason: 'INVALID_ARGUMENT' },
    });
  }
  const check = await data(await upload(lead.session, query), 201);
  await data(await approve(check));

  for (const file of [quote, contract, check])
    expect((await download(finance.session, file)).status).toBe(200);
  expect((await upload(finance.session, query)).status).toBe(403);
  expect((await download(staff.session, check)).status).toBe(404);
  for (const hidden of [quote, contract])
    expect((await download(lead.session, hidden)).status).toBe(404);
});

test('ui.detail.attachments data.document.attachment data.document.draftClean: authorize uploads and downloads and preserve submitted history', async ({
  app,
  testApp,
}) => {
  const { admin, staff, lead, outsider, auditor, stamp } = await setUp(
    app,
    testApp,
    {
      'approval.json': { name: 'Leave' },
      'flow.json': {
        ...leaveFlow,
        nodes: [
          {
            key: 'copy',
            name: 'Copy',
            type: 'cc',
            to: [{ type: 'role', params: { roles: ['staff'] } }],
          },
          ...leaveFlow.nodes,
        ],
      },
      'permissions.json': {
        fields: {
          reason: { start: 'req', lead: 'read', copy: 'read' },
          decision: { lead: 'req' },
          attachment: { start: 'edit', lead: 'edit' },
        },
      },
    },
    {
      lead: [
        {
          resource: { type: 'approvalFlows', id: 'approvalFlows.documents' },
          actions: [{ action: 'view' }],
        },
      ],
    },
  );
  const { session: copy } = await person(admin, testApp, 'copytest', 'staff');
  expect((await upload(staff.session, '')).status).toBe(400);
  expect((await upload(outsider.session)).status).toBe(403);
  const attachment = await data(await upload(staff.session), 201);
  const create = (submit: boolean, attachment: unknown) =>
    staff.session.fetch(
      '/approvalFlows/leave/documents',
      request({
        values: { reason: 'Vacation', attachment },
        ...stamp,
        submit,
        requestId: requestId(),
      }),
    );
  const started = await data(
    await create(true, {
      ...attachment,
      filename: 'forged',
      contentUrl: '/unused',
    }),
    201,
  );
  expect(started.values.attachment).toEqual(attachment);
  const path = `/approvalFlows/documents/${started.id}`;
  const download = `${path}/files/${attachment.fileId}`;
  expect((await get(outsider.session, download)).status).toBe(403);
  expect((await testApp.request(download)).status).toBe(401);
  expect((await data(await get(copy, path))).values).not.toHaveProperty(
    'attachment',
  );
  expect((await get(copy, download)).status).toBe(404);
  const query = '?documentId=' + started.id;
  for (const session of [copy, staff.session, auditor.session])
    expect((await upload(session, query)).status).toBe(403);
  expect((await upload(lead.session, query)).status).toBe(201);
  const leadView = await data(await get(lead.session, path));
  // Model both API-key provider hooks without installing another plugin in every center test.
  app.container
    .resolve(authenticationToken)
    .addScopedCredentialCheck(async (_, req) =>
      ['none', 'view'].includes(req.headers.get('x-test-key') ?? ''),
    );
  app.container.resolve(authorizationToken).use(async (req, next) => {
    const key = req.http.req.header('x-test-key');
    if (key)
      req.keyScope = {
        keyId: key,
        permissions:
          key === 'full'
            ? null
            : key === 'view'
              ? [
                  {
                    resource: {
                      type: 'resource',
                      id: 'approvalFlows.documents',
                    },
                    actions: ['view'],
                  },
                ]
              : [],
        objects: () => 'all',
        allows: (resource, action) =>
          key === 'full' ||
          (key === 'view' &&
            resource.id === 'approvalFlows.documents' &&
            action === 'view'),
      };
    await next();
  });
  const keyed = (session: Session, key: string): Session => ({
    ...session,
    fetch: (url, init) => {
      const headers = new Headers(init?.headers);
      headers.set('x-test-key', key);
      return session.fetch(url, { ...init, headers });
    },
  });
  const approve = `/approvalFlows/tasks/${leadView.myTasks[0].id}/approve`;
  for (const key of ['none', 'view']) {
    const applicant = keyed(staff.session, key);
    const handler = keyed(lead.session, key);
    expect((await upload(applicant)).status).toBe(403);
    expect((await handler.fetch(approve, request({}))).status).toBe(403);
    for (const url of [
      '/approvalFlows/tasks',
      '/approvalFlows/people?q=staff',
      '/approvalFlows?startable=true',
      '/approvalFlows/documents?mine=true',
      '/approvalFlows/leave/startForm',
    ])
      expect((await get(handler, url)).status).toBe(403);
    for (const url of [
      path,
      path + '/events',
      download,
      '/approvalFlows/documents?refKey=test',
    ]) {
      // The applicant lacks the underlying view grant even when the key names it.
      expect((await get(applicant, url)).status).toBe(403);
      expect((await get(handler, url)).status).toBe(key === 'view' ? 200 : 403);
    }
  }
  expect(
    await data(await get(keyed(lead.session, 'view'), path)),
  ).toMatchObject({ myTasks: [], actions: { comment: false } });
  const full = keyed(staff.session, 'full');
  expect((await get(full, '/approvalFlows/leave/startForm')).status).toBe(200);
  expect(await (await get(full, download)).text()).toBe('quoted price');
  expect((await get(full, path)).status).toBe(200);
  await data(
    await lead.session.fetch(
      `/approvalFlows/tasks/${leadView.myTasks[0].id}/approve`,
      request({
        revision: leadView.run.revision,
        requestId: requestId(),
        values: { decision: 'ok', attachment: null },
      }),
    ),
  );
  const history = await data(await get(staff.session, `${path}/events`));
  expect(
    history.find((event: { action: string }) => event.action === 'approve').data
      .changes.attachment,
  ).toEqual({
    from: attachment,
    to: null,
  });
  expect(await (await get(staff.session, download)).text()).toBe(
    'quoted price',
  );
  expect((await create(false, attachment)).status).toBe(400);

  const blockedDelete = await admin.fetch(
    '/approvalFlows/leave',
    request(undefined, { method: 'DELETE' }),
  );
  expect(await blockedDelete.json()).toMatchObject({
    error: { reason: 'HAS_DOCUMENTS' },
  });
  const exclusive = await data(await upload(staff.session), 201);
  const draft = await data(await create(false, exclusive), 201);
  const draftPath = `/approvalFlows/documents/${draft.id}`;
  expect(
    (await get(staff.session, draftPath + '/files/' + attachment.fileId))
      .status,
  ).toBe(404);
  expect((await get(copy, download)).status).toBe(404);
  expect((await upload(lead.session, query)).status).toBe(403);
  for (const session of [lead.session, auditor.session]) {
    expect(await (await get(session, download)).text()).toBe('quoted price');
  }
  const rows = connection(app).repository<{
    id: string;
    disk: string;
    key: string;
  }>(COLLECTIONS.attachments);
  const file = await rows.findOne({ filter: { id: exclusive.fileId } });
  const disk = app.container.resolve(driveManagerToken).use(file!.disk);
  const expired = await data(
    await upload(staff.session, '?documentId=' + draft.id),
    201,
  );
  const recent = await data(await upload(staff.session), 201);
  const db = connection(app);
  const attachments = db.repository<AttachmentRow>(COLLECTIONS.attachments);
  const orphan = await attachments.findOne({ filter: { id: expired.fileId } });
  const now = new Date();
  for (const id of [expired.fileId, attachment.fileId, exclusive.fileId])
    await attachments.updateMany({
      filter: { id },
      values: { createdAt: new Date(now.getTime() - 25 * 3600000) },
    });
  const removed: string[] = [];
  const sweep = () =>
    cleanOrphanAttachments(
      db,
      async (row) => {
        removed.push(row.id);
        await disk.delete(row.key);
      },
      now,
    );
  await Promise.all([sweep(), sweep()]);
  expect(removed).toEqual([expired.fileId]);
  expect(await disk.exists(orphan!.key)).toBe(false);
  expect(await rows.exists({ filter: { id: expired.fileId } })).toBe(false);
  expect(await rows.exists({ filter: { id: recent.fileId } })).toBe(true);
  expect(await disk.exists(file!.key)).toBe(true);
  const pending = await attachments.findOne({ filter: { id: recent.fileId } });
  const pendingRow = () => ({
    ...pending!,
    id: randomUUID(),
    key: randomUUID(),
  });
  await attachments.createMany({
    values: [pendingRow(), ...Array.from({ length: 47 }, pendingRow)],
  });
  expect((await upload(staff.session)).status).toBe(201);
  const blocked = await upload(staff.session);
  expect(blocked.status).toBe(409);
  expect(await blocked.text()).toContain('ATTACHMENT_LIMIT');

  // An expired upload whose storage deletion fails is reported and kept for the next sweep, without taking a place.
  const stuck = await attachments.findOne({ filter: { id: recent.fileId } });
  await attachments.updateMany({
    filter: { id: recent.fileId },
    values: { createdAt: new Date(now.getTime() - 25 * 3600000) },
  });
  const failed: string[] = [];
  await expect(
    cleanOrphanAttachments(
      db,
      () => Promise.reject(new Error('Storage is offline.')),
      now,
      (row) => failed.push(row.id),
    ),
  ).rejects.toThrow('Could not remove expired approval attachments.');
  expect(failed).toEqual([recent.fileId]);
  expect(await rows.exists({ filter: { id: recent.fileId } })).toBe(true);
  expect(await disk.exists(stuck!.key)).toBe(true);
  expect((await upload(staff.session)).status).toBe(201);
  expect((await upload(staff.session)).status).toBe(409);
  removed.length = 0;
  await sweep();
  expect(removed).toEqual([recent.fileId]);
  expect(await rows.exists({ filter: { id: recent.fileId } })).toBe(false);
  expect(await disk.exists(stuck!.key)).toBe(false);

  // Another tab of the same person holding the upload lock gets an upload-specific answer.
  const manager = await app.container
    .resolve(concurrencyServiceToken)
    .getManager();
  vi.spyOn(manager, 'createSynchronous').mockResolvedValueOnce({
    tryRun: async () => ({ acquired: false }),
  } as never);
  const busy = await upload(staff.session);
  expect(busy.status).toBe(409);
  expect((await busy.json()).error).toMatchObject({ reason: 'UPLOAD_BUSY' });
  expect(
    (
      await staff.session.fetch(draftPath, {
        method: 'DELETE',
        headers: { Origin: 'http://localhost' },
      })
    ).ok,
  ).toBe(true);
  expect(await disk.exists(file!.key)).toBe(false);
  expect(await rows.exists({ filter: { id: exclusive.fileId } })).toBe(false);
  expect(await rows.exists({ filter: { id: attachment.fileId } })).toBe(true);
});

test('resolves changed relations with the acting person’s grants and keeps existing snapshots', async ({
  app,
  testApp,
}) => {
  const db = connection(app);
  const target = 'relationCustomers';
  const applicantName = 'Applicant customer';
  const caseFilterName =
    db.dialect === 'sqlite' ? applicantName.toUpperCase() : applicantName;
  if (db.dialect === 'sqlite') {
    const knex =
      await db.client<ReturnType<DatabaseDriverRuntimeContext['getClient']>>();
    await db.notifySchemaChange(() =>
      knex.schema.createTable('relation_customers', (table) => {
        table.string('id').primary().notNullable();
        table.string('code').unique();
        table.string('owner_id').notNullable();
        table.specificType('name', 'varchar(255) collate nocase').notNullable();
        table.boolean('active').notNullable();
        table.string('private_note');
      }),
    );
  } else {
    await db.builder.createCollection(target, (table) => {
      table.string('id').primary().notNull();
      table.string('code').unique();
      table.string('ownerId').notNull();
      table.string('name').notNull();
      table.boolean('active').notNull();
      table.string('privateNote');
    });
  }
  app.container
    .resolve(authorizationToken)
    .database.collections.add({ name: target, title: 'Customers' });
  const fields = ['id', 'code', 'name', 'active'];
  const read = (recordAccess: string[]) => [
    {
      resource: { type: 'database.collection', id: target },
      actions: [
        { action: 'read', policy: { type: 'database', fields, recordAccess } },
      ],
    },
  ];
  const reference = {
    type: 'belongsTo',
    target,
    targetKey: 'id',
    snapshot: [{ name: 'name', type: 'string', nullable: false }],
    filter: { $and: [{ active: { $eq: true } }] },
  };
  const permissions = { start: 'edit', resubmit: 'edit', lead: 'edit' };
  const { staff, lead, stamp, files } = await setUp(
    app,
    testApp,
    {
      'approval.json': { name: 'Purchase' },
      'model.json': {
        fields: [
          { name: 'reason', type: 'string' },
          { name: 'scopeActive', type: 'boolean' },
          { name: 'customer', ...reference },
          {
            name: 'customerChange',
            ...reference,
            fields: [
              {
                name: 'newName',
                type: 'string',
                from: 'name',
                nullable: false,
              },
            ],
          },
          {
            ...reference,
            name: 'paymentRecords',
            type: 'hasMany',
            fields: [
              {
                name: 'paymentAmount',
                type: 'decimal',
                interface: 'money',
                scale: 2,
                nullable: false,
              },
            ],
          },
          {
            ...reference,
            name: 'receivingRows',
            type: 'hasMany',
            filter: {
              $and: [
                { id: { $eq: '{{values.customer.id}}' } },
                {
                  $or: [
                    { name: { $eq: '{{values.customer.name}}' } },
                    {
                      $and: [
                        { code: { $eq: 'unknown' } },
                        { active: { $eq: true } },
                      ],
                    },
                  ],
                },
              ],
            },
            fields: [{ name: 'received', type: 'integer', nullable: false }],
          },
          {
            ...reference,
            name: 'customers',
            type: 'hasMany',
            target: `main.${target}`,
            targetKey: 'code',
            snapshot: [{ name: 'active', type: 'boolean' }],
          },
          {
            ...reference,
            name: 'archivedCustomer',
            filter: { $or: [{ active: { $eq: false } }] },
          },
          {
            ...reference,
            name: 'scopeCustomers',
            type: 'hasMany',
            filter: {
              $or: [
                { active: { $eq: true } },
                {
                  $and: [
                    { active: { $eq: '{{values.scopeActive}}' } },
                    { $or: [{ id: { $eq: 'inactive' } }] },
                  ],
                },
              ],
            },
          },
          {
            ...reference,
            name: 'caseCustomer',
            filter: {
              $and: [
                { active: { $eq: true } },
                {
                  $or: [
                    { name: { $eq: caseFilterName } },
                    { $and: [{ code: { $in: ['unknown'] } }] },
                  ],
                },
              ],
            },
          },
          {
            name: 'privateCustomer',
            ...reference,
            snapshot: [{ name: 'privateNote', type: 'string' }],
          },
          {
            name: 'buyer',
            type: 'belongsTo',
            target: 'users',
            defaultValue: '{{actor.id}}',
          },
          {
            name: 'items',
            type: 'hasMany',
            fields: [
              { name: 'price', type: 'decimal', nullable: false },
              { name: 'customer', ...reference },
              {
                name: 'scopedRecord',
                ...reference,
                filter: {
                  $and: [{ active: { $eq: '{{values.scopeActive}}' } }],
                },
              },
            ],
          },
        ],
      },
      'permissions.json': {
        fields: {
          reason: { start: 'req', resubmit: 'edit', lead: 'read' },
          scopeActive: permissions,
          customer: permissions,
          customerChange: permissions,
          paymentRecords: permissions,
          receivingRows: permissions,
          customers: permissions,
          archivedCustomer: permissions,
          caseCustomer: permissions,
          scopeCustomers: permissions,
          privateCustomer: permissions,
          buyer: permissions,
          items: permissions,
        },
      },
      'flow.json': {
        ...leaveFlow,
        nodes: [{ ...leaveFlow.nodes[0], actions: { return: ['applicant'] } }],
      },
    },
    { staff: read(['recordsIOwn']), lead: read(['recordsIOwn']) },
  );
  const repo = db.repository(target);
  for (const values of [
    {
      id: 'staff-customer',
      code: 'customer-code',
      ownerId: staff.id,
      name: applicantName,
      active: true,
    },
    {
      id: 'lead-customer',
      ownerId: lead.id,
      name: 'Approver customer',
      active: true,
    },
    {
      id: 'inactive',
      ownerId: staff.id,
      name: 'Inactive customer',
      active: false,
    },
  ])
    await repo.createOne({ values });

  for (const field of ['customer', 'caseCustomer']) {
    const optionsPath = `/approvalFlows/leave/relationOptions?field=${field}`;
    expect(await data(await get(staff.session, optionsPath))).toEqual([
      { id: 'staff-customer', name: applicantName },
    ]);
  }
  const create = (values: Record<string, unknown>, locale?: string) =>
    staff.session.fetch(
      '/approvalFlows/leave/documents',
      request(
        {
          ...stamp,
          values: { reason: 'Purchase', ...values },
          submit: true,
          requestId: requestId(),
        },
        { ...(locale ? { locale } : {}) },
      ),
    );
  for (const [field, id] of [
    ['customer', 'unreal'],
    ['customer', 'lead-customer'],
    ['customer', 'inactive'],
    ['caseCustomer', 'inactive'],
    ['privateCustomer', 'staff-customer'],
  ]) {
    const response = await create({ [field]: id });
    expect(response.status).toBe(400);
    expect(await response.text()).toContain(`values.${field}`);
  }
  const scopeOptions =
    '/approvalFlows/leave/relationOptions?field=scopeCustomers';
  for (const optionsPath of [scopeOptions, scopeOptions + '&all=true']) {
    expect(await data(await get(staff.session, optionsPath))).toEqual([
      { id: 'staff-customer', name: applicantName },
    ]);
    expect(
      await data(
        await get(
          staff.session,
          optionsPath +
            '&bindings=' +
            encodeURIComponent(JSON.stringify({ scopeActive: false })),
        ),
      ),
    ).toEqual([
      { id: 'inactive', name: 'Inactive customer' },
      { id: 'staff-customer', name: applicantName },
    ]);
  }
  for (const id of ['inactive', 'lead-customer']) {
    const denied = await create({ scopeCustomers: [id] });
    expect(denied.status).toBe(400);
    expect(await denied.text()).toContain('values.scopeCustomers.0');
  }
  expect(
    (await data(await create({ scopeCustomers: ['staff-customer'] }), 201))
      .values.scopeCustomers,
  ).toEqual([{ id: 'staff-customer', name: applicantName }]);
  expect(
    (
      await data(
        await create({ scopeActive: false, scopeCustomers: ['inactive'] }),
        201,
      )
    ).values.scopeCustomers,
  ).toEqual([{ id: 'inactive', name: 'Inactive customer' }]);

  const receivingOptions =
    '/approvalFlows/leave/relationOptions?field=receivingRows&all=true';
  expect(await data(await get(staff.session, receivingOptions))).toEqual([]);
  const bindings = encodeURIComponent(
    JSON.stringify({
      'customer.id': 'staff-customer',
      'customer.name': applicantName,
    }),
  );
  expect(
    await data(
      await get(staff.session, receivingOptions + '&bindings=' + bindings),
    ),
  ).toEqual([{ id: 'staff-customer', name: applicantName }]);
  for (const id of ['inactive', 'forged']) {
    const denied = await create({
      customer: 'staff-customer',
      receivingRows: [{ id, received: 2 }],
    });
    expect(denied.status).toBe(400);
    expect(await denied.text()).toContain('values.receivingRows.0');
  }
  const invalidEditable = await create({
    paymentRecords: [{ id: 'staff-customer', paymentAmount: 'invalid' }],
  });
  expect(invalidEditable.status).toBe(400);
  expect(await invalidEditable.text()).toContain(
    'values.paymentRecords.0.paymentAmount',
  );

  const wrongFilter = await create({
    customer: 'inactive',
    archivedCustomer: 'inactive',
  });
  expect(wrongFilter.status).toBe(400);
  const { error: filterError } = await wrongFilter.json();
  expect(
    filterError.fieldViolations.map(({ field }: { field: string }) => field),
  ).toEqual(['values.customer']);
  const unavailable = await create(
    { customer: 'lead-customer', archivedCustomer: 'unreal' },
    'zh-CN',
  );
  expect(unavailable.status).toBe(400);
  const { error: unavailableError } = await unavailable.json();
  // A record that cannot be read is a rule the reader is told about in their language.
  expect(unavailableError.fieldViolations).toEqual(
    ['values.customer', 'values.archivedCustomer'].map((field) => ({
      field,
      reason: 'UNAVAILABLE',
      description: '关联记录不存在或你无权查看。',
    })),
  );

  // A relation needing a column the applicant cannot read is explained in their language.
  const forbiddenColumn = await create(
    { customer: 'staff-customer', privateCustomer: 'staff-customer' },
    'zh-CN',
  );
  expect(forbiddenColumn.status).toBe(400);
  expect((await forbiddenColumn.json()).error.fieldViolations).toEqual([
    {
      field: 'values.privateCustomer',
      reason: 'COLUMNS_UNREADABLE',
      description: '你无权查看该字段所需的全部列。',
    },
  ]);

  type QueryListener = (query: { sql: string }) => void;
  const client = await db.client<{
    on(event: 'query', listener: QueryListener): void;
    removeListener(event: 'query', listener: QueryListener): void;
  }>();
  const physical = await db.collections.getPhysical(target);
  const statements: string[] = [];
  const listener: QueryListener = ({ sql }) => {
    if (/^\s*select\b/i.test(sql) && sql.includes(physical!.tableName))
      statements.push(sql);
  };
  client.on('query', listener);
  const started = await data(
    await create({
      customer: {
        id: 'staff-customer',
        name: 'Provided by client',
        privateNote: 'Forged',
      },
      customerChange: { id: 'staff-customer', name: 'Forged' },
      paymentRecords: [
        { id: 'staff-customer', paymentAmount: '12.34', name: 'Forged' },
      ],
      receivingRows: [{ id: 'staff-customer', received: 2 }],
      customers: [{ code: 'customer-code', active: false, name: 'Forged' }],
      archivedCustomer: 'inactive',
      caseCustomer: 'staff-customer',
      scopeActive: true,
      items: [
        {
          customer: 'staff-customer',
          scopedRecord: 'staff-customer',
          price: 4,
        },
      ],
    }).finally(() => client.removeListener('query', listener)),
    201,
  );
  expect(statements).toHaveLength(4);
  const snapshot = { id: 'staff-customer', name: applicantName };
  const codeSnapshot = { code: 'customer-code', active: true };
  expect(started.values).toMatchObject({
    buyer: { id: staff.id },
    customerChange: { ...snapshot, newName: applicantName },
    paymentRecords: [{ ...snapshot, paymentAmount: '12.34' }],
    receivingRows: [{ ...snapshot, received: 2 }],
    items: [{ customer: snapshot, scopedRecord: snapshot, price: '4' }],
  });
  expect(started.values.customer).toEqual(snapshot);
  expect(started.values.caseCustomer).toEqual(snapshot);
  expect(started.values.customers).toEqual([codeSnapshot]);
  expect(started.values.archivedCustomer).toEqual({
    id: 'inactive',
    name: 'Inactive customer',
  });
  const rowId = started.values.items[0].id;
  expect(rowId).toEqual(expect.any(String));
  await repo.updateMany({
    filter: { id: 'staff-customer' },
    values: { active: false, name: 'Changed name' },
  });

  const [firstTask] = await data(
    await get(lead.session, '/approvalFlows/tasks?box=pending'),
  );
  await data(
    await lead.session.fetch(
      `/approvalFlows/tasks/${firstTask.task.id}/return`,
      request({
        target: 'applicant',
        comment: 'Revise',
        revision: started.run.revision,
        requestId: requestId(),
      }),
    ),
  );
  const documentPath = `/approvalFlows/documents/${started.id}`;
  await repo.createOne({
    values: {
      id: 'other-staff-customer',
      ownerId: staff.id,
      name: 'Another customer',
      active: true,
    },
  });
  // The applicant can choose the new customer. The omitted receiving
  // rows still belong to the old scope and must block resubmission.
  const wrongResubmit = await staff.session.fetch(
    documentPath + '/resubmit',
    request({
      values: { customer: 'other-staff-customer' },
      requestId: requestId(),
    }),
  );
  expect(wrongResubmit.status).toBe(400);
  expect(await wrongResubmit.text()).toContain('values.receivingRows.0');

  statements.length = 0;
  client.on('query', listener);
  const resubmitted = await data(
    await staff.session
      .fetch(
        documentPath + '/resubmit',
        request({
          values: {
            reason: 'Revised',
            scopeActive: false,
            customer: { id: 'staff-customer', name: 'Forged again' },
          },
          requestId: requestId(),
        }),
      )
      .finally(() => client.removeListener('query', listener)),
  );
  expect(statements).toHaveLength(1);
  expect(resubmitted.values.customer).toEqual(snapshot);
  expect(resubmitted.values.receivingRows).toEqual([
    { ...snapshot, received: 2 },
  ]);
  // The record now matches the changed scope, but its saved name remains frozen.
  expect(resubmitted.values.items[0].scopedRecord).toEqual(snapshot);

  const [task] = await data(
    await get(lead.session, '/approvalFlows/tasks?box=pending'),
  );
  const approve = (values: Record<string, unknown>) =>
    lead.session.fetch(
      `/approvalFlows/tasks/${task.task.id}/approve`,
      request({
        values,
        revision: resubmitted.run.revision,
        requestId: requestId(),
      }),
    );
  const inaccessible = await approve({ customer: 'inactive' });
  expect(inaccessible.status).toBe(400);
  for (const rows of [
    {},
    { receivingRows: [{ id: 'staff-customer', received: 2 }] },
  ]) {
    const wrongApproval = await approve({ customer: 'lead-customer', ...rows });
    expect(wrongApproval.status).toBe(400);
    expect(await wrongApproval.text()).toContain('values.receivingRows.0');
  }

  await repo.updateMany({
    filter: { id: 'staff-customer' },
    values: { active: true },
  });
  // The old nested key matches the new scope in the database, but the
  // approver cannot read the applicant's record under their system policy.
  const scopeDenied = await approve({ scopeActive: true });
  expect(scopeDenied.status).toBe(400);
  expect(await scopeDenied.text()).toContain('values.items.0.scopedRecord');

  const approved = await data(
    await approve({
      customer: 'lead-customer',
      receivingRows: [{ id: 'lead-customer', received: 3 }],
      customerChange: { id: 'staff-customer', newName: 'Requested name' },
      paymentRecords: [{ id: 'staff-customer', paymentAmount: '19.50' }],
      items: [
        {
          id: rowId,
          price: 5,
        },
      ],
    }),
  );
  expect(approved.document.values).toMatchObject({
    customer: { id: 'lead-customer', name: 'Approver customer' },
    customerChange: { ...snapshot, newName: 'Requested name' },
    paymentRecords: [{ ...snapshot, paymentAmount: '19.50' }],
    customers: [codeSnapshot],
    receivingRows: [
      { id: 'lead-customer', name: 'Approver customer', received: 3 },
    ],
    items: [
      { id: rowId, customer: snapshot, scopedRecord: snapshot, price: '5' },
    ],
  });
  // An unlocked draft must not carry authorization across a changed relation contract.
  await repo.createOne({
    values: {
      id: 'draft-customer',
      ownerId: staff.id,
      name: 'Draft customer',
      active: true,
    },
  });
  const draft = await data(
    await staff.session.fetch(
      '/approvalFlows/leave/documents',
      request({
        ...stamp,
        values: { reason: 'Switch model', customer: 'draft-customer' },
        submit: false,
        requestId: requestId(),
      }),
    ),
    201,
  );
  const next = new Map(files);
  const model = JSON.parse(next.get('model.json')!) as {
    fields: {
      name: string;
      filter?: { $and: { active: { $eq: boolean } }[] };
    }[];
  };
  model.fields.find(({ name }) => name === 'customer')!.filter = {
    $and: [{ active: { $eq: false } }],
  };
  next.set('model.json', JSON.stringify(model));
  const imported = await app.container
    .resolve(approvalDefinitionsServiceToken)
    .importPackage({ key: 'leave', files: next }, { activate: true });
  expect(imported.activated).toBe(true);
  const { versionId, revision } = await data(
    await get(staff.session, '/approvalFlows/leave/startForm'),
  );
  expect(
    await data(
      await get(staff.session, `/approvalFlows/documents/${draft.id}`),
    ),
  ).toMatchObject({
    draftLoss: { fields: ['customer'], concealed: false },
    values: { customer: null },
  });
  const stale = await staff.session.fetch(
    `/approvalFlows/documents/${draft.id}/submit`,
    request({ versionId, revision, requestId: requestId() }),
  );
  expect(await data(stale)).toMatchObject({
    status: 'running',
    initialValues: { customer: null },
  });
});

test('the former import path returns a JSON error without a designer', async ({
  testApp,
}) => {
  const admin = await signIn(testApp, DEFAULT_ADMIN_CREDENTIALS);
  const response = await admin.fetch('/approvalFlows/options/fields');
  expect(response.status).toBe(404);
  expect(await response.json()).toMatchObject({
    error: { reason: 'APPROVAL_FLOW_NOT_FOUND' },
  });
});

test('an unrestricted administrator cannot read reserved relations from an existing version', async ({
  app,
  testApp,
}) => {
  const db = connection(app);
  await db.builder.createCollection('orderLinks', (table) => {
    table.string('id').primary().notNull();
    table.belongsTo('attachment', COLLECTIONS.attachments, {
      foreignKey: 'attachmentId',
      foreignKeyType: 'uuid',
      targetKey: 'id',
      constraints: false,
    });
  });
  const { admin, stamp, files } = await setUp(app, testApp, {
    'flow.json': { ...leaveFlow, start: { allUsers: true } },
  });
  // A missing record would also return UNAVAILABLE, even without the submission guard.
  const { fileId } = await data<{ fileId: string }>(await upload(admin), 201);
  const { record: leave } = await db.repository('leaveRequests').createOne({
    values: { reason: 'Trip' },
  });
  const orderId = 'order-1';
  await db.repository('orderLinks').createOne({
    values: { id: orderId, attachmentId: fileId },
  });
  const recordIds: Record<string, string> = {
    direct: fileId,
    qualified: fileId,
    reserved: String(leave.id),
    nested: orderId,
  };
  const extensions = app.container.resolve(approvalExtensionsToken);
  extensions.reservedHookCollections.add('leaveRequests');
  // Let unrestricted reads reach the approval guard without a catalog denial masking a regression.
  const catalog =
    app.container.resolve(authorizationToken).database.collections;
  for (const name of [COLLECTIONS.attachments, 'leaveRequests', 'orderLinks'])
    catalog.add({ name, title: name });
  const fields = [
    { name: 'direct', target: COLLECTIONS.attachments },
    { name: 'qualified', target: 'main.' + COLLECTIONS.attachments },
    { name: 'reserved', target: 'main.leaveRequests' },
    {
      name: 'nested',
      target: 'orderLinks',
      snapshot: [
        {
          name: 'attachment',
          type: 'belongsTo',
          snapshot: [{ name: 'filename', type: 'string' }],
        },
      ],
    },
  ].map((field) => ({ ...field, type: 'belongsTo', targetKey: 'id' }));
  files.set('approval.json', JSON.stringify({ name: 'Order' }));
  files.set('model.json', JSON.stringify({ fields }));
  files.set(
    'permissions.json',
    JSON.stringify({
      fields: Object.fromEntries(
        fields.map(({ name }) => [name, { start: 'edit' }]),
      ),
    }),
  );
  const problems = await checkApprovalPackageFully(
    { key: 'leave', files },
    { relationDatabase: db, extensions: extensions.checks() },
  );
  expect(
    problems
      .filter(({ code }) => code === 'MODEL_INVALID')
      .map(({ path }) => path),
  ).toEqual([
    '/fields/0/target',
    '/fields/1/target',
    '/fields/2/target',
    '/fields/3/snapshot/0/name',
  ]);
  // Simulate a version stored before these checks existed.
  await db.repository(COLLECTIONS.versions).updateMany({
    filter: { id: stamp.versionId },
    values: {
      files: JSON.stringify(Object.fromEntries(files)),
      hash: randomUUID(),
    },
  });
  for (const { name } of fields) {
    for (const response of [
      await get(admin, '/approvalFlows/leave/relationOptions?field=' + name),
      await admin.fetch(
        '/approvalFlows/leave/documents',
        request({
          ...stamp,
          values: { [name]: recordIds[name] },
          submit: true,
          requestId: requestId(),
        }),
      ),
    ]) {
      expect(response.status).toBe(400);
      expect(await response.json()).toMatchObject({
        error: {
          fieldViolations: [
            {
              field:
                'values.' + name + (name === 'nested' ? '.attachment' : ''),
              reason: 'UNAVAILABLE',
            },
          ],
        },
      });
    }
  }
});

test('rebuilds nested to-one snapshots before choosing a branch', async ({
  app,
  testApp,
}) => {
  const db = connection(app);
  await db.builder.createCollection('approvalSuppliers', (table) => {
    table.string('id').primary().notNull();
    table.string('category').notNull();
  });
  await db.builder.createCollection('approvalPurchaseOrders', (table) => {
    table.string('id').primary().notNull();
    table.belongsTo('supplier', 'approvalSuppliers', {
      foreignKey: 'supplierId',
      foreignKeyType: 'string',
      targetKey: 'id',
      constraints: false,
    });
  });
  await db
    .repository('approvalSuppliers')
    .createOne({ values: { id: 's', category: 'restricted' } });
  await db
    .repository('approvalPurchaseOrders')
    .createOne({ values: { id: 'o', supplierId: 's' } });
  for (const name of ['approvalSuppliers', 'approvalPurchaseOrders'])
    app.container
      .resolve(authorizationToken)
      .database.collections.add({ name, title: name });
  const { admin, stamp } = await setUp(app, testApp, {
    'approval.json': { name: 'Order' },
    'model.json': {
      fields: [
        {
          name: 'order',
          type: 'belongsTo',
          target: 'approvalPurchaseOrders',
          targetKey: 'id',
          snapshot: [
            {
              name: 'supplier',
              type: 'belongsTo',
              snapshot: [{ name: 'category', type: 'string' }],
            },
          ],
        },
      ],
    },
    'permissions.json': { fields: { order: { start: 'edit', lead: 'read' } } },
    'flow.json': {
      start: { allUsers: true },
      nodes: [
        {
          key: 'gate',
          type: 'branch',
          branches: [
            {
              key: 'restricted',
              when: 'values.order.supplier.category == "restricted"',
              nodes: leaveFlow.nodes,
            },
            { key: 'other', else: true, nodes: [] },
          ],
        },
      ],
    },
  });
  expect(
    await data(
      await get(admin, '/approvalFlows/leave/relationOptions?field=order'),
    ),
  ).toMatchObject([{ id: 'o', supplier: { category: 'restricted' } }]);
  const response = await admin.fetch(
    '/approvalFlows/leave/documents',
    request({
      ...stamp,
      values: { order: { id: 'o', supplier: { category: 'public' } } },
      submit: true,
      requestId: requestId(),
    }),
  );
  const created = await data(response, 201);
  expect(created.status).toBe('running');
});

test('the users service resolves both single and combined assignments on the transaction connection', async ({
  app,
  testApp,
}) => {
  const { staff, lead } = await setUp(app, testApp);
  const engine = app.container.resolve(approvalEngineToken);
  const model = await engine.startable('leave', staff.id);
  const node = model.places.get('lead')!.node;
  if (node.type !== 'approve') throw new Error('Expected approval');
  await connection(app).transaction(async (tx) => {
    await tx.repository('user').updateMany({
      filter: { id: lead.id },
      values: { disabledAt: new Date() },
    });
    expect(
      await engine.kernel.resolveAssignees(tx, model, node, {}, staff.id),
    ).toEqual([]);
    const combined = {
      ...node,
      assignee: [
        ...[node.assignee].flat(),
        { type: 'users', params: { userIds: [staff.id] } },
      ],
    };
    expect(
      await engine.kernel.resolveAssignees(tx, model, combined, {}, staff.id),
    ).toEqual([staff.id]);
  });
});

test('container visits own their work, task permissions, returns and cancellation', async ({
  app,
  testApp,
}) => {
  const runtime = app.container.resolve(approvalExtensionsToken);
  const left: unknown[] = [];
  let settled: NodeResult = { kind: 'reject' };
  const leave = vi.fn(async ({ container, nodeRun }, reason) => {
    left.push([
      reason,
      nodeRun.nodeKey,
      (await container!.children()).map((row: any) => [
        row.nodeKey,
        row.status,
      ]),
    ]);
  });
  runtime.nodeTypes.set('group', {
    type: 'group',
    schema: {
      type: 'object',
      properties: {
        branches: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              node: { $ref: '#/$defs/approve' },
              when: { type: 'string' },
            },
          },
        },
      },
    },
    outcomes: ['finished', 'rejected', 'skipped'],
    publishResults: true,
    resultFields: () => ({ size: 'number' }),
    async preview(_, { matchedKeys }) {
      const size = matchedKeys!.length;
      return {
        outcome: size ? 'finished' : 'skipped',
        values: { size },
        description: matchedKeys!.join(',') || 'none',
      };
    },
    compile: () => null,
    leave,
    async enter({ container }) {
      const keys = await container!.matched();
      await container!.enterChildren(keys, { keys: [...keys] });
      return (await container!.children()).some(
        (row) => row.status === 'active',
      )
        ? { kind: 'wait' }
        : {
            kind: 'complete',
            outcome: keys.length ? 'finished' : 'skipped',
            values: { size: keys.length },
          };
    },
    container: {
      returnable: (row) => row.outcome === 'finished',
      async onChildSettle({ container, nodeRun }, child) {
        expect(nodeRun.ext?.['keys']).toContain(child.nodeKey);
        if (child.outcome === 'rejected') return settled;
        const children = await container!.children();
        return children.some((row) => row.status === 'active')
          ? { kind: 'wait' }
          : {
              kind: 'complete',
              outcome: 'finished',
              values: { size: children.length },
            };
      },
    },
  });
  for (const target of ['document', 'task'] as const)
    registerApprovalAction(app, {
      key: 'group.' + target,
      nodes: ['approve'],
      label: { 'en-US': 'Review' },
      target,
      roles: ['assignee'],
      statuses: ['running'],
      bumpRevision: false,
      schema: z.object({}),
      execute: () => ({ data: {} }),
    });
  const work = (key: string) => ({
    ...leaveFlow.nodes[0],
    key,
    actions: {
      return: ['visited', 'applicant'],
      extensions: { 'group.task': true, 'group.document': true },
    },
  });
  const { staff, lead, stamp, admin } = await setUp(app, testApp, {
    'flow.json': {
      ...leaveFlow,
      nodes: [
        work('before'),
        {
          key: 'group',
          type: 'group',
          config: {
            branches: [
              { node: work('lead'), when: 'values.days > 0' },
              { node: work('other'), when: 'values.days > 1' },
            ],
          },
        },
        {
          key: 'choice',
          type: 'branch',
          branches: [
            {
              key: 'seen',
              when: '(steps.other.outcome == "approved" and steps.group.values.size == 2) or (steps.group.outcome == "skipped" and steps.group.values.size == 0)',
              nodes: [work('after')],
            },
            { key: 'fallback', else: true, nodes: [] },
          ],
        },
      ],
    },
    'permissions.json': {
      fields: {
        reason: {
          start: 'req',
          resubmit: 'edit',
          before: 'read',
          after: 'read',
          other: 'read',
          lead: 'read',
        },
        days: { start: 'edit', lead: 'edit', after: 'edit' },
        decision: { lead: 'edit' },
        secret: { other: 'edit' },
      },
    },
  });
  const start = async (days = 2) =>
    data(
      await staff.session.fetch(
        '/approvalFlows/leave/documents',
        request({
          ...stamp,
          submit: true,
          values: { reason: 'Trip', days },
          requestId: requestId(),
        }),
      ),
      201,
    );
  const path = (id: string) => '/approvalFlows/documents/' + id;
  const view = async (id: string, taskId?: string) =>
    data(
      await get(lead.session, path(id) + (taskId ? '?taskId=' + taskId : '')),
    );
  const act = (doc: any, index = 0, action = 'approve', extra = {}) =>
    lead.session.fetch(
      '/approvalFlows/tasks/' + doc.myTasks[index].id + '/' + action,
      request({
        revision: doc.run.revision,
        requestId: requestId(),
        comment: 'Review',
        ...extra,
      }),
    );
  const open = async (days?: number) => {
    const { id } = await start(days);
    await data(await act(await view(id)));
    return view(id);
  };
  const preview = await data(
    await staff.session.fetch(
      '/approvalFlows/leave/previewPath',
      request({ values: { days: 2 } }),
    ),
  );
  expect(preview.map((s: any) => [s.nodeKey, s.containerKey])).toEqual([
    ['before', undefined],
    ['group', undefined],
    ['lead', 'group'],
    ['other', 'group'],
    ['after', undefined],
  ]);
  for (const [values, matched, last, skipped] of [
    [{ days: 0 }, 'none', 'after', 2],
    [{ days: 1 }, 'lead', 'lead', 1],
    [{}, 'lead,other', 'after', undefined],
  ] as const) {
    const steps = await data(
      await staff.session.fetch(
        '/approvalFlows/leave/previewPath',
        request({ values }),
      ),
    );
    expect(steps[1].description).toBe(matched);
    expect(steps.at(-1).nodeKey).toBe(last);
    expect(steps[1].skippedChildren).toBe(skipped);
  }
  // A result that ends the round there stops the path at the container, which then counts as one step.
  const engine = app.container.resolve(approvalEngineToken);
  const cut = await engine.previewPath(
    await engine.startable('leave', staff.id),
    { days: 1 },
    staff.id,
    undefined,
    [],
    false,
    new Map([['group', { kind: 'reject' }]]),
  );
  expect(cut.map((s) => [s.nodeKey, s.skippedChildren])).toEqual([
    ['before', undefined],
    ['group', undefined],
  ]);
  const ahead = await view((await start()).id);
  expect(
    ahead.run.nodes.map((n: any) => [n.key, n.status, n.containerKey]),
  ).toEqual([
    ['before', 'active', undefined],
    ['group', 'todo', undefined],
    ['lead', 'todo', 'group'],
    ['other', 'todo', 'group'],
    ['after', 'todo', undefined],
  ]);
  const doc = await open();
  expect(doc.run.currentNodeKey).toBe('group');
  expect(doc.myTasks).toHaveLength(2);
  expect(doc.actions.extensions).toHaveLength(3);
  const waiting = (
    await data(await get(lead.session, '/approvalFlows/tasks?box=pending'))
  ).filter((item: any) => item.document.id === doc.id);
  expect(
    waiting.map((item: any) => [item.task.nodeKey, item.containerKey]).sort(),
  ).toEqual([
    ['lead', 'group'],
    ['other', 'group'],
  ]);
  expect((await view(doc.id, '99999999')).fields).toEqual(doc.fields);
  for (const task of doc.myTasks) {
    expect(task.returnTargets.map((t: any) => t.target)).toEqual([
      'applicant',
      'before',
    ]);
    const selected = await view(doc.id, task.id);
    expect(selected.fields.map((f: any) => f.name)).toContain(
      task.nodeKey === 'lead' ? 'decision' : 'secret',
    );
    expect(selected.fields.map((f: any) => f.name)).not.toContain(
      task.nodeKey === 'lead' ? 'secret' : 'decision',
    );
  }
  expect(doc.run.nodes.slice(2, 4)).toMatchObject([
    { containerId: doc.run.nodes[1].id },
    { containerId: doc.run.nodes[1].id },
  ]);
  const responses = await Promise.all([act(doc), act(doc, 1)]);
  expect(responses.filter((r) => r.ok)).toHaveLength(1);
  expect(await responses.find((r) => !r.ok)!.json()).toMatchObject({
    error: { reason: 'DOCUMENT_CHANGED' },
  });
  const pending = await view(doc.id);
  expect(pending.myTasks).toHaveLength(1);
  expect(pending.actions.extensions).toHaveLength(2);
  await data(await act(pending));
  const next = await view(doc.id);
  expect(next.myTasks[0].returnTargets.map((t: any) => t.target)).toEqual([
    'applicant',
    'group',
    'before',
  ]);
  await data(
    await act(next, 0, 'return', { target: 'group', values: { days: 1 } }),
  );
  const again = await view(doc.id);
  expect(again.myTasks.map((t: any) => t.nodeKey)).toEqual(['lead']);
  await data(await act(again));
  const approved = await view(doc.id);
  expect(approved.status).toBe('approved');
  expect(approved.run.nodes.filter((n: any) => n.ended)).toEqual([]);
  // What follows an open container comes from the steps it entered, not from the values as they are now.
  const changed = await open();
  await data(
    await act(
      changed,
      changed.myTasks.findIndex((t: any) => t.nodeKey === 'lead'),
      'approve',
      { values: { days: 1 } },
    ),
  );
  expect(
    (await view(changed.id)).run.nodes.map((n: any) => [n.key, n.status]),
  ).toEqual([
    ['before', 'done'],
    ['group', 'active'],
    ['lead', 'done'],
    ['other', 'active'],
    ['after', 'todo'],
  ]);
  const skipped = await open(0);
  expect(skipped.run.nodes.map((n: any) => [n.key, n.status, n.ended])).toEqual(
    [
      ['before', 'done', undefined],
      ['group', 'done', 'skipped'],
      ['choice', 'done', undefined],
      ['after', 'active', undefined],
    ],
  );
  const prior = await open();
  await data(await act(prior, 0, 'return', { target: 'before' }));
  expect((await view(prior.id)).run.currentNodeKey).toBe('before');
  const back = await open();
  await data(await act(back, 1, 'return', { target: 'applicant' }));
  expect((await view(back.id)).status).toBe('returned');
  const rejected = await open();
  await data(await act(rejected, 0, 'reject'));
  const ended = await view(rejected.id);
  expect(ended.status).toBe('rejected');
  expect(ended.run.nodes.map((n: any) => [n.key, n.ended])).toEqual([
    ['before', undefined],
    ['group', 'rejected'],
    ['lead', undefined],
    ['other', undefined],
  ]);
  settled = { kind: 'return' };
  const sentBack = await open();
  await data(await act(sentBack, 0, 'reject'));
  const revising = await view(sentBack.id);
  expect(revising.status).toBe('returned');
  expect(revising.run.nodes[1]).toMatchObject({
    status: 'done',
    ended: 'returned',
  });
  settled = { kind: 'complete', outcome: 'rejected' };
  const goesOn = await open();
  await data(await act(goesOn, 0, 'reject'));
  const passed = await view(goesOn.id);
  expect(passed.status).toBe('approved');
  expect(passed.run.nodes[1]).toMatchObject({
    status: 'done',
    ended: 'rejected',
  });
  const stopped = await open();
  await data(
    await admin.fetch(
      path(stopped.id) + '/terminate',
      request({ requestId: requestId(), reason: 'Stop' }),
    ),
  );
  expect(
    (await view(stopped.id)).run.nodes.slice(1).map((n: any) => n.status),
  ).toEqual(['stopped', 'stopped', 'stopped']);
  // Returned to an earlier step, returned to the applicant, terminated: each finds its child steps closed.
  const closed = [
    'cancelled',
    'group',
    [
      ['lead', 'cancelled'],
      ['other', 'cancelled'],
    ],
  ];
  expect(left.filter(([reason]: any) => reason === 'cancelled')).toEqual([
    closed,
    closed,
    closed,
  ]);
});
