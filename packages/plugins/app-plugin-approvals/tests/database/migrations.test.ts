import { fileURLToPath } from 'node:url';

import {
  createMigrator,
  validateMigrations,
  type MigrationContext,
} from '@nocobase/db';
import {
  createTestDatabase,
  describeMigration,
} from '@nocobase/app-testing/server';
import { describe, expect, it, vi } from 'vitest';

import split from '../../database/migrations/202612290001_approval_flow_permissions.js';
import pageAccess from '../../database/migrations/202612230001_approval_settings_page_access.js';
import { COLLECTIONS } from '../../shared/names.js';

const migrationsDirectory = fileURLToPath(
  new URL('../../database/migrations', import.meta.url),
);

if (process.env.NOCOBASE_TEST_DB_DIALECT === 'oracle') {
  vi.setConfig({ testTimeout: 180_000 });
}

const migrations = [
  {
    packageName: '@nocobase/app-plugin-approvals',
    directory: migrationsDirectory,
  },
];

describe('@nocobase/app-plugin-approvals migrations', () => {
  it('loads its consolidated community migration', async () => {
    const loaded = await validateMigrations(migrationsDirectory);
    expect(loaded.map((migration) => migration.name)).toEqual([
      '202612170001_approvals_create_collections',
      '202612200001_approval_version_hooks',
      '202612230001_approval_settings_page_access',
      '202612230002_approval_run_revision_cause',
      '202612240001_approval_document_plugin_source',
      '202612290001_approval_flow_permissions',
      '202612300001_approval_document_numbering',
      '202702020001_approvals_migrate_notice_templates',
    ]);
  });

  it('moves former approval grants to the current type, opens the page to the roles that could view it, never to keys or agents, and rolls back', async () => {
    const fixture = await createTestDatabase();
    try {
      await createMigrator({
        database: fixture.database,
        sources: [
          'app-plugin-authentication',
          'app-plugin-authorization',
          'app-plugin-api-keys',
        ].map((plugin) => ({
          packageName: `@nocobase/${plugin}`,
          directory: fileURLToPath(
            new URL(`../../../${plugin}/database/migrations`, import.meta.url),
          ),
        })),
      }).latest();
      const connection = fixture.database.connection();
      const { builder, query } = connection;
      await builder.createCollection('agAgents', (table) => {
        table.string('id').primary().notNull();
        table.json('actions').notNull();
        table.integer('revision').notNull();
        table.datetime('updatedAt');
      });
      const context = {
        builder,
        query,
        connection,
      } as unknown as MigrationContext;
      const dates = { createdAt: new Date(), updatedAt: new Date() };
      const grant = (type: string, id: string, ...actions: string[]) => ({
        resource: { type, id },
        actions: actions.map((action) => ({ action })),
      });
      const page = grant('page', 'settings.approvals', 'access');
      const flows = grant('resource', 'approvalFlows.flows', 'view', 'manage');
      const formerGrants = [
        grant('approvalFlows', 'approvalFlows.flows', 'view', 'manage'),
        grant(
          'approvalFlows',
          'approvalFlows.documents',
          'view',
          'manage',
          'handover',
        ),
      ];
      const currentGrants = formerGrants.map(({ resource, actions }) => ({
        resource: { ...resource, type: 'resource' },
        actions,
      }));
      const roles: Record<string, ReturnType<typeof grant>[]> = {
        flows: [flows],
        documents: [grant('resource', 'approvalFlows.documents', 'view')],
        handover: [grant('resource', 'approvalFlows.documents', 'handover')],
        former: formerGrants,
        // Both types at once: the current grant already holds one of the former actions.
        mixed: [
          grant('resource', 'approvalFlows.flows', 'view', 'configure'),
          grant('approvalFlows', 'approvalFlows.flows', 'view', 'manage'),
        ],
        // Without a view it never opened the page, but its actions still move.
        'former-manage': [
          grant('approvalFlows', 'approvalFlows.documents', 'manage'),
        ],
        // Only named like a system key: no such key exists.
        'system-key-lookalike': [flows],
        'system-key-robot': [flows],
        'system-key-former': formerGrants,
        unrelated: [grant('page', 'settings.users', 'access')],
        opened: [flows, page],
      };
      const table = 'authorizationPermissionSets';
      for (const [key, grants] of Object.entries(roles))
        await query
          .insertInto(table)
          .values({ ...dates, id: key, key, grants: JSON.stringify(grants) })
          .execute();
      for (const [id, grants] of [
        ['former', formerGrants],
        ['personal', [flows]],
      ] as const)
        await query
          .insertInto('apikey')
          .values({
            ...dates,
            id,
            key: `unused-hash-${id}`,
            referenceId: 'owner',
            permissions: JSON.stringify({ $v: '2', grants }),
          })
          .execute();
      for (const id of ['robot', 'former'])
        await query
          .insertInto('apiKeySystemKeys')
          .values({ ...dates, identityId: id, keyId: id })
          .execute();
      const actions = [
        'approvalFlows.flows/view',
        'approvalFlows.flows/manage',
      ];
      await query
        .insertInto('agAgents')
        .values({ id: 'agent', actions: JSON.stringify(actions), revision: 1 })
        .execute();
      const parse = (value: unknown): unknown =>
        typeof value === 'string' ? JSON.parse(value) : value;
      const stored = async () =>
        Object.fromEntries(
          (
            await query.selectFrom(table).select(['key', 'grants']).execute()
          ).map((row) => [String(row.key), parse(row.grants)]),
        );
      const credentials = async () => ({
        keys: Object.fromEntries(
          (
            await query
              .selectFrom('apikey')
              .select(['id', 'permissions'])
              .execute()
          ).map((row) => [String(row.id), parse(row.permissions)]),
        ),
        agent: parse(
          (
            await query
              .selectFrom('agAgents')
              .select(['actions'])
              .executeTakeFirstOrThrow()
          ).actions,
        ),
      });
      const before = await stored();
      const beforeCredentials = await credentials();

      await pageAccess.up(context);
      const after = await stored();
      const expected: Record<string, ReturnType<typeof grant>[]> = {
        flows: [flows, page],
        documents: [...roles.documents!, page],
        handover: [...roles.handover!, page],
        former: [...currentGrants, page],
        mixed: [
          grant(
            'resource',
            'approvalFlows.flows',
            'view',
            'configure',
            'manage',
          ),
          page,
        ],
        'former-manage': [
          grant('resource', 'approvalFlows.documents', 'manage'),
        ],
        'system-key-lookalike': [flows, page],
        // A system key keeps its actions and never receives the page.
        'system-key-robot': [flows],
        'system-key-former': currentGrants,
        unrelated: roles.unrelated!,
        opened: roles.opened!,
      };
      expect(Object.keys(expected).sort()).toEqual(Object.keys(roles).sort());
      for (const [key, grants] of Object.entries(expected)) {
        expect(after[key]).toHaveLength(grants.length);
        expect(after[key]).toEqual(expect.arrayContaining(grants));
      }
      expect(await credentials()).toEqual({
        keys: {
          personal: { $v: '2', grants: [flows] },
          former: { $v: '2', grants: currentGrants },
        },
        agent: actions,
      });

      // A seed can still write the former type after the page migration.
      const legacy = [formerGrants[0]!];
      await query
        .insertInto(table)
        .values({
          ...dates,
          id: 'legacy',
          key: 'legacy',
          grants: JSON.stringify(legacy),
        })
        .execute();
      const credentialsBeforeSplit = await credentials();
      await split.up(context);
      const upgraded = await stored();
      expect(upgraded.flows).toEqual([
        grant(
          'resource',
          'approvalFlows.flows',
          'view',
          'manage',
          'code',
          'publish',
        ),
        page,
      ]);
      expect(upgraded.legacy).toEqual([
        grant(
          'approvalFlows',
          'approvalFlows.flows',
          'view',
          'manage',
          'code',
          'publish',
        ),
      ]);
      expect(upgraded['system-key-robot']).toEqual([flows]);
      expect(upgraded.documents).toEqual(after.documents);
      expect(await credentials()).toEqual(credentialsBeforeSplit);
      await split.down!(context);
      expect(await stored()).toEqual({ ...after, legacy });
      await pageAccess.down!(context);
      expect(await stored()).toEqual({ ...before, legacy });
      expect(await credentials()).toEqual(beforeCredentials);
      expect(
        await builder.hasCollection('approvalFlowAuthorizationJournal'),
      ).toBe(false);
    } finally {
      await fixture.destroy();
    }
  });
});
describeMigration('202612170001_approvals_create_collections', {
  sources: migrations,
  up: async ({ connection, expectCollection }) => {
    // data.coexist: legacy approval and task-center collections live outside this namespace.
    for (const { name } of (await connection.collections.list()).items) {
      if (!name.startsWith('_')) expect(name).toMatch(/^approvalFlow/);
    }
    const { numberCounters: _later, ...created } = COLLECTIONS;
    for (const table of Object.values(created)) {
      await expectCollection(table).toExist();
    }
    const versions = expectCollection(COLLECTIONS.versions);
    await versions.toHaveField('needsPeople');
    await versions.toHaveField('ext');
    await versions.not.toHaveField('uiBundle');
    await versions.not.toHaveField('uiBuildError');
    const tasks = expectCollection(COLLECTIONS.tasks);
    await tasks.toHaveField('ext');
    await tasks.toHaveField('workStartedAt');
    await tasks.toHaveField('completionMode');
    await expectCollection(COLLECTIONS.events).toHaveField('automated');
    await tasks.not.toHaveField('delegationId');
    await tasks.not.toHaveField('delegatorId');
    const effects = expectCollection(COLLECTIONS.effectRuns);
    await effects.toHaveField('payload');
    await effects.not.toHaveField('receiptCleanedAt');
  },
});

