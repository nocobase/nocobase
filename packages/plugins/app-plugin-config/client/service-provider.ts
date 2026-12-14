import type { ClientApplication } from '@nocobase/app-client';
import {
  configFormRegistryToken,
  type ConfigCategoryRegistration,
  type ConfigSectionRegistration,
  type ConfigVariantRegistration,
} from '@nocobase/app-client/config';
import type {
  ClientServiceProviderConstructor,
  ClientServiceProviderContext,
} from '@nocobase/app-client/plugins';
import { ServiceProvider } from '@nocobase/service-provider';

import { registerBuiltinForms } from './lib/builtin.js';
import { createConfigFormRegistry } from './lib/registry.js';

/** What an application passes to `config()` in its `client/plugins.ts`, registered with `source: 'app'`. */
export interface ConfigClientOptions {
  readonly categories?: readonly ConfigCategoryRegistration[];
  readonly sections?: readonly ConfigSectionRegistration[];
  readonly variants?: readonly ConfigVariantRegistration[];
}

/**
 * Binds the configuration form registry, with this plugin's own registrations and the application's from the plugin
 * options. Other plugins register theirs in `boot()` after checking `container.has()`: in `register()` the token is bound
 * only when this plugin is listed before theirs.
 */
export class ConfigFormsServiceProvider extends ServiceProvider<ClientApplication> {
  public readonly name: string = '@nocobase/app-plugin-config/client';
  private readonly options: ConfigClientOptions;

  public constructor(
    app: ClientApplication,
    context: ClientServiceProviderContext<ConfigClientOptions>,
  ) {
    super(app);
    this.options = context.options ?? {};
  }

  public override register(): void {
    const { categories = [], sections = [], variants = [] } = this.options;
    this.app.container.singleton(configFormRegistryToken, () => {
      const registry = createConfigFormRegistry();
      registerBuiltinForms(registry);
      for (const category of categories)
        registry.categories.register({ ...category, source: 'app' });
      for (const section of sections)
        registry.sections.register({ ...section, source: 'app' });
      for (const variant of variants)
        registry.variants.register({ ...variant, source: 'app' });
      return registry;
    });
  }
}

const serviceProviders: readonly ClientServiceProviderConstructor<ConfigClientOptions>[] =
  [ConfigFormsServiceProvider];

export default serviceProviders;
