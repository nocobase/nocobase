/**
 * Tells whether the settings a draft was read with are still the same, without keeping them: they hold passwords, and
 * whoever reads the database must not be able to try out guesses quickly. Hence a slow hash with a salt per draft.
 */
import { randomBytes, scrypt } from 'node:crypto';

const digest = (value: string, salt: string): Promise<string> =>
  new Promise((resolve, reject) => {
    scrypt(value, salt, 32, (error, key) => {
      if (error) reject(error);
      else resolve(key.toString('hex'));
    });
  });

export async function fingerprintOf(value: string): Promise<string> {
  const salt = randomBytes(16).toString('hex');
  return `${salt}:${await digest(value, salt)}`;
}

/** Whether `fingerprint` was made of `value`. Nothing matches a missing one. */
export async function matchesFingerprint(
  value: string | undefined,
  fingerprint: string | null | undefined,
): Promise<boolean> {
  const [salt, hash] = fingerprint?.split(':') ?? [];
  return (
    value !== undefined &&
    !!salt &&
    !!hash &&
    (await digest(value, salt)) === hash
  );
}
