import { defineAppConfig, type AppConfigFactory } from '@nocobase/app-client';

export interface ExampleClientItem {
  readonly id: string;
  readonly category: string;
  readonly title: string;
  readonly summary: string;
}

export interface ExampleClientConfig {
  /** Prefix displayed alongside formatted titles. Overridable via `client.example.labelPrefix`. */
  readonly labelPrefix?: string;
  /** Minimum characters required before running a preview query. Overridable via `client.example.minQueryLength`. */
  readonly minQueryLength?: number;
  /**
   * Code-level hook customizable in `client/config/example.ts`.
   * Formats how each item title renders in the UI.
   */
  readonly formatTitle?: (item: ExampleClientItem) => string;
}

declare module '@nocobase/app-client' {
  interface ClientAppConfig {
    example: ExampleClientConfig;
  }
}

export const DEFAULT_EXAMPLE_LABEL_PREFIX = 'Example';
export const DEFAULT_EXAMPLE_MIN_QUERY_LENGTH = 2;

export function defaultFormatTitle(item: ExampleClientItem): string {
  return item.title.trim();
}

export const defaultExampleClientConfig: AppConfigFactory<ExampleClientConfig> =
  defineAppConfig<ExampleClientConfig>(() => ({
    labelPrefix: DEFAULT_EXAMPLE_LABEL_PREFIX,
    minQueryLength: DEFAULT_EXAMPLE_MIN_QUERY_LENGTH,
    formatTitle: defaultFormatTitle,
  }));

/**
 * Client-side configuration factory for optional host overrides in `client/config/example.ts`.
 */
export function defineExampleClientConfig(
  factory: AppConfigFactory<ExampleClientConfig> = defaultExampleClientConfig,
): AppConfigFactory<ExampleClientConfig> {
  return defineAppConfig(factory);
}
