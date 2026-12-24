import { createHash, timingSafeEqual } from 'node:crypto';
import { databaseManagerToken } from '@nocobase/db';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { demoDataError } from './errors.js';

const id = 'resetAttempts';
const limit = 5;
const lockMs = 15 * 60_000;

interface Attempts {
  failures: number;
  lockedUntil: number;
}

function secret(app: AppPluginApplication) {
  const value = app.config.get<string>('demoMode.resetPassphrase');
  return typeof value === 'string' && value.trim() ? value : undefined;
}

export function hasResetPassphrase(app: AppPluginApplication): boolean {
  return Boolean(secret(app));
}

const digest = (value: string) => createHash('sha256').update(value).digest();
const locked = () =>
  demoDataError('DEMO_RESET_LOCKED', 'Passphrase reset is temporarily locked.');

/** Serialize guesses across all instances using a separate row from the editable policy. Store only counters. */
export async function verifyResetPassphrase(
  app: AppPluginApplication,
  password: string,
): Promise<void> {
  const expected = secret(app);
  if (!expected)
    throw demoDataError('DEMO_RESET_DISABLED', 'Passphrase reset is disabled.');
  const db = app.container.resolve(databaseManagerToken).query();
  const read = () =>
    db
      .selectFrom('demoModeConfiguration')
      .select(['revision', 'value'])
      .where('id', '=', id)
      .executeTakeFirst<{ revision: number; value: Attempts | string }>();
  let row = await read();
  if (!row) {
    try {
      await db
        .insertInto('demoModeConfiguration')
        .values({
          id,
          revision: 0,
          value: JSON.stringify({ failures: 0, lockedUntil: 0 }),
        })
        .execute();
    } catch (error) {
      if (!(await read())) throw error;
    }
    row = await read();
  }
  while (row) {
    const state: Attempts =
      typeof row.value === 'string'
        ? (JSON.parse(row.value) as Attempts)
        : row.value;
    if (state.lockedUntil > Date.now()) throw locked();
    const valid = timingSafeEqual(digest(password), digest(expected));
    const failures = valid ? 0 : (state.lockedUntil ? 0 : state.failures) + 1;
    const lockedUntil = failures >= limit ? Date.now() + lockMs : 0;
    const result = await db
      .updateTable('demoModeConfiguration')
      .set({
        revision: Number(row.revision) + 1,
        value: JSON.stringify({ failures, lockedUntil }),
      })
      .where('id', '=', id)
      .where('revision', '=', row.revision)
      .execute();
    if (result.updatedCount === 1) {
      if (lockedUntil) throw locked();
      if (!valid)
        throw demoDataError(
          'DEMO_RESET_INVALID',
          'Incorrect reset passphrase.',
        );
      return;
    }
    row = await read();
  }
  throw locked();
}
