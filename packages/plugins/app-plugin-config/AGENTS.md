# Application configuration store plugin

This server plugin owns the database store for runtime configuration values. The application server owns configuration precedence and update semantics. HTTP operations and settings pages are planned separately.

The application's default connection owns the tables. Follow the repository's migration and testing rules. Without this plugin, an application selecting the database store runs with runtime writes disabled. In a managed deployment, Main owns deployment YAML and environment variables. This plugin owns the application's stored overrides.
