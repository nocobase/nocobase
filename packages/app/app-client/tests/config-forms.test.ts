import { ServiceContainer } from '@nocobase/service-provider';
import { describe, expect, it, vi } from 'vitest';

import { ClientApplication } from '../src/application.js';
import {
  configFormRegistryToken,
  defineConfigFormsProvider,
  registerConfigForms,
  type ConfigCategoryRegistration,
  type ConfigFormRegistry,
  type ConfigSectionRegistration,
  type ConfigVariantRegistration,
} from '../src/config-forms.js';
import { createAppClientConfig } from '../src/config.js';
import { defineClientPlugins } from '../src/plugins.js';
import { defineAppRuntime, resolveAppRuntime } from '../src/runtime/index.js';

const forms = {
  categories: [{ id: 'business', title: 'Business' }],
  sections: [{ section: 'mail', category: 'business' }],
  variants: [{ path: 'mail.providers', variant: 'gmail' }],
} as const;

function bindRegistry(container: ServiceContainer) {
  const categories = new Set<ConfigCategoryRegistration>();
  const sections = new Set<ConfigSectionRegistration>();
  const variants = new Set<ConfigVariantRegistration>();
  const register =
    <T>(entries: Set<T>) =>
    (entry: T) => {
      entries.add(entry);
      return () => {
        if (!entries.delete(entry)) throw new Error('Already removed');
      };
    };
  const registry: ConfigFormRegistry = {
    categories: { register: register(categories), list: () => [...categories] },
    sections: {
      register: register(sections),
      get(section) {
        const entry = [...sections].find((item) => item.section === section);
        return entry && { fields: {}, source: 'plugin', ...entry };
      },
    },
    variants: {
      register: register(variants),
      get(path, variant) {
        const entry = [...variants].find(
          (item) => item.path === path && item.variant === variant,
        );
        return entry && { fields: {}, source: 'plugin', ...entry };
      },
    },
  };
  container.instance(configFormRegistryToken, registry);
  return registry;
}

describe('registerConfigForms', () => {
  it('returns a safe cleanup without the configuration plugin', () => {
    const unregister = registerConfigForms(new ServiceContainer(), forms);
    unregister();
    unregister();
  });

  it('registers all three kinds and removes only this batch once', () => {
    const container = new ServiceContainer();
    const registry = bindRegistry(container);
    registry.sections.register({ section: 'other' });
    const unregister = registerConfigForms(container, forms);
    expect(registry.categories.list()).toEqual(forms.categories);
    expect(registry.sections.get('mail')).toMatchObject(forms.sections[0]);
    expect(registry.variants.get('mail.providers', 'gmail')).toMatchObject(
      forms.variants[0],
    );
    unregister();
    unregister();
    expect(registry.categories.list()).toEqual([]);
    expect(registry.sections.get('mail')).toBeUndefined();
    expect(registry.variants.get('mail.providers', 'gmail')).toBeUndefined();
    expect(registry.sections.get('other')).toBeDefined();
  });

  it('rolls back earlier entries if the registry rejects a variant', () => {
    const container = new ServiceContainer();
    const registry = bindRegistry(container);
    registry.variants.register = () => {
      expect(registry.categories.list()).toEqual(forms.categories);
      expect(registry.sections.get('mail')).toBeDefined();
      throw new Error('Conflicting form');
    };
    expect(() => registerConfigForms(container, forms)).toThrow(
      'Conflicting form',
    );
    expect(registry.categories.list()).toEqual([]);
    expect(registry.sections.get('mail')).toBeUndefined();
  });
});

describe('defineConfigFormsProvider', () => {
  const context = {
    packageName: '@example/plugin',
    source: 'plugin',
    options: undefined,
  } as const;

  async function createApp() {
    const runtime = await resolveAppRuntime(
      defineAppRuntime({
        packageName: '@example/app',
        createAppConfig: createAppClientConfig,
        plugins: defineClientPlugins([]),
      }),
      { rawConfig: {} },
    );
    return new ClientApplication({
      runtime,
      createRenderConfig: () => ({ routes: null }),
    });
  }

  it('skips the factory without the configuration plugin', async () => {
    const factory = vi.fn(() => forms);
    const Provider = defineConfigFormsProvider('optional', factory);
    const provider = new Provider(await createApp(), context);
    await provider.boot();
    await provider.shutdown();
    expect(factory).not.toHaveBeenCalled();
  });

  it('registers static and application-specific forms at boot and cleans up per provider', async () => {
    const app = await createApp();
    const Static = defineConfigFormsProvider('mail', forms);
    const Dynamic = defineConfigFormsProvider('extra', (client) => ({
      sections: [
        { section: 'extra', title: client.config.get('extra.title', 'Extra') },
      ],
    }));
    const mail = new Static(app, context);
    const extra = new Dynamic(app, context);
    expect(mail.name).toBe('mail');
    const registry = bindRegistry(app.container);
    app.config.mergeDefaults({ extra: { title: 'Custom' } });
    await mail.boot();
    await extra.boot();
    expect(registry.sections.get('mail')).toBeDefined();
    expect(registry.sections.get('extra')?.title).toBe('Custom');
    await mail.shutdown();
    await mail.shutdown();
    expect(registry.categories.list()).toEqual([]);
    expect(registry.sections.get('mail')).toBeUndefined();
    expect(registry.variants.get('mail.providers', 'gmail')).toBeUndefined();
    expect(registry.sections.get('extra')).toBeDefined();
    await extra.shutdown();
    expect(registry.sections.get('extra')).toBeUndefined();
  });
});
