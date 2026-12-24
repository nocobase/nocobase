import { chunkingOf, type KnowledgeChunking } from '../../shared/knowledge.js';
import type { KnowledgeTx } from './context.js';
import { findSpaceById, json } from './store.js';

interface SpaceSettings {
  readonly chunking?: unknown;
  readonly rechunk?: boolean;
}

export const settingsOf = (value: unknown): SpaceSettings =>
  json<SpaceSettings>(value, {}) ?? {};

/** The chunking of a space now, inside a transaction: its own, else the application's. */
export async function chunkingFor(
  tx: Pick<KnowledgeTx, 'conn' | 'defaultChunking'>,
  spaceId: string,
): Promise<KnowledgeChunking> {
  const space = await findSpaceById(tx.conn, spaceId);
  return chunkingOf(settingsOf(space?.settings).chunking) ?? tx.defaultChunking;
}
