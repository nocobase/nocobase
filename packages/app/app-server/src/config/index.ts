export {
  AppConfig,
  AppConfigRevisionConflictError,
  configItemActions,
  resolveDefaultAppConfigFile,
} from './app-config.js';
export {
  envBoolean,
  envInteger,
  envNumber,
  envString,
  envStrings,
  isSecretPath,
  type EnvironmentMapping,
  type EnvironmentMetadata,
  type EnvironmentValueGenerator,
} from '@nocobase/config/providers/env';
export {
  buildVariablesManifest,
  isExamplePlaceholder,
  KNOWN_EXAMPLE_PLACEHOLDERS,
  requiredOf,
  type BuildVariablesManifestOptions,
  type VariablesManifest,
  type VariablesManifestEntry,
} from './variables.js';
export {
  defineAppConfig,
  isVisibleConfigLeaf,
  defaultAppConfigs,
  type AppConfigDefinition,
  type AppConfigFactory,
  type AppConfigField,
  type AppConfigFieldEnv,
  type AppConfigFieldEnvOptions,
  type AppConfigRules,
  type AppConfigRuleInput,
  type AppIdentityConfig,
  type ConfigIssueOptions,
  type ConfigValidationContext,
  type ConfigValidator,
} from './define-app-config.js';
export {
  AppConfigInvalidError,
  findAppConfigInvalid,
  formatConfigIssues,
  type ConfigIssue,
} from './validation.js';
export type * from './app-config-types.js';
export type * from './named-entries.js';
export * from './config-references.js';
export * from './config-variants.js';
export * from './context.js';
export * from './not-configured.js';
export * from './placeholder-secret.js';
export * from './paths.js';
export {
  RUNTIME_ENVIRONMENT_VARIABLES,
  type RuntimeEnvironmentVariable,
} from './runtime-environment.js';
export type * from './types.js';

export { resolveChannelType } from './channel-type.js';

export {
  scopedVariantOf,
  type ScopedVariantMatch,
  dynamicEntryOf,
  type DynamicEntry,
  type ConfigDynamicEntryRule,
  isSecret,
  matchApply,
  matchesConfigPath,
  readonlyReason,
  variantOf,
  type ConfigApplyMode,
  type ConfigApplyPolicy,
  type ConfigLiveMode,
  type ConfigReadonlyContext,
  type ConfigReadonlyReason,
  type ConfigRuleDeclarations,
  type ConfigRules,
  type ConfigVariantMatch,
  type ConfigVariantRule,
} from './config-rules.js';
export {
  buildConfigManifest,
  type ConfigManifest,
  type ConfigManifestSection,
  type ConfigManifestPath,
} from './config-manifest.js';
export * from './sync.js';
export {
  ConfigRestartError,
  type ConfigRestartRequest,
  type ConfigRestartResult,
} from './restart.js';
export { isCredentialProperty, redactConnection } from './credentials.js';
export { ConfigNotifierProvider } from './notifier-provider.js';
export {
  ConfigStoreProvider,
  type ResolvedConfigStore,
} from './store-provider.js';
export {
  configStoreRegistryToken,
  configStoreToken,
  createConfigStoreRegistry,
  defineConfigStoreSettings,
  resolveConfigStoreType,
  type AppConfigStoreSettings,
  type ConfigStoreFactory,
  type ConfigStoreFactoryContext,
  type ConfigStoreRegistrationOptions,
  type ConfigStoreRegistry,
} from './store-config.js';
export { configStoreHints, type ConfigStoreHints } from './store-hints.js';
export * from './named-entry-ops.js';
export * from './section-settings.js';
