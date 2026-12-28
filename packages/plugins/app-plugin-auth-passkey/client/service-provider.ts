import { passkeyClient } from '@better-auth/passkey/client';
import type { ClientApplication } from '@nocobase/app-client';
import type { ClientServiceProviderConstructor } from '@nocobase/app-client/plugins';
import {
  clientAuthenticatorTypesToken,
  PasskeyIcon,
} from '@nocobase/app-plugin-authentication/client';
import { ServiceProvider } from '@nocobase/service-provider';

import { AUTH_PASSKEY_NAMESPACE } from './namespace.js';
import { settingPlaceholders, signInWithPasskey } from './passkeys.js';

/** Adds the authenticator type `passkey` to the browser. */
export class AuthPasskeyServiceProvider extends ServiceProvider<ClientApplication> {
  public readonly name: string = '@nocobase/app-plugin-auth-passkey/client';
  private release: (() => void) | undefined;

  public override boot(): Promise<void> {
    this.release = this.app.container
      .resolve(clientAuthenticatorTypesToken)
      .register({
        type: 'passkey',
        title: {
          key: 'title',
          ns: AUTH_PASSKEY_NAMESPACE,
          defaultValue: 'Passkey',
        },
        description: {
          key: 'description',
          ns: AUTH_PASSKEY_NAMESPACE,
          defaultValue:
            'Signs people in with a fingerprint, face or security key. Everyone adds their own passkeys in {{link}}.',
        },
        signInText: {
          key: 'signIn',
          ns: AUTH_PASSKEY_NAMESPACE,
          defaultValue: 'Sign in with a passkey',
        },
        icon: PasskeyIcon,
        clientPlugin: () => passkeyClient(),
        settingPlaceholders,
        onSignInClick: async ({ client, onSuccess }) => {
          await signInWithPasskey(client);
          onSuccess();
        },
        accountSecurityPanel: () => import('./components/passkeys-panel.js'),
      });
    return Promise.resolve();
  }

  public override shutdown(): Promise<void> {
    this.release?.();
    this.release = undefined;
    return Promise.resolve();
  }
}

const serviceProviders: readonly ClientServiceProviderConstructor[] = [
  AuthPasskeyServiceProvider,
];

export default serviceProviders;
