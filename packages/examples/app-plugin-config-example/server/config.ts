import {
  defineAppConfig,
  defineConfigVariant,
  type AppConfigDefinition,
  type AppConfigFactory,
  type ConfigApplyMode,
  type ConfigValidationContext,
  type ConfigValidator,
  type NormalizedConfigVariant,
} from '@nocobase/app-server/config';

export interface ExampleLocalProviderConfig {
  readonly type: 'local';
  readonly enabled?: boolean;
  readonly prefix?: string;
}

export interface ExampleHttpProviderConfig {
  readonly type: 'http';
  readonly enabled?: boolean;
  readonly endpoint?: string;
  readonly apiKey?: string;
}

export type ExampleProviderConfig =
  ExampleLocalProviderConfig | ExampleHttpProviderConfig;

export interface ExampleConfig {
  /** Request timeout in milliseconds (100-30000). Static deployment setting; changing it requires a restart. */
  readonly timeoutMs?: number;
  /** Whether the feature is enabled. Public to the browser and live-editable at runtime. */
  readonly enabled?: boolean;
  /** Items returned per request (1-100). Public to the browser and live-editable at runtime. */
  readonly pageSize?: number;
  /** Server-only shared secret. Sealed in the store and never published to the browser. */
  readonly apiSecret?: string;
  /** Name of the default provider under `providers.*`. */
  readonly defaultProvider?: string;
  /** Named backend providers managed dynamically at runtime. */
  readonly providers?: Readonly<Record<string, ExampleProviderConfig>>;
}

export const DEFAULT_EXAMPLE_TIMEOUT_MS = 3_000;
export const DEFAULT_EXAMPLE_PAGE_SIZE = 20;

function validateHttpUrl(
  value: unknown,
  field: string,
  context: ConfigValidationContext,
): void {
  if (typeof value !== 'string' || !/^https?:\/\/\S+$/u.test(value.trim())) {
    context.error(field, 'must be an http:// or https:// URL.');
  }
}

export const localProviderVariant: NormalizedConfigVariant =
  defineConfigVariant({
    section: 'example',
    group: 'providers.*',
    variant: 'local',
    fields: {
      enabled: { type: 'boolean', writable: true },
      prefix: {
        type: 'string',
        writable: true,
        description: 'Optional key prefix used by the local provider.',
        examples: ['app_', 'demo_'],
      },
    },
  });

export const httpProviderVariant: NormalizedConfigVariant = defineConfigVariant(
  {
    section: 'example',
    group: 'providers.*',
    variant: 'http',
    fields: {
      enabled: { type: 'boolean', writable: true },
      endpoint: {
        type: 'string',
        required: true,
        writable: true,
        description: 'Remote HTTP provider endpoint URL.',
      },
      apiKey: {
        type: 'string',
        secret: true,
        writable: true,
        description: 'API key sent to the remote HTTP provider.',
      },
    },
    validate(entry, context) {
      validateHttpUrl(entry.endpoint, 'endpoint', context);
    },
  },
);

function validateExample(
  value: ExampleConfig,
  context: ConfigValidationContext,
): void {
  if (
    value.timeoutMs !== undefined &&
    (!Number.isInteger(value.timeoutMs) ||
      value.timeoutMs < 100 ||
      value.timeoutMs > 30_000)
  ) {
    context.error(
      'timeoutMs',
      'must be an integer between 100 and 30000 milliseconds.',
    );
  }
  if (value.enabled !== undefined && typeof value.enabled !== 'boolean') {
    context.error('enabled', 'must be true or false.');
  }
  if (
    value.pageSize !== undefined &&
    (!Number.isInteger(value.pageSize) ||
      value.pageSize < 1 ||
      value.pageSize > 100)
  ) {
    context.error('pageSize', 'must be an integer from 1 through 100.');
  }
  if (
    value.defaultProvider !== undefined &&
    value.defaultProvider !== '' &&
    !Object.hasOwn(value.providers ?? {}, value.defaultProvider)
  ) {
    context.error(
      'defaultProvider',
      `references unknown provider "${value.defaultProvider}".`,
    );
  }
}

