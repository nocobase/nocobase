---
function: Runtime configuration and local CLI commands
---

```json
[
  {
    "key": "configuration-api.discover-groups",
    "title": "An administrator discovers available configuration options in a new application",
    "expected": "`nocobase config manifest --json` lists the declared rules and variants, including provider and disk options. It shows subscribe as the live mode for i18n, concurrency, and LDAP when enabled. `nocobase config list --json` identifies which current values the store can change."
  },
  {
    "key": "configuration-api.default-disk",
    "title": "An administrator makes a new upload disk the default",
    "expected": "The preview leaves the current disk unchanged. After saving, new files go to the selected disk under storage/uploads without a restart, and files stored before still open."
  },
  {
    "key": "configuration-api.disk-boundary",
    "title": "An administrator tries to store uploads outside the allowed directory",
    "expected": "Both preview and save reject paths and symbolic links outside storage/uploads. The built-in local disk stays protected and existing deployment paths remain unchanged."
  },
  {
    "key": "configuration-api.disk-credentials",
    "title": "An administrator updates an S3 disk without reentering the access keys",
    "expected": "The edited disk keeps its credentials when the operator supplies [redacted]. Neither access key appears in `nocobase config get drive --json`."
  },
  {
    "key": "configuration-api.role-disk",
    "title": "An administrator changes an S3 disk using IAM to Alibaba Cloud OSS using an ECS RAM role",
    "expected": "The new disk settings can be saved without application secrets keys and only the OSS settings remain, in use without a restart."
  },
  {
    "key": "configuration-api.remove-disk",
    "title": "An administrator removes a disk added through runtime configuration",
    "expected": "After the administrator selects another default and removes the disk, it no longer appears in the disk list, without a restart."
  },
  {
    "key": "configuration-api.named-entries",
    "title": "An administrator adds a mailer, a notification channel, and a mail provider without editing deployment files",
    "expected": "A dry run leaves the revision unchanged. After the store write and restart, `nocobase config get` shows the configured names and selected default mailer with credentials masked."
  },
  {
    "key": "configuration-api.replace-entry",
    "title": "An administrator switches a named mailer from SMTP to Resend",
    "expected": "A direct provider edit is refused. Replacing the mailer removes the stored SMTP host and credentials, and only the Resend fields remain after restart."
  },
  {
    "key": "configuration-api.variant-alias",
    "title": "An operator updates a provider setting under its alternative name",
    "expected": "The store accepts the alternative name for a writable field and masks the saved secret. A field locked or marked read-only under its original name remains protected."
  },
  {
    "key": "configuration-api.keep-entry-secret",
    "title": "An administrator updates a channel without reentering its credentials",
    "expected": "Saving the edited channel with [redacted] keeps the existing secret and shows the new settings after restart."
  },
  {
    "key": "configuration-api.cli-named-entry",
    "title": "An operator creates and edits a named entry with the CLI",
    "expected": "The JSON entry and subsequent field edits are stored under the requested name. A stale revision is refused and config.yml stays unchanged."
  },
  {
    "key": "configuration-api.reset-entry",
    "title": "An operator removes all runtime overrides for a named entry",
    "expected": "After `nocobase config unset <path> --entry --target store` and a restart, a store-only entry disappears and a deployed entry uses its file or environment values again. The built-in inbox stays protected."
  },
  {
    "key": "configuration-api.cli-sign-in",
    "title": "An operator checks password sign-in settings from the command line",
    "expected": "`config get auth` lists enabled, disableSignUp and autoSignIn separately with their actual values or null when unset. Credentials stay masked."
  },
  {
    "key": "configuration-api.optional-scalar",
    "title": "An administrator sets and resets an optional API timeout",
    "expected": "The unset timeout appears with a null value. Saving a valid duration shows it as pending restart and resetting it removes the override."
  },
  {
    "key": "configuration-api.live-branding",
    "title": "An administrator changes the application title and tab icon",
    "expected": "The next page load uses the new title and icon without restarting the server."
  },
  {
    "key": "configuration-api.rate-limit-pair",
    "title": "An administrator sets an API rate limit",
    "expected": "A partial limit identifies the missing field. Saving both the maximum and window schedules the limit for restart."
  },
  {
    "key": "configuration-api.deployment-policy",
    "title": "An administrator tries to override a deployment setting",
    "expected": "The store refuses changes to backend connections, sign-in availability, system settings availability and locked paths."
  },
  {
    "key": "configuration-api.retention",
    "title": "An administrator changes retention for completed agent runs and archived conversations",
    "expected": "Both retention settings take effect immediately. The next cleanup uses the new retention periods."
  },
  {
    "key": "configuration-api.logging-types",
    "title": "An administrator identifies which unset logging options can be edited",
    "expected": "`nocobase config manifest --section logging` identifies boolean switches and numeric limits. `nocobase config list --section logging --json` shows whether the store can change each value."
  },
  {
    "key": "configuration-api.restart-settings",
    "title": "An administrator updates logging outputs, the default locale, sign-up policy and mail sync limits",
    "expected": "The saved settings are listed as pending until restart and appear as current values after restart."
  },
  {
    "key": "configuration-api.list-items",
    "title": "An administrator reviews the application configuration and where each value comes from",
    "expected": "`nocobase config list --json` shows each value with its source, status and available store actions. Deployment files and environment variables are identified by name when available. Secret values appear as [redacted]."
  },
  {
    "key": "configuration-api.channel-credentials",
    "title": "An administrator reads and exports the configuration of notification channels with custom names",
    "expected": "For channels with custom names such as ops.cn, `nocobase config get notification --json` masks webhook URLs, signing secrets, mail passwords and API keys. `nocobase config store export` seals those values or lists them as omitted when keys are unavailable."
  },
  {
    "key": "configuration-api.example-provider-origin",
    "permission": true,
    "title": "A reader checks the service address of a named HTTP provider in the configuration example",
    "expected": "With the configuration example enabled, both a read-only user and a manager see only the scheme, host and port in GET /api/example/settings. The username, password and query token stay private, and saving basic settings leaves the configured provider URL intact."
  },
  {
    "key": "configuration-api.permissions",
    "permission": true,
    "title": "A caller checks whether the former configuration endpoints are still available",
    "expected": "`GET /api/config`, `GET /api/config/status`, `PATCH /api/config` and `POST /api/config/restart` return 404 for anonymous visitors, signed-in users and API keys. No configuration values or node details are returned."
  },
  {
    "key": "configuration-api.change-live",
    "title": "An operator changes the log level of a running application after a dry run",
    "expected": "`nocobase config set logging.level=debug --target store --dry-run` leaves the revision unchanged. The write reports takesEffect now, the instance logs at the new level and `nocobase config list --status customized --json` shows the new level and its base value."
  },
  {
    "key": "configuration-api.shadowed-by-env",
    "title": "An administrator stores a value that an environment variable controls",
    "expected": "The write reports takesEffect shadowed and names the variable. `nocobase config get <path> --json` shows the environment value, lockedByEnv status and the stored override."
  },
  {
    "key": "configuration-api.idempotent-write",
    "title": "An administrator writes the same value twice and then the default value",
    "expected": "The repeated write changes nothing and keeps the revision; writing the default keeps the stored value and warns CONFIG_STORE_EQUALS_BASE."
  },
  {
    "key": "configuration-api.conflict",
    "title": "Two operators change the configuration from the same revision",
    "expected": "With `--if-revision`, the later change is refused as a conflict, and the first change stays stored."
  },
  {
    "key": "configuration-api.restart",
    "title": "An administrator checks which settings wait for a restart",
    "expected": "`nocobase config get <path> --explain` shows the saved setting and its apply policy. `nocobase config status --json` lists the instances waiting for a restart. After they restart, the path disappears from their pending lists."
  },
  {
    "key": "configuration-api.cluster-sync",
    "title": "An administrator changes a live setting while several instances share the database",
    "expected": "Every instance applies the value after the notification or within the poll interval. `nocobase config status --json` shows all online instances on the latest store revision."
  },
  {
    "key": "configuration-api.cluster-diverged",
    "title": "An operator checks whether instances run with the same deployment configuration",
    "expected": "`nocobase config status --json` reports deploymentRevisionDiverged or envRevisionDiverged when instances use different files or environments and warns when multiple instances rely on a local notifier."
  },
  {
    "key": "configuration-api.cli-store-write",
    "title": "An operator changes a stored setting from the command line while the server is stopped",
    "expected": "`config set logging.level=debug --target store` saves the value without starting the server, and the application uses it after it starts."
  },
  {
    "key": "configuration-api.cli-store-running",
    "title": "An operator changes a stored setting from the command line while the server runs",
    "expected": "The running instance applies the stored value after the notification or at its next poll."
  },
  {
    "key": "configuration-api.cli-status-offline",
    "title": "An operator reads the instances' configuration state while no server runs",
    "expected": "`config status` prints the store revision and every recorded instance with its revision, online state and pending restarts."
  },
  {
    "key": "configuration-api.cli-explain",
    "title": "An operator finds which layer decides a setting and which settings were changed at runtime",
    "expected": "One CLI lookup shows the winning layer, whether the store accepts writes, when a change takes effect, the recommended target, and separate file and store revisions."
  },
  {
    "key": "configuration-api.store-transfer",
    "title": "An operator restores runtime configuration changes after cloning a database",
    "expected": "`config store export`, `clear` and `import` restore the same stored values, and the export file contains no secret or connection-string credential in plain text."
  },
  {
    "key": "configuration-api.unsealable-secret",
    "title": "An operator starts an application whose database holds a secret sealed with other secrets keys",
    "expected": "The application starts with that setting at its default and every other stored value in effect; the log and `config check` name the path under CONFIG_STORE_UNSEALABLE without its value, and the warning disappears after the operator sets or unsets the path."
  },
  {
    "key": "configuration-api.renamed-field-migration",
    "title": "An operator upgrades to a plugin version that renamed a writable setting",
    "expected": "After the upgrade the value saved under the old name, secrets included, applies under the new name, a value already saved under the new name is kept, and `config check` reports no orphaned store entry."
  },
  {
    "key": "configuration-api.cli-clear-cloned-store",
    "title": "An operator cleans up a store cloned from an environment with other secrets keys",
    "expected": "`config store export` names the entries it cannot open, and `config store clear` removes them together with entries no setting uses any more, so `config check` reports neither CONFIG_STORE_UNSEALABLE nor CONFIG_STORE_ORPHAN."
  },
  {
    "key": "configuration-api.cli-repair-invalid-store",
    "title": "An operator repairs a stored value that keeps the application from starting",
    "expected": "`config status` lists the invalid path, and after `config set <path>=<value> --target store` or `config store clear` the application starts."
  },
  {
    "key": "configuration-api.validation-details",
    "title": "An administrator corrects an invalid runtime setting",
    "expected": "The CLI identifies the rejected path, explains why its value is invalid, and includes the validator’s repair guidance when available."
  },
  {
    "key": "configuration-api.external-store-unavailable",
    "title": "An operator diagnoses a connection failure for a custom configuration store",
    "expected": "The CLI names the selected store and shows how to edit config.yml offline."
  }
]
```
