import type {
  SecretsResealResult,
  SecretsService,
  SecretsStore,
  SecretsStoreContext,
  SecretsStoreStatus,
} from '@nocobase/app-server/secrets';
import type { DatabaseConnection } from '@nocobase/db';

import { stringValue, type Row } from './rows.js';

/** The purpose an integration's secrets are sealed for. */
export function secretPurpose(integration: string): string {
  return `connections.${integration}`;
}

/**
 * The `connections` table's sealed secrets. A table store from `createSecretsTableStore` takes one purpose per column,
 * while each row here is sealed for its own integration, so this store reads the purpose from the row.
 */
export function createConnectionsSecretsStore(
  connection: () => DatabaseConnection,
): SecretsStore {
  const page = async (after: string | null, size: number) => {
    let query = connection()
      .query.selectFrom('connections')
      .select(['id', 'platform', 'secrets'])
      .where('secrets', 'is not', null)
      .orderBy('id')
      .limit(size);
    if (after !== null) query = query.where('id', '>', after);
    return query.execute<Row>();
  };

  return {
    name: 'connections',

    async status({
      secrets,
      batchSize,
    }: SecretsStoreContext): Promise<SecretsStoreStatus> {
      let total = 0;
      let needsReseal = 0;
      const byVersion: Record<string, number> = {};
      let after: string | null = null;
      for (;;) {
        const rows = await page(after, batchSize);
        for (const row of rows) {
          const sealed = stringValue(row.secrets);
          total += 1;
          try {
            const version = String(secrets.inspect(sealed).version);
            byVersion[version] = (byVersion[version] ?? 0) + 1;
            if (secrets.needsReseal(sealed)) needsReseal += 1;
          } catch {
            needsReseal += 1;
          }
        }
        if (rows.length < batchSize) break;
        after = stringValue(rows[rows.length - 1]?.id);
      }
      return { total, byVersion, needsReseal };
    },

    async reseal({
      secrets,
      batchSize,
      dryRun,
    }: SecretsStoreContext): Promise<SecretsResealResult> {
      let resealed = 0;
      let failed = 0;
      let after: string | null = null;
      for (;;) {
        const rows = await page(after, batchSize);
        for (const row of rows) {
          const outcome = await resealRow(connection(), secrets, row, dryRun);
          if (outcome === 'resealed') resealed += 1;
          if (outcome === 'failed') failed += 1;
        }
        if (rows.length < batchSize) break;
        after = stringValue(rows[rows.length - 1]?.id);
      }
      return { resealed, failed };
    },
  };
}

async function resealRow(
  connection: DatabaseConnection,
  secrets: SecretsService,
  row: Row,
  dryRun: boolean,
): Promise<'resealed' | 'failed' | 'current'> {
  const sealed = stringValue(row.secrets);
  const id = stringValue(row.id);
  const options = {
    purpose: secretPurpose(stringValue(row.platform)),
    aad: [id],
  };
  try {
    if (!secrets.needsReseal(sealed)) return 'current';
    const plaintext = secrets.open(sealed, options);
    if (dryRun) return 'resealed';
    // Only if the row still holds what was read: a newer value saved meanwhile is already current.
    await connection.query
      .updateTable('connections')
      .set({ secrets: secrets.seal(plaintext, options) })
      .where('id', '=', id)
      .where('secrets', '=', sealed)
      .execute();
    return 'resealed';
  } catch {
    return 'failed';
  }
}
