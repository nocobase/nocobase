import { randomUUID } from 'node:crypto';
import { defineMigration, type MigrationDefinition } from '@nocobase/db';

const legacy = 'approvalFlowNoticeTemplates';
const shared = 'notificationTemplates';
const fields = ['channelType', 'locale', 'title', 'body', 'revision'];
const prefix = 'approvalFlows.';

const migration: MigrationDefinition = defineMigration({
  name: '202702020001_approvals_migrate_notice_templates',
  async up({ builder, query }) {
    if (!(await builder.hasCollection(legacy))) return;
    if (await builder.hasCollection(shared)) {
      const rows = await query
        .selectFrom(legacy)
        .select(['event', ...fields])
        .execute();
      const existing = await query
        .selectFrom(shared)
        .select(['templateId', 'channelType', 'locale'])
        .where('templateId', 'like', prefix + '%')
        .execute();
      const keys = new Set(
        existing.map((row) =>
          JSON.stringify([row.templateId, row.channelType, row.locale]),
        ),
      );
      const now = new Date().toISOString();
      for (const { event, channelType, ...row } of rows) {
        const templateId = prefix + String(event);
        const channel = channelType === 'default' ? '*' : channelType;
        const key = JSON.stringify([templateId, channel, row.locale]);
        if (keys.has(key)) continue;
        await query
          .insertInto(shared)
          .values({
            ...row,
            id: randomUUID(),
            templateId,
            channelType: channel,
            createdAt: now,
            updatedAt: now,
            updatedBy: null,
          })
          .execute();
        keys.add(key);
      }
    }
    await builder.dropCollection(legacy);
  },
  async down({ builder, query }) {
    await builder.createCollection(legacy, (table) => {
      table.bigInt('id').primary().autoIncrement().notNull();
      table.string('event', { length: 200 }).notNull();
      table.string('channelType', { length: 100 }).notNull();
      table.string('locale', { length: 50 }).notNull();
      table.text('title');
      table.text('body');
      table.integer('revision').notNull();
      table.unique(['event', 'channelType', 'locale']);
    });
    if (!(await builder.hasCollection(shared))) return;
    // Keep the shared rows and their audit history intact on rollback.
    const rows = await query
      .selectFrom(shared)
      .select(['templateId', ...fields])
      .where('templateId', 'like', prefix + '%')
      .execute();
    for (const { templateId, channelType, ...row } of rows) {
      if (!String(templateId).startsWith(prefix)) continue;
      await query
        .insertInto(legacy)
        .values({
          ...row,
          event: String(templateId).slice(prefix.length),
          channelType: channelType === '*' ? 'default' : channelType,
        })
        .execute();
    }
  },
});
export default migration;
