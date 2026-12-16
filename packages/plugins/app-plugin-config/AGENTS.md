# Application configuration plugin

This plugin owns the database store for runtime configuration, node synchronization, migration helpers and Interface and appearance. Keep the settings page and its GET and PATCH routes at `/api/config/appearance` limited to the fields in `shared/settings.ts`. Enforce the page grant and the `read` and `manage` operations in `shared/access.ts`. Each other plugin owns its settings page, permission resource and routes. Never accept arbitrary configuration paths from HTTP clients.

The application server owns configuration precedence, `app.config.update()`, `toApiError()`, `requestRestart()`, the notifier and restart extension points (`configNotifierRegistryToken`, `configNotifierToken`, `restartOrchestratorToken`) and `summarizeConfigNodes`. Use the local `pnpm nocobase config` commands to inspect configuration and node status.

The store defaults to the application's default database connection when available. Set `config.store.type: none` or `APP_CONFIG_STORE=none` to turn it off. In a managed deployment, Main owns deployment YAML and environment variables. Follow the repository's migration, HTTP API and testing rules. Authenticate and authorize before validation. Redact sensitive values in responses and keep configuration values out of audit records, logs and notifier events.
