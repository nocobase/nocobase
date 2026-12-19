---
'@nocobase/app-plugin-api-keys': minor
'@nocobase/app-plugin-config': minor
'@nocobase/app-template-default': minor
'@nocobase/app-skills': patch
---

API key rules now live in the application configuration as `apiKeys.allowSameAsMe`, `apiKeys.personalMaxDays`, `apiKeys.personalDefaultDays` and `apiKeys.idleDisableDays`. System settings › API keys › Key rules saves them to the configuration store over `config.yml`, shows where each rule comes from, restores a `config.yml` value, refuses a stale save and becomes read-only without a store; `API_KEYS_*` environment variables and `config.locked` fix them for a deployment, and `pnpm nocobase config` manages them. In the configuration `0` means no limit or off. `PATCH /api/apiKeys/rules` replaces `PUT` and takes the configuration revision and only the rules that change. Rules saved in `apiKeyRules` move into the store on upgrade, and `apiKeys.maxScopedKeyDays` is read as the former name of `personalMaxDays`. `@nocobase/app-plugin-config` adds `seedConfigStoreEntries` for migrations that move a plugin's settings into the store, and a `@nocobase/app-plugin-config/server/migration` entry that loads its migration helpers without the rest of the plugin, and the Default template registers the `apiKeys` section.
