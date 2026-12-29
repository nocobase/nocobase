import type { ConnectionErrorCode } from '../../shared/contracts.js';
import type { Values } from '../../shared/values.js';
import {
  UserSyncSourceError,
  type UserSyncSourceErrorCode,
  type UserSyncSourceType,
  type UserSyncText,
} from '../source-types.js';
import { serverText } from '../text.js';

/** The longest a source's own `test()` may take. */
export const TEST_TIMEOUT_MS = 20_000;

const CODES: readonly UserSyncSourceErrorCode[] = [
  'CONFIG_INVALID',
  'UNREACHABLE',
  'ACCESS_DENIED',
  'INCOMPLETE',
  'INVALID_DATA',
];

export interface SourceFailure {
  readonly code: ConnectionErrorCode;
  readonly text: UserSyncText | string;
  /** The error when it was none a source is meant to throw. */
  readonly unexpected?: unknown;
}

/** Runs `test()` and returns why it failed, or `undefined`. A source that ignores the abort is not waited for. */
export async function testConnection(
  type: UserSyncSourceType,
  connection: Values,
  timeout: number = TEST_TIMEOUT_MS,
): Promise<SourceFailure | undefined> {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const expired = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      reject(new UserSyncSourceError('UNREACHABLE'));
      controller.abort();
    }, timeout);
  });
  try {
    await Promise.race([
      (async () => type.test?.(connection, controller.signal))(),
      expired,
    ]);
    return undefined;
  } catch (error) {
    return describeFailure(error);
  } finally {
    clearTimeout(timer);
  }
}

/** What to show for an error a source threw. Only texts meant for the administrator leave the server. */
export function describeFailure(error: unknown): SourceFailure {
  if (!isSourceError(error))
    return {
      code: 'UNKNOWN',
      text: serverText('connection.UNKNOWN'),
      unexpected: error,
    };
  const { code, text } = error;
  return {
    code,
    text: text ?? serverText(`connection.${code}`),
  };
}

/** What may be logged about an unexpected error: no message, which may repeat a credential. */
export function errorDetails(error: unknown): Record<string, unknown> {
  if (!(error instanceof Error)) return { error: typeof error };
  return {
    error: error.name,
    ...('code' in error && typeof error.code === 'string'
      ? { code: error.code }
      : {}),
    at: error.stack
      ?.split('\n')
      .filter((line) => /^\s+at /u.test(line))
      .slice(0, 5)
      .map((line) => line.trim()),
  };
}

// By name as well: a source plugin may load its own copy of this package.
function isSourceError(
  error: unknown,
): error is Pick<UserSyncSourceError, 'code' | 'text'> {
  return (
    error instanceof UserSyncSourceError ||
    (error instanceof Error &&
      error.name === 'UserSyncSourceError' &&
      'code' in error &&
      CODES.some((code) => code === error.code))
  );
}
