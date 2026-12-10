import {
  type MailListProvidersOptions,
  type MailProviderView,
} from '../../shared/mail.js';
import { isMailProviderEnabled } from '../config.js';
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
        const enabled = isMailProviderEnabled(config);
        // A switched-off entry is as good as absent, unless the overview asks for it: its type is then still to set up.
        if (!enabled && !options.includeDisabled) return [];
        configuredTypes.add(config.type);
        const definition = registry.definition(config.type);
        if (!definition) return [];
        try {
          return [
            {
              type: definition.type,
              name: config.name,
              label: definition.label,
              capabilities: definition.capabilities,
              ...(definition.connection
                ? { connection: 'credentials' as const }
                : definition.authorization
                  ? { connection: 'oauth' as const }
                  : {}),
              configured: true,
              ...(options.includeDisabled ? { enabled } : {}),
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
