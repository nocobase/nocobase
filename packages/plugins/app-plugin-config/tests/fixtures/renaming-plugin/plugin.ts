import {
  defineServerPlugin,
  type AppServerPlugin,
} from '@nocobase/app-server/plugins';

/** A plugin that renamed writable fields of the `feature` section and moves their stored values in a migration. */
const renamingPlugin: AppServerPlugin = defineServerPlugin({
  baseDir: import.meta.dirname,
  packageName: '@nocobase/test-config-renaming-plugin',
  database: {
    migrations: './database/migrations',
  },
});

export default renamingPlugin;
