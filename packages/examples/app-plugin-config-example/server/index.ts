export { default } from './plugin.js';
export {
  DEFAULT_EXAMPLE_PAGE_SIZE,
  DEFAULT_EXAMPLE_TIMEOUT_MS,
  defineExampleConfig,
  exampleConfig,
  httpProviderVariant,
  localProviderVariant,
  type ExampleConfig,
  type ExampleHttpProviderConfig,
  type ExampleLocalProviderConfig,
  type ExampleProviderConfig,
} from './config.js';
export {
  ExampleService,
  ExampleServiceProvider,
  exampleServiceToken,
  type ExamplePreviewItem,
  type ExamplePreviewResult,
  type ExampleRuntimeSnapshot,
} from './provider.js';
export {
  settingsRoutes,
  type ExamplePreviewResponse,
  type ExampleProviderView,
  type ExampleSettingsView,
} from './routes.js';
export {
  EXAMPLE_PACKAGE,
  EXAMPLE_RESOURCE_ID,
  EXAMPLE_RESOURCES,
  EXAMPLE_SETTINGS_PAGE_ID,
  exampleAccess,
  exampleSettingsPageAccess,
  type ExampleAction,
} from '../shared/access.js';
