import type { Application } from '@nocobase/app-server/application';
import { configStoreRegistryToken } from '@nocobase/app-server/config';
import { ServiceProvider } from '@nocobase/service-provider';

/** The settings an application saved; pass the same to the next application to restart it. */
export interface SavedSettings {
  revision: string;
  entries: Record<string, unknown>;
}

export const noSettings = (): SavedSettings => ({ revision: '1', entries: {} });

/** Stands in for the store an application saves its settings in: `config.store.type` is `memory`. */
export function memoryStoreProvider(
  saved: SavedSettings = noSettings(),
): new (app: Application) => ServiceProvider<Application> {
  return class MemoryStoreProvider extends ServiceProvider<Application> {
    public readonly name = 'memory-config-store';

    public override register(): void {
      this.app.container.resolve(configStoreRegistryToken).register(
        'memory',
        () =>
          ({
            name: 'memory',
            shared: true,
            supportsSecrets: true,
            read: () => Promise.resolve({ ...saved }),
            write: (
              changes: readonly { op: string; path: string; value?: unknown }[],
            ) => {
              const entries = { ...saved.entries };
              for (const { op, path, value } of changes)
                if (op === 'set') entries[path] = value;
                else delete entries[path];
              saved.revision = String(Number(saved.revision) + 1);
              saved.entries = entries;
              return Promise.resolve({ ...saved });
            },
          }) as never,
      );
    }
  };
}
