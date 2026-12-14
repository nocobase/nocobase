import { renderWithApp } from '@nocobase/app-testing/client';
import {
  configFormRegistryToken,
  type ConfigFormRegistry,
  type ConfigItemView,
  type ConfigNamedEntryGroupView,
  type ConfigSectionComponentProps,
  type ConfigSectionRegistration,
  type ConfigVariantRegistration,
} from '@nocobase/app-client/config';
import { ServiceContainer } from '@nocobase/service-provider';
import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import MailConfigSection from '../../client/features/config/mail-config-section.js';
import {
  registerMailConfigForms,
  summarizeMailProvider,
} from '../../client/features/config/register.js';
import {
  resolveCallbackOrigin,
  resolveCallbackUrl,
} from '../../client/features/config/callback-url.js';
import locales from '../../client/locales/index.js';
import {
  resolveMailOAuthCallbackUrl,
  resolveMailOAuthOrigin,
} from '../../server/config.js';
import { MAIL_PLUGIN_NS } from '../../client/namespace.js';

function recordingRegistry() {
  const sections: ConfigSectionRegistration[] = [];
  const variants: ConfigVariantRegistration[] = [];
  const registry: ConfigFormRegistry = {
    categories: { register: () => () => undefined, list: () => [] },
    sections: {
      register: (entry) => (sections.push(entry), () => undefined),
      get: () => undefined,
    },
    variants: {
      register: (entry) => (variants.push(entry), () => undefined),
      get: () => undefined,
    },
  };
  return { registry, sections, variants };
}

