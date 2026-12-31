import {
  defineMigration,
  type MigrationContext,
  type MigrationDefinition,
} from '@nocobase/db';

// The SHA-256 hash (hex) of the cookie token that binds an OAuth authorization to the browser that started it. States
// written before this column existed have none and can no longer complete; they expire within minutes.
const migration: MigrationDefinition = defineMigration({
  name: '202612180001_mail_authorization_browser_binding',
  async up({ builder }: MigrationContext): Promise<void> {
    await builder.alterCollection('mailAuthorizationStates', (collection) => {
      collection.string('browserBindingHash', { length: 64 });
    });
  },
  async down({ builder }: MigrationContext): Promise<void> {
    await builder.alterCollection('mailAuthorizationStates', (collection) => {
      collection.dropField('browserBindingHash');
    });
  },
});

export default migration;
