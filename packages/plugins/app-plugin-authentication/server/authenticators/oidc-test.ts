import { serverText } from '../request-text.js';
import type { AuthenticatorTestResult } from './types.js';

const TIMEOUT_MS = 10_000;

export interface OidcConnection {
  readonly discoveryUrl?: string;
  readonly tokenUrl?: string;
  readonly clientId: string;
  readonly clientSecret: string;
}

/**
 * Tries an identity provider without signing anybody in: reads its discovery document, then presents the client's
 * credentials with a code that cannot be valid. A provider that rejects the client says so before it looks at the code.
 */
export async function testOidcConnection(
  connection: OidcConnection,
  redirectUri: string,
  restrictDiscovery = false,
): Promise<AuthenticatorTestResult> {
  const failed = (code: string, key: string): AuthenticatorTestResult => ({
    ok: false,
    code,
    message: serverText(`authenticators.test.${key}`),
  });
  let tokenUrl: unknown = connection.tokenUrl;
  if (connection.discoveryUrl) {
    let response: Response;
    try {
      response = await fetch(connection.discoveryUrl, {
        headers: { accept: 'application/json' },
        redirect: 'error',
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
    } catch {
      return failed('UNREACHABLE', 'unreachable');
    }
    const document: unknown = response.ok
      ? await response.json().catch(() => undefined)
      : undefined;
    const endpoint = (name: string): unknown =>
      typeof document === 'object' && document !== null
        ? Reflect.get(document, name)
        : undefined;
    if (!isUrl(endpoint('authorization_endpoint')))
      return failed('DISCOVERY_INVALID', 'discoveryInvalid');
    if (!tokenUrl) {
      tokenUrl = endpoint('token_endpoint');
      if (
        !isUrl(tokenUrl) ||
        (restrictDiscovery &&
          new URL(tokenUrl).origin !== new URL(connection.discoveryUrl).origin)
      )
        return failed('DISCOVERY_INVALID', 'discoveryInvalid');
    }
  }
  if (!isUrl(tokenUrl)) return failed('DISCOVERY_INVALID', 'discoveryInvalid');
  try {
    const response = await fetch(tokenUrl, {
      method: 'POST',
      headers: {
        accept: 'application/json',
        'content-type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code: 'nocobase-connection-test',
        redirect_uri: redirectUri,
        client_id: connection.clientId,
        client_secret: connection.clientSecret,
      }),
      redirect: 'error',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const answer: unknown = await response.json().catch(() => undefined);
    const error: unknown =
      typeof answer === 'object' && answer !== null
        ? Reflect.get(answer, 'error')
        : undefined;
    if (error === 'invalid_client' || response.status === 401)
      return failed('CREDENTIALS_REJECTED', 'credentialsRejected');
    if (response.status === 404 || response.status >= 500)
      return failed('TOKEN_ENDPOINT_FAILED', 'tokenEndpointFailed');
  } catch {
    return failed('UNREACHABLE', 'unreachable');
  }
  return { ok: true, message: serverText('authenticators.test.connected') };
}

function isUrl(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    URL.canParse(value) &&
    ['http:', 'https:'].includes(new URL(value).protocol)
  );
}
