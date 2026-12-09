/** Why the connections service refused a call; routes map each code to an API error. */
export type ConnectionsErrorCode =
  | 'CONNECTION_NOT_FOUND'
  | 'CONNECTION_ALREADY_EXISTS'
  | 'UNKNOWN_INTEGRATION'
  | 'INVALID_SETTINGS'
  | 'UNKNOWN_SECRET_FIELD'
  | 'UNKNOWN_CAPABILITY'
  | 'SECRETS_NOT_CONFIGURED'
  | 'SECRET_UNAVAILABLE'
  | 'WEBHOOK_NOT_SUPPORTED'
  | 'WEBHOOK_REFUSED'
  | 'TEST_NOT_SUPPORTED'
  | 'INVALID_NAME'
  | 'NAME_TAKEN'
  | 'NAME_IMMUTABLE'
  | 'INVALID_CONFIG';

export class ConnectionsError extends Error {
  public override readonly name: string = 'ConnectionsError';

  public constructor(
    public readonly code: ConnectionsErrorCode,
    message: string,
    public readonly details?: Readonly<Record<string, unknown>> | undefined,
  ) {
    super(message);
  }
}

export function isConnectionsError(
  error: unknown,
  code?: ConnectionsErrorCode,
): error is ConnectionsError {
  return (
    error instanceof ConnectionsError &&
    (code === undefined || error.code === code)
  );
}

/** A short, single-line message for a stored error. */
export function errorMessage(error: unknown): string {
  const message =
    error instanceof Error
      ? error.message
      : typeof error === 'string'
        ? error
        : 'Unknown error';
  return message.replace(/\s+/g, ' ').trim().slice(0, 1000) || 'Unknown error';
}
