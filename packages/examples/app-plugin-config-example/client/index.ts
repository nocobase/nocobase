export { default } from './plugin.js';
export {
  DEFAULT_EXAMPLE_LABEL_PREFIX,
  DEFAULT_EXAMPLE_MIN_QUERY_LENGTH,
  defaultExampleClientConfig,
  defaultFormatTitle,
  defineExampleClientConfig,
  type ExampleClientConfig,
  type ExampleClientItem,
} from './config.js';
export { readExamplePublic, type ExamplePublicView } from './public-config.js';
export {
  ExampleClientServiceProvider,
  exampleClientSettingsToken,
  type ExampleClientSettings,
} from './service-provider.js';