describe('Mail in Application configuration', () => {
  it('registers nothing, without failing, when the configuration plugin is not installed', () => {
    const container = new ServiceContainer();
    expect(() => registerMailConfigForms(container)()).not.toThrow();
  });

  it('registers the section under Business with a lazily loaded panel and the three Provider types', async () => {
    const { registry, sections, variants } = recordingRegistry();
    const container = new ServiceContainer();
    container.instance(configFormRegistryToken, registry);
    registerMailConfigForms(container);
    expect(sections).toEqual([
      expect.objectContaining({ section: 'mail', category: 'business' }),
    ]);
    expect(sections[0]!.component).toBeUndefined();
    expect(typeof (await sections[0]!.lazy!()).default).toBe('function');
    expect(
      variants.map(({ path, variant, hint }) => [path, variant, !!hint]),
    ).toEqual([
      ['mail.providers', 'gmail', true],
      ['mail.providers', 'microsoft', true],
      ['mail.providers', 'imap-smtp', true],
    ]);
  });

  it('summarizes a Provider without its secrets', () => {
    const summary = (variant: string, values: Record<string, unknown>) =>
      summarizeMailProvider({
        path: 'mail.providers.x',
        name: 'x',
        variant,
        values,
      });
    expect(
      summary('imap-smtp', {
        'imap.host': 'imap.example.com',
        'imap.port': 993,
        'smtp.host': 'smtp.example.com',
        password: '[redacted]',
      }),
    ).toBe('IMAP imap.example.com:993 · SMTP smtp.example.com');
    expect(
      summary('microsoft', { clientId: 'abc', clientSecret: '[redacted]' }),
    ).toBe('Client ID abc · Tenant common');
    expect(summary('gmail', { clientSecret: '[redacted]' })).toBeUndefined();
  });

  it('puts the OAuth redirect URL to copy above the Providers card and the other settings', async () => {
    const providers = {
      path: 'mail.providers',
      section: 'mail',
    } as ConfigNamedEntryGroupView;
    const items = [
      { path: 'mail.oauthCallbackUrl', value: '/mail/oauth/callback' },
      { path: 'mail.syncBatchSize', value: 100 },
    ] as ConfigItemView[];
    const props = {
      section: 'mail',
      items,
      allItems: items,
      namedEntries: [providers],
      ui: {
        NamedEntriesCard: ({ group }) => <p>{`card ${group.path}`}</p>,
        ItemList: ({ items: rows }) => (
          <p>{`rows ${rows.map((row) => row.path).join(',')}`}</p>
        ),
      },
    } as ConfigSectionComponentProps;
    await renderWithApp(<MailConfigSection {...props} />, {
      namespace: MAIL_PLUGIN_NS,
      namespaces: { [MAIL_PLUGIN_NS]: locales },
    });
    expect(screen.getByText('OAuth redirect URL')).toBeVisible();
    expect(
      screen.getByText(`${window.location.origin}/mail/oauth/callback`),
    ).toBeVisible();
    expect(screen.getByRole('button', { name: /Copy/ })).toBeVisible();
    expect(screen.getByText('card mail.providers')).toBeVisible();
    expect(
      screen.getByText('rows mail.oauthCallbackUrl,mail.syncBatchSize'),
    ).toBeVisible();
  });

  it.each([
    [
      'the browser origin at the root',
      undefined,
      'http://localhost:3000',
      '',
      undefined,
    ],
    [
      'the public origin under a base path',
      'https://apps.example.com',
      'http://localhost:3000',
      '/main',
      undefined,
    ],
    [
      'a loopback alias of the browser origin',
      'http://127.0.0.1:13000',
      'http://localhost:13000',
      '/main',
      '/mail/oauth/callback?x=1',
    ],
    [
      'an absolute callback',
      'https://apps.example.com',
      'http://localhost:3000',
      '/main',
      'https://auth.example.com/main/mail/oauth/callback',
    ],
    [
      'an absolute callback written with one slash',
      'https://apps.example.com',
      'http://localhost:3000',
      '/main',
      'https:/example.com/main/cb',
    ],
  ])(
    'copies the redirect URL the server registers, for %s',
    (_, publicOrigin, browserOrigin, basePath, configured) => {
      const server = resolveMailOAuthCallbackUrl(
        configured,
        resolveMailOAuthOrigin(publicOrigin, browserOrigin),
        basePath,
      );
      expect(
        resolveCallbackUrl(
          configured,
          resolveCallbackOrigin(publicOrigin, browserOrigin),
          basePath,
          browserOrigin,
        ),
      ).toBe(server);
    },
  );

  it.each([
    [
      'a public origin without a scheme',
      'example.com',
      undefined,
      'http://localhost:3000/main/mail/oauth/callback',
    ],
    [
      'an absolute callback without a host',
      'https://apps.example.com',
      'https://',
      'https://',
    ],
    ...['https:/', 'http:/', '//', '//evil.example.com/cb', '/cb#x'].map(
      (value) => [
        `the refused ${value}`,
        'https://apps.example.com',
        value,
        value,
      ],
    ),
  ])(
    'shows a redirect URL instead of failing, for %s',
    (_, publicOrigin, configured, expected) => {
      const browserOrigin = 'http://localhost:3000';
      expect(
        resolveCallbackUrl(
          configured,
          resolveCallbackOrigin(publicOrigin, browserOrigin),
          '/main',
          browserOrigin,
        ),
      ).toBe(expected);
    },
  );

  it('renders a callback the server would refuse as it is', async () => {
    const props = {
      section: 'mail',
      items: [{ path: 'mail.oauthCallbackUrl', value: 'http:/' }],
      allItems: [
        { path: 'app.publicOrigin', value: 'https://apps.example.com' },
      ] as ConfigItemView[],
      namedEntries: [],
      ui: { NamedEntriesCard: () => null, ItemList: () => null },
    } as unknown as ConfigSectionComponentProps;
    await renderWithApp(<MailConfigSection {...props} />, {
      namespace: MAIL_PLUGIN_NS,
      namespaces: { [MAIL_PLUGIN_NS]: locales },
    });
    expect(screen.getByText('http:/')).toBeVisible();
  });

  it('copies the callback on the public origin the application sets', async () => {
    const props = {
      section: 'mail',
      items: [] as ConfigItemView[],
      allItems: [
        { path: 'app.publicOrigin', value: 'https://apps.example.com' },
      ] as ConfigItemView[],
      namedEntries: [],
      ui: { NamedEntriesCard: () => null, ItemList: () => null },
    } as unknown as ConfigSectionComponentProps;
    await renderWithApp(<MailConfigSection {...props} />, {
      namespace: MAIL_PLUGIN_NS,
      namespaces: { [MAIL_PLUGIN_NS]: locales },
    });
    expect(
      screen.getByText('https://apps.example.com/mail/oauth/callback'),
    ).toBeVisible();
  });
});
