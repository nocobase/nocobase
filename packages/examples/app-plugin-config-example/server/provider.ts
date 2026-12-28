import { authorizationToken } from '@nocobase/app-plugin-authorization';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  createServiceToken,
  ServiceProvider,
  type ServiceToken,
} from '@nocobase/service-provider';

import { EXAMPLE_RESOURCES } from '../shared/access.js';
import {
  DEFAULT_EXAMPLE_PAGE_SIZE,
  DEFAULT_EXAMPLE_TIMEOUT_MS,
  type ExampleConfig,
} from './config.js';

export interface ExamplePreviewItem {
  readonly id: string;
  readonly category: string;
  readonly title: string;
  readonly summary: string;
}

export interface ExamplePreviewResult {
  readonly query: string;
  readonly enabled: boolean;
  readonly pageSize: number;
  readonly timeoutMs: number;
  readonly provider: string;
  readonly totalMatched: number;
  readonly items: readonly ExamplePreviewItem[];
}

export interface ExampleRuntimeSnapshot {
  readonly enabled: boolean;
  readonly pageSize: number;
  readonly timeoutMs: number;
  readonly defaultProvider?: string;
  readonly hasApiSecret: boolean;
  readonly activeProviders: readonly string[];
}

const SAMPLE_ITEMS: readonly ExamplePreviewItem[] = [
  {
    id: 'ITEM-101',
    category: 'alpha',
    title: 'Standard configuration record',
    summary: 'Demonstrates defaults, file overrides, and environment layers.',
  },
  {
    id: 'ITEM-102',
    category: 'alpha',
    title: 'Live runtime settings item',
    summary: 'Updates immediately with read-on-use without subscribing.',
  },
  {
    id: 'ITEM-103',
    category: 'beta',
    title: 'Sealed server secret item',
    summary: 'Stored encrypted in the config store and redacted in API output.',
  },
  {
    id: 'ITEM-104',
    category: 'beta',
    title: 'Named provider routing item',
    summary: 'Selects active local or HTTP providers under example.providers.',
  },
  {
    id: 'ITEM-105',
    category: 'gamma',
    title: 'Client formatting hook item',
    summary: 'Customized in client/config/example.ts via formatTitle.',
  },
  {
    id: 'ITEM-106',
    category: 'gamma',
    title: 'Configuration store migration item',
    summary: 'Renames and seeds keys in configEntries without custom tables.',
  },
];

/**
 * Reads live configuration on every call (`liveMode: 'read-on-use'`, the default),
 * so runtime updates take effect immediately with zero subscription boilerplate.
 */
export class ExampleService {
  public constructor(private readonly readConfig: () => ExampleConfig) {}

  public snapshot(): ExampleRuntimeSnapshot {
    const current = this.readConfig();
    const activeProviders = Object.entries(current.providers ?? {})
      .filter(([, provider]) => {
        if (provider.enabled === false) return false;
        return provider.type === 'local' ? true : Boolean(provider.endpoint);
      })
      .map(([name]) => name)
      .sort();
    return {
      enabled: current.enabled ?? true,
      pageSize: current.pageSize ?? DEFAULT_EXAMPLE_PAGE_SIZE,
      timeoutMs: current.timeoutMs ?? DEFAULT_EXAMPLE_TIMEOUT_MS,
      ...(current.defaultProvider === undefined ||
      current.defaultProvider === ''
        ? {}
        : { defaultProvider: current.defaultProvider }),
      hasApiSecret: Boolean(current.apiSecret?.trim()),
      activeProviders,
    };
  }

  public previewItems(rawQuery: string): ExamplePreviewResult {
    const state = this.snapshot();
    const query = rawQuery.trim();
    const provider =
      state.defaultProvider &&
      state.activeProviders.includes(state.defaultProvider)
        ? state.defaultProvider
        : (state.activeProviders[0] ?? 'in-memory');

    if (!state.enabled) {
      return {
        query,
        enabled: false,
        pageSize: state.pageSize,
        timeoutMs: state.timeoutMs,
        provider,
        totalMatched: 0,
        items: [],
      };
    }

    const needle = query.toLowerCase();
    const matched = needle
      ? SAMPLE_ITEMS.filter(
          (item) =>
            item.id.toLowerCase().includes(needle) ||
            item.category.toLowerCase().includes(needle) ||
            item.title.toLowerCase().includes(needle) ||
            item.summary.toLowerCase().includes(needle),
        )
      : SAMPLE_ITEMS;

    return {
      query,
      enabled: true,
      pageSize: state.pageSize,
      timeoutMs: state.timeoutMs,
      provider,
      totalMatched: matched.length,
      items: matched.slice(0, state.pageSize),
    };
  }
}

export const exampleServiceToken: ServiceToken<ExampleService> =
  createServiceToken<ExampleService>(
    '@nocobase/app-plugin-config-example:example-service',
  );

export class ExampleServiceProvider extends ServiceProvider<AppPluginApplication> {
  public static readonly requiredConfigSections: readonly string[] = [
    'example',
  ];

  public readonly name = '@nocobase/app-plugin-config-example/server';

  public override register(): void {
    this.app.container.singleton(
      exampleServiceToken,
      () =>
        new ExampleService(
          () => this.app.config.get<ExampleConfig>('example') ?? {},
        ),
    );
  }

  public override async boot(): Promise<void> {
    if (this.app.container.has(authorizationToken)) {
      const authz = this.app.container.resolve(authorizationToken);
      for (const resource of EXAMPLE_RESOURCES) {
        authz.resources.define(resource);
      }
    }
  }
}
