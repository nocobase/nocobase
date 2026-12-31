import type { ClientApplication } from '@nocobase/app-client';
import type { ClientServiceProviderConstructor } from '@nocobase/app-client/plugins';
import {
  createServiceToken,
  ServiceProvider,
  type ServiceToken,
} from '@nocobase/service-provider';

import {
  DEFAULT_EXAMPLE_LABEL_PREFIX,
  DEFAULT_EXAMPLE_MIN_QUERY_LENGTH,
  defaultFormatTitle,
  type ExampleClientItem,
} from './config.js';
import { readExamplePublic } from './public-config.js';

export interface ExampleClientSettings {
  readonly enabled: boolean;
  readonly pageSize: number;
  readonly labelPrefix: string;
  readonly minQueryLength: number;
  readonly hasCustomFormatter: boolean;
  canRunQuery(query: string): boolean;
  formatTitle(item: ExampleClientItem): string;
}

export const exampleClientSettingsToken: ServiceToken<ExampleClientSettings> =
  createServiceToken<ExampleClientSettings>(
    '@nocobase/app-plugin-config-example:client-settings',
  );

/**
 * Reads type-safe client configuration via `ClientAppConfig` (`app.config.get('example')`) and
 * server-published public configuration (`app.config.public.get(...)`).
 */
export class ExampleClientServiceProvider extends ServiceProvider<ClientApplication> {
  public readonly name = '@nocobase/app-plugin-config-example/client';

  public override register(): void {
    this.app.container.singleton(exampleClientSettingsToken, () => {
      const clientConfig = this.app.config.get('example') ?? {};
      const publicConfig = readExamplePublic(this.app);
      const format = clientConfig.formatTitle ?? defaultFormatTitle;
      const labelPrefix =
        clientConfig.labelPrefix ?? DEFAULT_EXAMPLE_LABEL_PREFIX;
      const minQueryLength =
        clientConfig.minQueryLength ?? DEFAULT_EXAMPLE_MIN_QUERY_LENGTH;

      return {
        enabled: publicConfig.enabled,
        pageSize: publicConfig.pageSize,
        labelPrefix,
        minQueryLength,
        hasCustomFormatter: format !== defaultFormatTitle,
        canRunQuery(query: string): boolean {
          return query.trim().length >= minQueryLength;
        },
        formatTitle(item: ExampleClientItem): string {
          return format(item);
        },
      };
    });
  }
}

const serviceProviders: readonly ClientServiceProviderConstructor[] = [
  ExampleClientServiceProvider,
];

export default serviceProviders;