describeMigration('202612200001_approval_version_hooks', {
  sources: migrations,
  up: async ({ expectCollection }) => {
    await expectCollection(COLLECTIONS.versions).toHaveField('compiledHooks');
  },
  down: async ({ expectCollection }) => {
    await expectCollection(COLLECTIONS.versions).not.toHaveField(
      'compiledHooks',
    );
    await expectCollection(COLLECTIONS.versions).toHaveField('files');
  },
});

describeMigration('202612230001_approval_settings_page_access', {
  sources: migrations,
  up: async ({ expectCollection }) => {
    await expectCollection('approvalFlowAuthorizationJournal').toHaveField(
      'value',
    );
  },
  down: async ({ expectCollection }) => {
    await expectCollection('approvalFlowAuthorizationJournal').not.toExist();
    await expectCollection(COLLECTIONS.versions).toHaveField('compiledHooks');
  },
});

describeMigration('202612230002_approval_run_revision_cause', {
  sources: migrations,
  up: async ({ expectCollection }) => {
    await expectCollection(COLLECTIONS.runs).toHaveField('revisionCause');
  },
  down: async ({ expectCollection }) => {
    await expectCollection(COLLECTIONS.runs).not.toHaveField('revisionCause');
  },
});

describeMigration('202612240001_approval_document_plugin_source', {
  sources: migrations,
  before: async ({ connection }) => {
    for (const [title, ext] of [
      ['plugin', { pluginStart: { source: 'example' } }],
      ['people', { trustedPeople: ['owner'] }],
      ['plain', null],
    ] as const)
      await connection.query
        .insertInto(COLLECTIONS.documents)
        .values({
          approvalKey: 'purchase',
          applicantId: 'lin',
          status: 'draft',
          lifecycle: 'approval',
          title,
          data: '{}',
          ext: ext && JSON.stringify(ext),
          createdAt: new Date(),
          updatedAt: new Date(),
        })
        .execute();
  },
  up: async ({ connection }) => {
    const rows = await connection.query
      .selectFrom(COLLECTIONS.documents)
      .select(['title', 'pluginSource'])
      .execute();
    expect(
      Object.fromEntries(rows.map((row) => [row.title, row.pluginSource])),
    ).toEqual({ plugin: 'example', people: null, plain: null });
  },
  down: async ({ connection, expectCollection }) => {
    const documents = expectCollection(COLLECTIONS.documents);
    await documents.not.toHaveField('pluginSource');
    await documents.toHaveField('ext');
    expect(await connection.repository(COLLECTIONS.documents).count({})).toBe(
      3,
    );
  },
});

