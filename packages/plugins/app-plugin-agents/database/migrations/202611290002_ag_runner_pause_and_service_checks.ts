import {
  defineMigration,
  type MigrationContext,
  type MigrationDefinition,
} from '@nocobase/db';

/**
 * Optional fields for the settings pages, all nullable or defaulted so existing rows read as before:
 *
 * - `agRunners.paused`: its owner or a manager paused it, so it takes no new work; work it holds runs to the end.
 *   False for every existing runner.
 * - `agRunners.installedTools`: the coding tools the runner last found installed (a JSON array of tool names),
 *   enabled or not; null for a runner that never reported them (one from before the field).
 * - `agModelServices.lastCheckedAt` and `lastCheckError`: when the service was last tested by hand or last answered
 *   or refused a run, and the provider's redacted words when that failed; null for a service never checked since.
 */
const migration: MigrationDefinition = defineMigration({
  name: '202611290002_ag_runner_pause_and_service_checks',

  async up({ builder }: MigrationContext): Promise<void> {
    await builder.alterCollection('agRunners', (collection) => {
      collection.boolean('paused').notNull().defaultTo(false);
      collection.json('installedTools').nullable();
    });
    await builder.alterCollection('agModelServices', (collection) => {
      collection.datetimeTz('lastCheckedAt').nullable();
      collection.text('lastCheckError').nullable();
    });
  },

  async down({ builder }: MigrationContext): Promise<void> {
    await builder.alterCollection('agModelServices', (collection) => {
      collection.dropField('lastCheckError');
      collection.dropField('lastCheckedAt');
    });
    await builder.alterCollection('agRunners', (collection) => {
      collection.dropField('installedTools');
      collection.dropField('paused');
    });
  },
});

export default migration;
