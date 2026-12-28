import type { passkeyClient } from '@better-auth/passkey/client';
import {
  AuthenticatorError,
  type AuthClient,
} from '@nocobase/app-plugin-authentication/client';

import errorMessages from './error-messages.js';
import { AUTH_PASSKEY_NAMESPACE } from './namespace.js';

declare module '@nocobase/app-plugin-authentication/client' {
  interface AuthClientPluginRegistry {
    passkey: ReturnType<typeof passkeyClient>;
  }
}

/** A passkey of the signed-in person, as `GET /api/auth/passkey/list-user-passkeys` returns it. */
export interface Passkey {
  readonly id: string;
  readonly name?: string | null;
  /** `singleDevice`: it cannot leave the device it was made on. */
  readonly deviceType: string;
  /** Whether a password manager or the platform keeps a copy. */
  readonly backedUp: boolean;
  readonly createdAt?: Date | string | null;
}

type Reason = keyof typeof errorMessages;

/** The codes of Better Auth's passkey plugin and of the browser part it uses, by what they mean for the person. */
const REASONS: Readonly<Record<string, Reason>> = {
  AUTH_CANCELLED: 'cancelled',
  ERROR_CEREMONY_ABORTED: 'cancelled',
  // The browser's `NotAllowedError`: dismissed, or not answered in time.
  ERROR_PASSTHROUGH_SEE_CAUSE_PROPERTY: 'cancelled',
  ERROR_INVALID_DOMAIN: 'address',
  ERROR_INVALID_RP_ID: 'address',
  ERROR_AUTHENTICATOR_PREVIOUSLY_REGISTERED: 'alreadyAdded',
  PASSKEY_NOT_FOUND: 'notFound',
  CHALLENGE_NOT_FOUND: 'verification',
  AUTHENTICATION_FAILED: 'verification',
  FAILED_TO_VERIFY_REGISTRATION: 'verification',
  YOU_ARE_NOT_ALLOWED_TO_REGISTER_THIS_PASSKEY: 'verification',
  UNKNOWN_ERROR: 'verification',
};

function failure(reason: Reason, code?: string): AuthenticatorError {
  return new AuthenticatorError(
    {
      key: `errors.${reason}`,
      ns: AUTH_PASSKEY_NAMESPACE,
      defaultValue: errorMessages[reason],
    },
    code,
  );
}

/** Better Auth's `{ data, error }`: the data, or an error `useAuthenticationErrorResolver()` has the words for. */
export async function unwrap<TData>(
  request: Promise<{ data: TData | null; error?: unknown }>,
): Promise<TData> {
  const { data, error } = await request;
  if (!error) return data as TData;
  const { code } = error as { code?: unknown };
  if (typeof code === 'string') {
    const reason =
      REASONS[code] ?? (code.startsWith('ERROR_') ? 'verification' : undefined);
    if (reason) throw failure(reason, code);
  }
  // Everything else is the authentication's own, such as an account that is turned off.
  throw Object.assign(new Error('The passkey request failed.'), { error });
}

/** Browsers offer passkeys only on HTTPS and on localhost. */
function assertSupported(): void {
  if (typeof window.PublicKeyCredential !== 'function')
    throw failure('notSupported');
}

/** Asks the browser for a passkey and signs its owner in. */
export async function signInWithPasskey(client: AuthClient): Promise<void> {
  assertSupported();
  await unwrap(client.signIn.passkey());
}

/** Asks the browser to make a passkey for the signed-in person. */
export async function addPasskey(
  client: AuthClient,
  name: string,
): Promise<void> {
  assertSupported();
  await unwrap(client.passkey.addPasskey({ name }));
}

/** An empty domain follows a sign-in address of its own, before that is saved too. */
export function settingPlaceholders({
  origin,
}: Readonly<Record<string, unknown>>): Readonly<Record<string, string>> {
  const address = typeof origin === 'string' ? origin.trim() : '';
  if (!address) return {};
  return { rpID: URL.canParse(address) ? new URL(address).hostname : '' };
}