const documentRow = (title: string) => ({
  approvalKey: 'purchase',
  applicantId: 'lin',
  status: 'draft',
  lifecycle: 'approval',
  title,
  data: '{}',
  createdAt: new Date(),
  updatedAt: new Date(),
});

describeMigration('202612300001_approval_document_numbering', {
  sources: migrations,
  before: async ({ connection }) => {
    // Rows of one approval without a number, which the unique index has to accept on every dialect.
    for (const title of ['first', 'second'])
      await connection.query
        .insertInto(COLLECTIONS.documents)
        .values(documentRow(title))
        .execute();
  },
  up: async ({ connection, expectCollection }) => {
    await expectCollection(COLLECTIONS.runs).toHaveField('documentNo');
    const insert = (title: string, documentNoKey: string | null) =>
      connection.query
        .insertInto(COLLECTIONS.documents)
        .values({ ...documentRow(title), documentNoKey })
        .execute();
    await insert('third', null);
    await insert('numbered', 'purchase:CG-0001');
    await insert('other approval', 'leave:CG-0001');
    await expect(insert('duplicate', 'purchase:CG-0001')).rejects.toThrow();
    const count = (values: object) =>
      connection.query
        .insertInto(COLLECTIONS.numberCounters)
        .values({ approvalKey: 'purchase', period: 'all', value: 1, ...values })
        .execute();
    await count({});
    await count({ period: '202612' });
    await expect(count({})).rejects.toThrow();
  },
  down: async ({ connection, expectCollection }) => {
    await expectCollection(COLLECTIONS.numberCounters).not.toExist();
    await expectCollection(COLLECTIONS.runs).not.toHaveField('documentNo');
    const documents = expectCollection(COLLECTIONS.documents);
    await documents.not.toHaveField('documentNo');
    await documents.not.toHaveField('documentNoKey');
    expect(await connection.repository(COLLECTIONS.documents).count({})).toBe(
      5,
    );
  },
});

