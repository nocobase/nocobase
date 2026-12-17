import {
  type MailListProvidersOptions,
  type MailProviderView,
} from '../../shared/mail.js';
import { type DefaultMailServiceDependencies } from './dependencies.js';

export class MailProvidersService {
  public constructor(
    private readonly dependencies: Pick<
      DefaultMailServiceDependencies,
      'registry' | 'listProviderConfigs'
    >,
  ) {}

  public listProviders(
    options: MailListProvidersOptions = {},
  ): Promise<readonly MailProviderView[]> {
    const registry = this.dependencies.registry;
    const listConfigs = this.dependencies.listProviderConfigs;
    if (!registry || !listConfigs) return Promise.resolve([]);
    return Promise.resolve().then(() => {
      const configuredTypes = new Set<string>();
      const providers = listConfigs().flatMap((config) => {
        configuredTypes.add(config.type);
        const definition = registry.definition(config.type);
        const disabled = config.enabled === false;
        if (!definition || (disabled && !options.includeDisabled)) return [];
        try {
          return [
            {
              type: definition.type,
              name: config.name,
              ...(typeof config.title === 'string' && config.title.trim()
                ? { title: config.title.trim() }
                : {}),
              label: definition.label,
              capabilities: definition.capabilities,
              ...(definition.connection
                ? { connection: 'credentials' as const }
                : definition.authorization
                  ? { connection: 'oauth' as const }
                  : {}),
              configured: true,
              ...(disabled ? { enabled: false } : {}),
            },
          ];
        } catch {
          return [];
        }
      });
      for (const definition of registry.definitions()) {
        if (configuredTypes.has(definition.type)) continue;
        providers.push({
          type: definition.type,
          name: definition.type,
          label: definition.label,
          capabilities: definition.capabilities,
          ...(definition.connection
            ? { connection: 'credentials' as const }
            : definition.authorization
              ? { connection: 'oauth' as const }
              : {}),
          configured: false,
        });
      }
      return providers;
    });
  }
}
