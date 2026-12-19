import { createHash } from 'node:crypto';
import {
  defineMigration,
  type MigrationDefinition,
  type MigrationContext,
} from '@nocobase/db';

async function indexNames(builder: MigrationContext['builder']) {
  const prefix =
    (await builder.getCollection('user'))?.naming?.tablePrefix ?? '';
  const suffix = prefix
    ? '_' + createHash('sha256').update(prefix).digest('hex').slice(0, 12)
    : '';
  return {
    created: 'usr_live_created' + suffix,
    name: 'usr_live_name' + suffix,
  };
}

const migration: MigrationDefinition = defineMigration({
  name: '202612180004_index_authentication_people',
  async up({ builder }) {
    const names = await indexNames(builder);
    await builder.alterCollection('user', (c) => {
      c.index(['kind', 'deletedAt', 'createdAt'], { name: names.created });
      c.index(['kind', 'deletedAt', 'name'], { name: names.name });
    });
  },
  async down({ builder }) {
    const names = await indexNames(builder);
    await builder.dropIndex('user', names.name);
    await builder.dropIndex('user', names.created);
  },
});
export default migration;