describeMigration('202702020001_approvals_migrate_notice_templates', {
  sources: migrations,
  up: async ({ expectCollection }) => {
    await expectCollection('approvalFlowNoticeTemplates').not.toExist();
  },
  down: async ({ expectCollection }) => {
    await expectCollection('approvalFlowNoticeTemplates').toExist();
  },
});
describeMigration('202702020001_approvals_migrate_notice_templates', {
  sources: [
    ...migrations,
    {
      packageName: '@nocobase/app-plugin-notification',
      directory: fileURLToPath(
        new URL(
          '../../../app-plugin-notification/database/migrations',
          import.meta.url,
        ),
      ),
    },
  ],
  before: async ({ connection: { query } }) => {
    for (const channelType of ['default', 'email', 'in-app'])
      await query
        .insertInto('approvalFlowNoticeTemplates')
        .values({
          event: 'todo',
          channelType,
          locale: 'en-US',
          revision: 4,
          title: 'Old',
          body: 'Body',
        })
        .execute();
    await query
      .insertInto('notificationTemplates')
      .values({
        id: 'existing',
        templateId: 'approvalFlows.todo',
        locale: 'en-US',
        channelType: 'in-app',
        revision: 7,
        title: 'New',
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      .execute();
  },
  up: async ({ connection: { query }, expectCollection }) => {
    await expectCollection('approvalFlowNoticeTemplates').not.toExist();
    const rows = await query
      .selectFrom('notificationTemplates')
      .select([
        'templateId',
        'channelType',
        'locale',
        'revision',
        'title',
        'body',
        'updatedBy',
        'createdAt',
        'updatedAt',
      ])
      .execute();
    expect(rows).toHaveLength(3);
    for (const channelType of ['*', 'email'])
      expect(rows.find((row) => row.channelType === channelType)).toMatchObject(
        {
          templateId: 'approvalFlows.todo',
          locale: 'en-US',
          revision: 4,
          title: 'Old',
          body: 'Body',
          updatedBy: null,
          createdAt: expect.anything(),
          updatedAt: expect.anything(),
        },
      );
    expect(rows.find((row) => row.channelType === 'in-app')).toMatchObject({
      revision: 7,
      title: 'New',
    });
  },
  down: async ({ connection: { query } }) => {
    expect(
      await query
        .selectFrom('approvalFlowNoticeTemplates')
        .select(['channelType', 'event'])
        .execute(),
    ).toContainEqual({ channelType: 'default', event: 'todo' });
  },
});
