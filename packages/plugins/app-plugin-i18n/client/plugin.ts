import {
  defineClientPlugin,
  type AppClientPluginFactory,
} from '@nocobase/app-client/plugins';

export interface I18nClientOptions {
  readonly placeholder?: never;
}

// The plugin's controls take their wording from the application, so it has no translations of its own.
const i18n: AppClientPluginFactory<I18nClientOptions> = defineClientPlugin({
  packageName: '@nocobase/app-plugin-i18n',
});

export default i18n;
