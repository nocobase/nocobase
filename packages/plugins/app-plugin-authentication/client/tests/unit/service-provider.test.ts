import type { ClientApplication } from '@nocobase/app-client';
import { ServiceContainer } from '@nocobase/service-provider';
import { usernameClient } from 'better-auth/client/plugins';
import { describe, expect, it, vi } from 'vitest';
import type { AuthConfig } from '../../auth-client.js';
import type { ClientAuthenticatorType } from '../../authenticators.js';
import { AuthenticationServiceProvider } from '../../service-provider.js';
import {
  authenticationClientSettingsToken,
  authenticationClientToken,
  authenticatorPlaceholdersToken,
  clientAuthenticatorTypesToken,
} from '../../tokens.js';

const createAuthClient = vi.hoisted(() =>
  vi.fn((options: { plugins?: { id: string }[] }) => ({ options })),
);
vi.mock('../../auth-client.js', () => ({ createAuthClient }));

/** Registers the plugin in an application whose `client/config/auth.ts` is `auth`. */
function register(auth?: AuthConfig, options?: Record<string, unknown>) {
  createAuthClient.mockClear();
  const container = new ServiceContainer();
  const app = {
    config: {
      get: (key: string) =>
        key === 'api.baseURL' ? 'https://example.com/main/api/' : auth,
    },
    container,
    runtime: { i18n: { getLocale: () => 'ja-JP' } },
  } as unknown as ClientApplication;
  new AuthenticationServiceProvider(app, {
    packageName: '@nocobase/app-plugin-authentication',
    source: 'plugin',
    ...(options ? { options } : {}),
  }).register();
  const types = container.resolve(clientAuthenticatorTypesToken);
  const client = () => {
    container.resolve(authenticationClientToken);
    return createAuthClient.mock.lastCall![0];
  };
  const pluginIds = () => client().plugins?.map(({ id }) => id);
  return { container, types, client, pluginIds };
}

const example = (
  clientPlugin?: ClientAuthenticatorType['clientPlugin'],
): ClientAuthenticatorType => ({
  type: 'example',
  clientPlugin: clientPlugin ?? (() => ({ id: 'example' })),
});

describe('AuthenticationServiceProvider', () => {
  it('offers no type to activate until one is registered', () => {
    const placeholders = register().container.resolve(
      authenticatorPlaceholdersToken,
    );
    expect(placeholders.list()).toEqual([]);
    const placeholder = {
      type: 'example',
      title: 'Example',
      activationPrompt: 'Activate Example.',
    };
    const remove = placeholders.register(placeholder);
    expect(() => placeholders.register(placeholder)).toThrow('"example"');
    remove();
    expect(placeholders.list()).toEqual([]);
  });

  it('creates one client, with the types registered until a page first asks for it', () => {
    const { container, types, client, pluginIds } = register();
    expect(createAuthClient).not.toHaveBeenCalled();
    // Another plugin boots after this one; the order of the plugins does not matter.
    types.register(example());
    expect(client()).toMatchObject({
      baseURL: 'https://example.com/main/api/auth',
    });
    expect(pluginIds()).toEqual([
      'username',
      'device-authorization',
      'two-factor',
      'example',
    ]);
    expect(container.resolve(authenticationClientToken)).toBe(
      container.resolve(authenticationClientToken),
    );
    expect(createAuthClient).toHaveBeenCalledTimes(1);
  });

  it('prefers the plugins the application lists and leaves out the types it turns off', () => {
    const own = usernameClient();
    const clientPlugin = vi.fn(() => ({ id: 'example' }));
    const onRequest = vi.fn();
    const { types, client, pluginIds } = register({
      plugins: [own],
      authenticators: {
        device: { type: 'device-authorization', enabled: false },
        mine: { type: 'example', redirectPath: '/verify' },
      },
      fetchOptions: { timeout: 1, onRequest },
    });
    types.register(example(clientPlugin));
    expect(client()).toMatchObject({ fetchOptions: { timeout: 1 } });
    expect(client()).not.toHaveProperty('authenticators');
    // Requests carry the language of the page, and the application's own hook still runs.
    const { fetchOptions } = client() as AuthConfig;
    const request = { headers: new Headers() };
    void fetchOptions?.onRequest?.(request as never);
    expect(request.headers.get('accept-language')).toBe('ja-JP');
    expect(onRequest).toHaveBeenCalledWith(request);
    expect(pluginIds()).toEqual(['username', 'two-factor', 'example']);
    expect(client().plugins?.[0]).toBe(own);
    expect(clientPlugin).toHaveBeenCalledWith({
      type: 'example',
      redirectPath: '/verify',
    });
  });

  it('refuses a type registered twice and leaves out one that was removed', () => {
    const { types, pluginIds } = register();
    const remove = types.register(example());
    expect(() => types.register(example())).toThrow('already registered');
    remove();
    expect(types.get('example')).toBeUndefined();
    types.register({ type: 'plain' });
    types.register(example(() => null));
    expect(pluginIds()).toEqual([
      'username',
      'device-authorization',
      'two-factor',
    ]);
  });

  it.each([
    [undefined, {}],
    [
      { signInButtons: [], signInMethods: [] },
      { signInButtons: [], signInMethods: [] },
    ],
    [{ signInMethods: ['ldap'] }, { signInMethods: ['ldap'] }],
    [
      { signInButtons: ['github'], signInMethods: ['ldap', 'platform-sso'] },
      { signInButtons: ['github'], signInMethods: ['ldap', 'platform-sso'] },
    ],
  ])(
    'tells the settings pages what authentication(%j) declares',
    (options, expected) => {
      // Left out stays absent, which keeps the earlier reporting; an empty list is a declaration.
      expect(
        register(undefined, options).container.resolve(
          authenticationClientSettingsToken,
        ),
      ).toStrictEqual(expected);
    },
  );
});
