import { defineMigration, type MigrationDefinition } from '@nocobase/db';

/**
 * Core tables of the community approval plugin (`@nocobase/app-plugin-approvals`).
 * Commercial extensions store their own data in dedicated tables or in the reserved `ext` JSON columns
 * without altering any community table schema.
 */
const migration: MigrationDefinition = defineMigration({
  name: '202612170001_approvals_create_collections',

  async up({ builder }) {
    // Definitions.
    await builder.createCollection('approvalFlows', (table) => {
      table.bigInt('id').primary().autoIncrement().notNull();
      table.string('key', { length: 64 }).notNull().unique();
      table.bigInt('currentVersionId');
      table.integer('lastVersionNo').notNull().defaultTo(0);
      table.string('importHash', { length: 64 });
      table.integer('revision').notNull().defaultTo(0);
      table.json('ext');
      table.datetimeTz('createdAt').notNull();
      table.datetimeTz('updatedAt').notNull();
    });

    await builder.createCollection('approvalFlowVersions', (table) => {
      table.bigInt('id').primary().autoIncrement().notNull();
      table.string('key', { length: 64 }).notNull();
      table.integer('no').notNull();
      table.string('hash', { length: 64 }).notNull();
      // Path -> content as a JSON string: a package's files outgrow the 4000 bytes a json column holds on Oracle.
      table.text('files').notNull();
      table.bigInt('parentId');
      // publish / import / rollback / package / env
      table.string('source').notNull();
      table.json('env').notNull().defaultTo({});
      table.string('envHash', { length: 64 }).notNull();
      // ready / pendingActivation / pendingMerge
      table.string('state').notNull();
      table.json('origin');
      table.boolean('needsPeople').notNull().defaultTo(false);
      table.integer('revision').notNull().defaultTo(0);
      table.datetimeTz('firstUsedAt');
      table.string('authorId');
      table.string('updatedById');
      table.text('message');
      table.json('ext');
      table.datetimeTz('createdAt').notNull();
      table.datetimeTz('updatedAt');
      table.unique(['key', 'no']);
      table.index(['key', 'hash']);
    });

    await builder.createCollection('approvalFlowDeliveries', (table) => {
      table.bigInt('id').primary().autoIncrement().notNull();
      table.string('key', { length: 64 }).notNull();
      table.string('channel', { length: 16 }).notNull();
      table.string('reference');
      table.string('outcome', { length: 32 }).notNull();
      table.integer('versionNo');
      table.datetimeTz('createdAt').notNull();
      table.boolean('applied').notNull().defaultTo(false);
      table.string('hash', { length: 64 });
      table.string('envHash', { length: 64 });
      table.text('sections');
      table.index(['key', 'id']);
      table.index(['key', 'applied', 'versionNo']);
    });

    await builder.createCollection('approvalFlowSettings', (table) => {
      table.bigInt('id').primary().autoIncrement().notNull();
      table.string('key', { length: 64 }).notNull().unique();
      table.boolean('enabled').notNull().defaultTo(false);
      table.integer('revision').notNull().defaultTo(0);
      table.string('updatedById');
      table.datetimeTz('updatedAt').notNull();
    });

    await builder.createCollection('approvalFlowNoticeTemplates', (table) => {
      table.bigInt('id').primary().autoIncrement().notNull();
      table.string('event', { length: 200 }).notNull();
      table.string('channelType', { length: 100 }).notNull();
      table.string('locale', { length: 50 }).notNull();
      table.text('title');
      table.text('body');
      table.integer('revision').notNull();
      table.unique(['event', 'channelType', 'locale']);
    });

    // Documents.
    await builder.createCollection('approvalFlowDocuments', (table) => {
      table.bigInt('id').primary().autoIncrement().notNull();
      table.string('approvalKey', { length: 64 }).notNull();
      table.string('refKey', { length: 255 });
      table.string('applicantId', { length: 64 }).notNull();
      table.bigInt('versionId');
      table.bigInt('runId');
      table.string('status').notNull();
      table.datetimeTz('statusChangedAt');
      table.integer('lifecycleVersion').notNull().defaultTo(0);
      table.string('lifecycle').notNull();
      table.string('title').notNull();
      table.json('localizedTitles');
      table.text('data').notNull();
      table.json('writeBackResults');
      table.json('ext');
      table.datetimeTz('createdAt').notNull();
      table.datetimeTz('updatedAt').notNull();
      table.index(['refKey', 'approvalKey', 'createdAt']);
      table.index(['applicantId', 'status']);
      table.index(['approvalKey', 'status']);
      table.index(['status', 'statusChangedAt']);
    });

    await builder.createCollection('approvalFlowAttachments', (table) => {
      table.uuid('id').primary().notNull();
      table.bigInt('documentId');
      table.string('uploadedById', { length: 64 }).notNull();
      table.string('disk', { length: 255 }).notNull();
      table.text('key').notNull();
      table.text('filename').notNull();
      table.string('ext', { length: 32 }).notNull();
      table.string('mimeType', { length: 255 }).notNull();
      table.bigInt('size').notNull();
      table.string('sourceCollection', { length: 255 });
      table.string('sourceId', { length: 255 });
      table.datetimeTz('createdAt').notNull();
      table.datetimeTz('updatedAt').notNull();
      table.index(['documentId']);
      table.index(['uploadedById', 'createdAt']);
      table.index(['documentId', 'sourceCollection', 'sourceId'], {
        name: 'approval_attachment_source',
      });
    });

    // Runs.
    await builder.createCollection('approvalFlowRuns', (table) => {
      table.bigInt('id').primary().autoIncrement().notNull();
      table.string('approvalKey', { length: 64 }).notNull();
      table.bigInt('versionId').notNull();
      table.bigInt('documentId').notNull();
      table.integer('recordVersion').notNull();
      table.integer('seq').notNull();
      table.boolean('latest').notNull();
      table.string('initiatorId').notNull();
      table.string('status').notNull();
      table.json('cursor').notNull();
      table.string('currentNodeKey', { length: 64 });
      table.string('title').notNull();
      table.json('localizedTitles');
      table.text('initialData').notNull();
      table.json('params').notNull().defaultTo({});
      table.integer('revision').notNull().defaultTo(0);
      table.datetimeTz('startedAt').notNull();
      table.datetimeTz('endedAt');
      table.unique(['documentId', 'recordVersion']);
      table.unique(['documentId', 'seq']);
      table.index(['initiatorId', 'latest', 'startedAt']);
      table.index(['approvalKey', 'status', 'startedAt']);
    });

    await builder.createCollection('approvalFlowNodeRuns', (table) => {
      table.bigInt('id').primary().autoIncrement().notNull();
      table.bigInt('runId').notNull();
      table.string('nodeKey', { length: 64 }).notNull();
      table.string('nodeType').notNull();
      table.integer('attempt').notNull();
      table.string('status').notNull();
      table.string('outcome');
      table.string('auto');
      table.json('ext');
      table.datetimeTz('startedAt').notNull();
      table.datetimeTz('endedAt');
      table.unique(['runId', 'nodeKey', 'attempt']);
      table.index(['runId', 'id']);
    });

    await builder.createCollection('approvalFlowTasks', (table) => {
      table.bigInt('id').primary().autoIncrement().notNull();
      table.bigInt('runId').notNull();
      table.bigInt('nodeRunId').notNull();
      table.string('approvalKey', { length: 64 }).notNull();
      table.string('nodeKey', { length: 64 }).notNull();
      table.string('kind').notNull();
      table.string('assigneeId');
      table.string('status').notNull();
      table.string('auto');
      table.integer('seq');
      table.bigInt('parentTaskId');
      table.string('completionMode');
      table.bigInt('fromTaskId');
      table.text('comment');
      table.json('ext');
      table.datetimeTz('workStartedAt');
      table.datetimeTz('actedAt');
      table.datetimeTz('createdAt').notNull();
      table.datetimeTz('updatedAt').notNull();
      table.index(['assigneeId', 'status', 'createdAt']);
      table.index(['assigneeId', 'actedAt']);
      table.index(['status', 'createdAt']);
      table.index(['runId', 'nodeRunId']);
    });

    await builder.createCollection('approvalFlowEvents', (table) => {
      table.bigInt('id').primary().autoIncrement().notNull();
      table.bigInt('runId').notNull();
      table.string('nodeKey', { length: 64 });
      table.bigInt('taskId');
      table.string('actorId');
      table.boolean('automated').notNull().defaultTo(false);
      table.string('action').notNull();
      table.text('data').notNull();
      table.datetimeTz('at').notNull();
      table.index(['runId', 'id']);
      table.index(['runId', 'action', 'at']);
    });

    await builder.createCollection('approvalFlowRequests', (table) => {
      table.bigInt('id').primary().autoIncrement().notNull();
      table.bigInt('runId').notNull();
      table.string('requestId').notNull();
      table.string('operation').notNull();
      table.json('response').notNull();
      table.datetimeTz('createdAt').notNull();
      table.unique(['runId', 'requestId']);
      table.index(['createdAt']);
    });

    // Lifecycle store tables (`@nocobase/lifecycle`).
    await builder.createCollection('approvalFlowTransitions', (table) => {
      table.bigInt('id').primary().autoIncrement().notNull();
      table.string('lifecycle').notNull();
      table.string('recordId').notNull();
      table.string('transition').notNull();
      table.string('from');
      table.string('to').notNull();
      table.string('actorId').notNull();
      table.json('input').notNull().defaultTo({});
      table.datetimeTz('at').notNull();
      table.integer('version').notNull();
      table.string('requestId');
      table.string('requestKey').notNull();
      table.index(['lifecycle', 'recordId', 'id']);
      table.unique(['lifecycle', 'recordId', 'version']);
      table.unique(['lifecycle', 'recordId', 'requestKey']);
    });

    await builder.createCollection('approvalFlowEffectRuns', (table) => {
      table.bigInt('id').primary().autoIncrement().notNull();
      table.bigInt('transitionId').notNull();
      table.string('lifecycle').notNull();
      table.string('recordId').notNull();
      table.string('effect').notNull();
      table.boolean('stayBound').notNull();
      table.string('status').notNull();
      table.integer('attempts').notNull().defaultTo(0);
      table.integer('maxAttempts').notNull().defaultTo(1);
      table.json('payload');
      table.json('result');
      table.text('error');
      table.datetimeTz('createdAt').notNull();
      table.datetimeTz('updatedAt').notNull();
      table.datetimeTz('claimedAt');
      table.datetimeTz('runAfter');
      table.json('continuation');
      table.datetimeTz('continuationDueAt');
      table.datetimeTz('continuationAbandonedAt');
      table.index(['status', 'id']);
      table.index(['lifecycle', 'recordId', 'id']);
      table.index(['continuationDueAt']);
      table.index(['continuationAbandonedAt']);
    });
  },

  async down({ builder }) {
    for (const name of [
      'approvalFlowEffectRuns',
      'approvalFlowTransitions',
      'approvalFlowRequests',
      'approvalFlowEvents',
      'approvalFlowTasks',
      'approvalFlowNodeRuns',
      'approvalFlowRuns',
      'approvalFlowAttachments',
      'approvalFlowDocuments',
      'approvalFlowNoticeTemplates',
      'approvalFlowSettings',
      'approvalFlowDeliveries',
      'approvalFlowVersions',
      'approvalFlows',
    ])
      await builder.dropCollection(name);
  },
});

export default migration;
