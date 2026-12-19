import {
  defineMigration,
  type MigrationContext,
  type MigrationDefinition,
} from '@nocobase/db';

// Oracle cannot MODIFY VARCHAR2 to CLOB in place. Keep JSON metadata for
// the query codec and copy through a temporary column in primary-key order.
async function widenJson(
  { builder, query }: MigrationContext,
  table: string,
  key: string,
  fields: string[],
) {
  const temporary = 'mailJsonCopy';
  const copy = async (from: string, to: string) => {
    let after: string | undefined;
    while (true) {
      let page = query
        .selectFrom(table)
        .select([key, from])
        .orderBy(key, 'asc')
        .limit(100);
      if (after) page = page.where(key, '>', after);
      const rows = await page.execute<Record<string, unknown>>();
      if (!rows.length) return;
      for (const row of rows) {
        if (row[from] != null)
          await query
            .updateTable(table)
            .set({ [to]: row[from] })
            .where(key, '=', row[key])
            .execute();
      }
      after = String(rows.at(-1)![key]);
    }
  };
  const add = async (field: string) =>
    builder.alterCollection(table, (c) => {
      // Oracle requires a default to add a mandatory column to a populated table.
      const array = ['attachments', 'references', 'replyTo'].includes(field);
      const required =
        array || ['recipients', 'cursor', 'policy'].includes(field);
      c.json(field, {
        db: { nativeType: 'clob' },
        ...(required ? { nullable: false, defaultValue: array ? [] : {} } : {}),
      });
    });
  for (const field of fields) {
    await add(temporary);
    await copy(field, temporary);
    await builder.alterCollection(table, (c) => {
      c.dropField(field);
    });
    await add(field);
    await copy(temporary, field);
    await builder.alterCollection(table, (c) => {
      c.dropField(temporary);
    });
  }
}

async function resize(
  { builder, connection }: MigrationContext,
  length: number,
) {
  const detach = connection.dialect === 'mssql';
  if (detach)
    await builder.alterCollection('mailDraftStates', (c) => {
      c.dropConstraint('mail_draft_states_identity');
    });
  await builder.alterCollection('mailDraftStates', (c) => {
    c.alterField('providerMessageId', {
      type: 'string',
      length,
      nullable: false,
    });
  });
  if (detach)
    await builder.alterCollection('mailDraftStates', (c) => {
      c.unique(['accountId', 'providerMessageId'], {
        name: 'mail_draft_states_identity',
      });
    });
}
const migration: MigrationDefinition = defineMigration({
  name: '202612180002_mail_storage_limits',
  async up(context) {
    await resize(context, 500);
    await context.builder.alterCollection('mailSubmissions', (c) => {
      c.index(['requestedBy', 'status', 'id'], {
        name: 'mail_submit_actor_status_idx',
      });
    });
    if (context.connection.dialect === 'oracle') {
      await widenJson(context, 'mailSubmissions', 'id', [
        'composeInput',
        'error',
      ]);
      await widenJson(context, 'mailMessages', 'id', [
        'draftConflict',
        'attachments',
        'references',
        'sender',
        'recipients',
        'replyTo',
      ]);
      await widenJson(context, 'mailSyncStates', 'accountId', ['cursor']);
      await widenJson(context, 'mailSyncRuns', 'id', [
        'baselineCursor',
        'changeCursor',
        'policy',
        'error',
      ]);
      await widenJson(context, 'mailAccounts', 'id', ['syncFolderIds']);
      await widenJson(context, 'mailAuthorizationStates', 'stateHash', [
        'syncFolderIds',
      ]);
    }
  },
  async down(context) {
    // Keep the Oracle CLOB capacity: narrowing could truncate stored messages.
    await context.builder.dropIndex(
      'mailSubmissions',
      'mail_submit_actor_status_idx',
    );
    await resize(context, 255);
  },
});
export default migration;
