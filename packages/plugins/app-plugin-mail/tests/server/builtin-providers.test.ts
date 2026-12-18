import { createAppPaths } from '@nocobase/app-server/config';
import { ServiceContainer } from '@nocobase/service-provider';
import { Hono } from 'hono';
import { describe, expect, it, vi } from 'vitest';

import { MailBuiltinsProvider } from '../../server/providers/mail-builtins.js';
import { ImapConnectionPool } from '../../server/adapters/imap-smtp/connection-pool.js';
import plugin from '../../server/plugin.js';
import {
  mailProviderRegistryToken,
  mailRuntimeToken,
} from '../../server/tokens.js';
import { gmailMailProviderDefinition } from '../../server/adapters/gmail/definition.js';
import { microsoftMailProviderDefinition } from '../../server/adapters/microsoft/definition.js';

describe('Mail built-in providers', () => {
  it('drains the runtime before closing pooled IMAP sessions', async () => {
    const container = new ServiceContainer();
    const events: string[] = [];
    container.instance(mailRuntimeToken, {
      close: async () => {
        await Promise.resolve();
        events.push('drained');
      },
    } as unknown as import('../../server/contracts/service.js').MailRuntimeService);
    const close = vi
      .spyOn(ImapConnectionPool.prototype, 'closeAll')
      .mockImplementation(async () => {
        events.push('pool');
      });
    try {
      await new MailBuiltinsProvider({
        container,
      } as import('@nocobase/app-server/plugins').AppPluginApplication).shutdown();
      expect(events).toEqual(['drained', 'pool']);
    } finally {
      close.mockRestore();
    }
  });
  it('registers all built-ins through the Mail plugin without configuration or external connections', async () => {
    const fetch = vi.spyOn(globalThis, 'fetch');
    const container = new ServiceContainer();
    const app = {
      appName: 'test',
      publicBasePath: '/test',
      config: { app: { name: 'test', publicBasePath: '/test' } },
      paths: createAppPaths({ rootDir: '/missing' }),
      router: new Hono(),
      container,
    };
    const providers = plugin.serviceProviders.map(
      (Provider) => new Provider(app),
    );
    try {
      for (const provider of providers) await provider.register();
      for (const provider of providers) await provider.boot();

      const registry = container.resolve(mailProviderRegistryToken);
      const [gmail, microsoft, imap] = registry.definitions();
      expect([gmail, microsoft]).toEqual([
        gmailMailProviderDefinition,
        microsoftMailProviderDefinition,
      ]);
      // IMAP is bound to Mail's database lazily, without resolving it at boot.
      expect(imap).toMatchObject({ type: 'imap-smtp', label: 'IMAP / SMTP' });
      expect(container.resolveIfCreated(mailRuntimeToken)).toBeUndefined();
      expect(fetch).not.toHaveBeenCalled();

      const custom = { ...gmailMailProviderDefinition, type: 'custom-mail' };
      registry.register(custom);
      expect(registry.definition('custom-mail')).toBe(custom);
      expect(registry.definition('gmail')).toBe(gmailMailProviderDefinition);
    } finally {
      for (const provider of providers.toReversed()) await provider.shutdown();
      fetch.mockRestore();
    }
  });
});
