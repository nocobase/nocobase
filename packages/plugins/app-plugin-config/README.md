# NocoBase application configuration store

Register `@nocobase/app-plugin-config/server` in your server plugin list to persist runtime overrides in the application's default database. The Default template already registers it. The runtime configuration store is off by default: set `config.store.type: database` in `config.yml` or `APP_CONFIG_STORE=database` to use this plugin. Its migrations create the store tables either way. Apply pending migrations before starting an application that manages migrations separately. Without this plugin, the database store selection falls back to disabled writes.

This plugin provides the server-side store. Configuration HTTP operations and a settings page are separate features. In managed deployments, Main owns deployment YAML and environment variables, and the plugin stores application-owned overrides. Sensitive values require the application's secrets keys and are included in secrets key rotation.

A downgrade leaves stored overrides in the database. Upgrading to an application with the store enabled makes those overrides eligible again. Use `nocobase config get` to inspect provenance and `app.config.update()` with `unset` to remove an override.
