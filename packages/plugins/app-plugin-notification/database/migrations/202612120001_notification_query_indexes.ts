import { defineMigration, type MigrationDefinition } from '@nocobase/db';

/**
 * Indexes for what the delivery log filters and sorts by, and for the lease scan of reconciliation.
 *
 * - `notificationDeliveries`: `recipientKey` (search by recipient), `(channelName, createdAt)` (one channel, newest
 *   first, and the 24-hour counts per channel) and `(status, leaseExpiresAt)` (deliveries whose worker stopped).
 * - `notificationDispatches`: `(createdAt, id)` (the notification log's order), `(kind, createdAt)` (filter by kind,
 *   and sends per kind in the last seven days) and `sourceReferenceId` (search by source).
 * - `notificationPreferences`: `(kind, userId)`, the choices `notify()` reads for one kind and its recipients.
 */
const migration: MigrationDefinition = defineMigration({
  name: '202612120001_notification_query_indexes',
  async up({ builder }) {
    await builder.addIndex('notificationDeliveries', {
      name: 'notification_deliveries_recipient_idx',
      fields: ['recipientKey'],
    });
    await builder.addIndex('notificationDeliveries', {
      name: 'notification_deliveries_channel_created_idx',
      fields: ['channelName', 'createdAt'],
    });
    await builder.addIndex('notificationDeliveries', {
      name: 'notification_deliveries_lease_idx',
      fields: ['status', 'leaseExpiresAt'],
    });
    await builder.addIndex('notificationDispatches', {
      name: 'notification_dispatches_created_idx',
      fields: ['createdAt', 'id'],
    });
    await builder.addIndex('notificationDispatches', {
      name: 'notification_dispatches_kind_created_idx',
      fields: ['kind', 'createdAt'],
    });
    await builder.addIndex('notificationDispatches', {
      name: 'notification_dispatches_source_reference_idx',
      fields: ['sourceReferenceId'],
    });
    await builder.addIndex('notificationPreferences', {
      name: 'notification_preferences_kind_user_idx',
      fields: ['kind', 'userId'],
    });
  },
  async down({ builder }) {
    await builder.dropIndex(
      'notificationPreferences',
      'notification_preferences_kind_user_idx',
    );
    await builder.dropIndex(
      'notificationDispatches',
      'notification_dispatches_source_reference_idx',
    );
    await builder.dropIndex(
      'notificationDispatches',
      'notification_dispatches_kind_created_idx',
    );
    await builder.dropIndex(
      'notificationDispatches',
      'notification_dispatches_created_idx',
    );
    await builder.dropIndex(
      'notificationDeliveries',
      'notification_deliveries_lease_idx',
    );
    await builder.dropIndex(
      'notificationDeliveries',
      'notification_deliveries_channel_created_idx',
    );
    await builder.dropIndex(
      'notificationDeliveries',
      'notification_deliveries_recipient_idx',
    );
  },
});

export default migration;
