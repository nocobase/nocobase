import { AUTHENTICATION_NAMESPACE } from './actions/errors.js';
import type { AuthenticatorPlaceholder } from './authenticators.js';
import { PasskeyIcon } from './provider-icons.js';

/**
 * Passkeys, for an application that has `@nocobase/app-plugin-auth-passkey` installed but not registered: the command
 * that registers it. Its texts are here because an application loads no texts of a plugin it does not register.
 */
export const passkeyPlaceholder: AuthenticatorPlaceholder = {
  type: 'passkey',
  title: {
    key: 'placeholders.passkey.title',
    ns: AUTHENTICATION_NAMESPACE,
    defaultValue: 'Passkey',
  },
  icon: PasskeyIcon,
  activationPrompt: {
    key: 'placeholders.passkey.prompt',
    ns: AUTHENTICATION_NAMESPACE,
    defaultValue:
      'Run pnpm nocobase plugin register auth-passkey to enable the passkey plugin.',
  },
};