/**
 * Pure server configuration factory for the `example` section.
 *
 * Registered automatically by `defineServerPlugin({ config: { example: exampleConfig } })`.
 * Applications can also import `defineExampleConfig()` in `server/config/example.ts` for full customization.
 */
export function defineExampleConfig(
  overrides: Partial<AppConfigDefinition<ExampleConfig>> = {},
): AppConfigFactory<ExampleConfig> {
  const extraValidators: readonly ConfigValidator<ExampleConfig>[] =
    overrides.validate === undefined
      ? []
      : Array.isArray(overrides.validate)
        ? (overrides.validate as readonly ConfigValidator<ExampleConfig>[])
        : [overrides.validate as ConfigValidator<ExampleConfig>];
  const baseDefaults: ExampleConfig = { providers: {} };
  const overrideDefaults = overrides.defaults;
  const resolvedDefaults: AppConfigDefinition<ExampleConfig>['defaults'] =
    overrideDefaults === undefined
      ? baseDefaults
      : typeof overrideDefaults === 'function'
        ? (runtime) => ({ ...baseDefaults, ...overrideDefaults(runtime) })
        : { ...baseDefaults, ...overrideDefaults };
  const baseApply: Readonly<Record<string, ConfigApplyMode>> = {
    '*': 'restart',
    'providers.**': 'live',
  };
  const resolvedApply: AppConfigDefinition<ExampleConfig>['apply'] =
    overrides.apply === undefined
      ? baseApply
      : typeof overrides.apply === 'string'
        ? overrides.apply
        : { ...baseApply, ...overrides.apply };
  const resolvedWritable: AppConfigDefinition<ExampleConfig>['writable'] =
    typeof overrides.writable === 'boolean'
      ? overrides.writable
      : [...new Set(['providers.*.type', ...(overrides.writable ?? [])])];

  return defineAppConfig<ExampleConfig>({
    ...overrides,
    defaults: resolvedDefaults,
    writable: resolvedWritable,
    apply: resolvedApply,
    dynamicEntries: {
      'providers.*': {
        keyPattern: '^[a-z][a-z0-9-]*$',
        reserved: ['default'],
        isolated: true,
      },
      ...overrides.dynamicEntries,
    },
    variants: {
      'providers.*': { by: 'type', fields: {} },
      ...overrides.variants,
    },
    fields: {
      timeoutMs: {
        type: 'number',
        default: DEFAULT_EXAMPLE_TIMEOUT_MS,
        apply: 'restart',
        env: { name: 'EXAMPLE_TIMEOUT_MS', integer: true },
        description:
          'Request timeout in milliseconds (100-30000). Changing it requires a restart.',
        examples: [1500, 3000, 5000],
      },
      enabled: {
        type: 'boolean',
        default: true,
        writable: true,
        apply: 'live',
        public: true,
        env: 'EXAMPLE_ENABLED',
        description: 'Enable or disable the example feature.',
      },
      pageSize: {
        type: 'number',
        default: DEFAULT_EXAMPLE_PAGE_SIZE,
        writable: true,
        apply: 'live',
        public: true,
        env: { name: 'EXAMPLE_PAGE_SIZE', integer: true },
        description: 'Maximum number of items returned per request (1-100).',
        examples: [10, 20, 50],
      },
      apiSecret: {
        type: 'string',
        secret: true,
        writable: true,
        apply: 'live',
        env: 'EXAMPLE_API_SECRET',
        description: 'Server-only shared secret sealed in the store.',
      },
      defaultProvider: {
        type: 'string',
        writable: true,
        apply: 'live',
        references: 'example.providers',
        description: 'Default provider name under example.providers.',
      },
      ...overrides.fields,
    },
    validate: [validateExample, ...extraValidators],
  });
}

export const exampleConfig: AppConfigFactory<ExampleConfig> =
  defineExampleConfig();
