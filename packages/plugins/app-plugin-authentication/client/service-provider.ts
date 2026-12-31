import { ServiceProvider } from '@nocobase/service-provider';
import {
  deviceAuthorizationClient,
  twoFactorClient,
  usernameClient,
} from 'better-auth/client/plugins';
import { ShieldCheckIcon } from 'lucide-react';
import type { ClientApplication } from '@nocobase/app-client';
import { resolveAppUrl } from '@nocobase/app-client';
import type {
  ClientServiceProviderConstructor,
  ClientServiceProviderContext,
} from '@nocobase/app-client/plugins';

import { AUTHENTICATION_NAMESPACE } from './actions/errors.js';
import { createAuthClient, type AuthConfig } from './auth-client.js';
import {
  clientAuthenticatorPlugins,
  createAuthenticatorPlaceholderRegistry,
  createClientAuthenticatorTypeRegistry,
  type ClientAuthenticatorEntry,
} from './authenticators.js';
import {
  authenticationClientSettingsToken,
  authenticationClientToken,
  authenticatorPlaceholdersToken,
  clientAuthenticatorTypesToken,
} from './tokens.js';

export class AuthenticationServiceProvider extends ServiceProvider<ClientApplication> {
  public readonly name: string = '@nocobase/app-plugin-authentication/client';

  public constructor(
    app: ClientApplication,
    private readonly context:
      ClientServiceProviderContext | undefined = undefined,
  ) {
    super(app);
  }

  public override register(): void {
    const options = (this.context?.options ?? {}) as {
      readonly signInButtons?: readonly string[];
      readonly signInMethods?: readonly string[];
    };
    const { container } = this.app;
    container.singleton(authenticationClientSettingsToken, () => ({
      ...(options.signInButtons
        ? { signInButtons: options.signInButtons }
        : {}),
      ...(options.signInMethods
        ? { signInMethods: options.signInMethods }
        : {}),
    }));
    const types = createClientAuthenticatorTypeRegistry();
    types.register<
      ClientAuthenticatorEntry & { readonly displayUsername?: boolean }
    >({
      type: 'username',
      clientPlugin: (entry) =>
        usernameClient({ displayUsername: entry?.displayUsername ?? false }),
    });
    types.register({
      type: 'device-authorization',
      clientPlugin: () => deviceAuthorizationClient(),
    });
    types.register({
      type: 'two-factor',
      icon: ShieldCheckIcon,
      description: {
        key: 'authenticatorUi.twoFactor.description',
        ns: AUTHENTICATION_NAMESPACE,
        defaultValue:
          'Asks for a one-time code after the password. Nobody has to use it: people set it up for themselves in {{link}}.',
      },
      clientPlugin: () => twoFactorClient(),
      accountSecurityPanel: () => import('./components/two-factor-panel.js'),
    });
    container.instance(clientAuthenticatorTypesToken, types);
    container.instance(
      authenticatorPlaceholdersToken,
      createAuthenticatorPlaceholderRegistry(),
    );
    // Created when the first page asks for it, once every plugin has booted and registered its types.
    container.singleton(authenticationClientToken, () => {
      const { authenticators, plugins, ...config } =
        this.app.config.get<AuthConfig>('auth') ?? {};
      const apiBaseURL =
        this.app.config.get<string>('api.baseURL') ?? resolveAppUrl('/api');
      return createAuthClient({
        baseURL: new URL(
          `${apiBaseURL.replace(/\/+$/u, '')}/auth`,
          window.location.origin,
        ).href,
        ...config,
        fetchOptions: {
          ...config.fetchOptions,
          // As the application's API client does, so an email this request causes is in the language of the page.
          onRequest: (request) => {
            request.headers.set(
              'Accept-Language',
              this.app.runtime.i18n.getLocale(),
            );
            return config.fetchOptions?.onRequest?.(request);
          },
        },
        plugins: clientAuthenticatorPlugins(types, plugins, authenticators),
      }) as unknown;
    });
  }
}

const serviceProviders: readonly ClientServiceProviderConstructor[] = [
  AuthenticationServiceProvider,
];

export default serviceProviders;
