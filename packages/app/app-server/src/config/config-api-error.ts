import { ConfigStoreError } from '@nocobase/config';

import { ApiError } from '../router/api-error.js';
import { AppConfigRevisionConflictError } from './app-config.js';
import { ConfigRestartError } from './restart.js';
import { configStoreHints, type ConfigStoreHints } from './store-hints.js';
import { AppConfigInvalidError } from './validation.js';

/** Errors the configuration store reports about the request itself. */
const inputReasons = new Set([
  'CONFIG_PATH_NOT_WRITABLE',
  'CONFIG_PATH_INVALID',
  'CONFIG_TYPE_MISMATCH',
  'CONFIG_VALUE_NOT_LEAF',
  'CONFIG_VALUE_TOO_LARGE',
  'CONFIG_SECRET_REQUIRES_SEALED_STORE',
  'CONFIG_STORE_FULL',
  'CONFIG_STORE_DISABLED',
]);

/**
 * Translates the configuration's own errors to the standard error body; anything else goes to `apiErrorHandler`.
 * `current` is the store revision a conflict reports when the error does not carry the one it was refused against.
 */
export function configApiError(
  error: unknown,
  current?: string,
  hints: ConfigStoreHints = configStoreHints(),
  showPath: (path: string) => string = (path) => path,
): ApiError | undefined {
  const fail = (
    status: ConstructorParameters<typeof ApiError>[0]['status'],
    reason: string,
    message: string,
    metadata?: Record<string, unknown>,
  ) =>
    new ApiError({
      status,
      reason,
      domain: 'config',
      message,
      ...(metadata ? { metadata } : {}),
    });
  const publicPaths = <T extends { path: string }>(
    paths: readonly T[],
  ): T[] => {
    const shown = paths.map((entry) => ({
      ...entry,
      path: showPath(entry.path),
    }));
    return [
      ...new Map(shown.map((entry) => [JSON.stringify(entry), entry])).values(),
    ];
  };
  if (error instanceof AppConfigInvalidError)
    return fail(
      'INVALID_ARGUMENT',
      'CONFIG_INVALID',
      'The changed configuration does not pass its validation.',
      {
        paths: publicPaths(
          error.issues
            .filter((issue) => issue.level === 'error')
            .map(({ path, message, fix }) => ({
              path,
              reason: 'invalid',
              message,
              ...(fix === undefined ? {} : { fix }),
            })),
        ),
        hint: 'Correct the listed paths and submit the changes again with dryRun first.',
      },
    );
  if (error instanceof ConfigRestartError)
    return error.code === 'CONFIG_RESTART_UNAVAILABLE'
      ? fail('FAILED_PRECONDITION', error.code, error.message, {
          hint: 'Restart every application instance by hand, for example through your process manager.',
        })
      : fail('ABORTED', error.code, error.message, {
          hint: 'Nothing waits for a restart. Pass force: true to restart anyway.',
        });
  if (!(error instanceof ConfigStoreError)) return undefined;
  if (error.code === 'CONFIG_REVISION_CONFLICT')
    return fail('ABORTED', error.code, error.message, {
      current:
        error instanceof AppConfigRevisionConflictError
          ? error.current
          : current,
      hint: 'Read the configuration again and resubmit against its current store revision.',
    });
  if (error.code === 'CONFIG_STORE_UNAVAILABLE')
    return fail(
      'UNAVAILABLE',
      error.code,
      'The configuration store is unavailable.',
      {
        hint: `${hints.unavailable} To edit config.yml offline, use nocobase config set --target file.`,
      },
    );
  if (inputReasons.has(error.code)) {
    const details = Array.isArray(error.details)
      ? error.details
      : error.details
        ? [error.details]
        : [];
    const paths = publicPaths(
      details.map((detail: { path: string; reason?: string }) => ({
        path: detail.path,
        reason: detail.reason ?? error.code,
        ...(detail.reason && detail.reason !== error.code
          ? { readonlyReason: detail.reason }
          : {}),
      })),
    );
    return fail(
      error.code === 'CONFIG_STORE_DISABLED'
        ? 'FAILED_PRECONDITION'
        : 'INVALID_ARGUMENT',
      error.code,
      error.message,
      {
        paths,
        hint:
          error.code === 'CONFIG_STORE_DISABLED'
            ? `${hints.disabled} To edit config.yml offline, use nocobase config set --target file.`
            : error.code === 'CONFIG_SECRET_REQUIRES_SEALED_STORE'
              ? 'Configure secrets.keys or switch to a configuration store that supports sealing secrets.'
              : error.code === 'CONFIG_PATH_NOT_WRITABLE' && paths.length
                ? paths
                    .map(
                      ({ path, reason }) =>
                        `Path ${path} is not writable in the runtime store (${reason}).`,
                    )
                    .join(' ') +
                  ' To edit config.yml, use nocobase config set --target file.'
                : 'List the settings with nocobase config list; only settings whose actions include set can be written.',
      },
    );
  }
  return fail('FAILED_PRECONDITION', error.code, error.message);
}
