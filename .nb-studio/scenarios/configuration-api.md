---
function: Runtime configuration API and store commands
---

```json
[
  {
    "key": "configuration-api.discover-groups",
    "title": "An administrator discovers available configuration options in a new application",
    "expected": "The configuration response includes empty mail providers, supported disk types, read-only backends and database connections, and indicates whether credentials can be saved. View-only users see all groups as read-only.",
    "permission": true
  },
  {
    "key": "configuration-api.default-disk",
    "title": "An administrator makes a new upload disk the default",
    "expected": "The preview leaves the current disk unchanged. After saving and restarting, new files go to the selected disk under storage/uploads."
  },
  {
    "key": "configuration-api.disk-boundary",
    "title": "An administrator tries to store uploads outside the allowed directory",
    "expected": "Both preview and save reject paths and symbolic links outside storage/uploads. The built-in local disk stays protected and existing deployment paths remain unchanged."
  },
  {
    "key": "configuration-api.disk-credentials",
    "title": "An administrator updates an S3 disk without reentering the access keys",
    "expected": "The edited disk keeps its credentials when the administrator submits [redacted], and the configuration response never shows either key."
  },
  {
    "key": "configuration-api.role-disk",
    "title": "An administrator changes an S3 disk using IAM to Alibaba Cloud OSS using an ECS RAM role",
    "expected": "The new disk settings can be saved without application secrets keys and only the OSS settings remain after restart."
  },
  {
    "key": "configuration-api.remove-disk",
    "title": "An administrator removes a disk added through runtime configuration",
    "expected": "After the administrator selects another default and restarts, the removed disk no longer appears in the disk list."
  },
  {
    "key": "configuration-api.named-entries",
    "title": "An administrator adds a mailer, a notification channel, and a mail provider without editing deployment files",
    "expected": "The preview leaves the revision unchanged. After saving and restarting, the configured names appear with credentials masked and the selected default mailer is enabled.",
    "permission": true
  },
  {
    "key": "configuration-api.replace-entry",
    "title": "An administrator switches a named mailer from SMTP to Resend",
    "expected": "A direct provider edit is refused. Replacing the mailer removes the stored SMTP host and credentials, and only the Resend fields remain after restart."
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
    "expected": "After restart, a store-only entry disappears and a deployed entry uses its file or environment values again. The built-in inbox cannot be removed."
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
    "expected": "The store refuses changes to backend connections, sign-in availability, system settings availability and locked paths.",
    "permission": true
  },
  {
    "key": "configuration-api.retention",
    "title": "An administrator changes retention for completed agent runs and archived conversations",
    "expected": "Both retention settings take effect immediately. The next cleanup uses the new retention periods."
  },
  {
    "key": "configuration-api.logging-types",
    "title": "An administrator identifies which unset logging options can be edited",
    "expected": "The configuration list shows the console and file switches as editable booleans and the retention and size limits as editable numbers, even when their values are null."
  },
  {
    "key": "configuration-api.restart-settings",
    "title": "An administrator updates logging outputs, the default locale, sign-up policy and mail sync limits",
    "expected": "The saved settings are listed as pending until restart and appear as current values after restart."
  },
  {
    "key": "configuration-api.list-items",
    "title": "An administrator reviews the application configuration and where each value comes from",
    "expected": "`GET /api/config` lists every value with its source, deployment source name or environment variable, default value and status; secrets read [redacted] and read-only values give a reason."
  },
  {
    "key": "configuration-api.channel-credentials",
    "title": "An administrator reads and exports the configuration of notification channels with custom names",
    "expected": "For channels under any name, including one with a dot such as ops.cn, no webhook URL, signing secret, mail password, API key or SMS access key appears in plain text: `GET /api/config` and `nocobase config get` show them as [redacted], and `nocobase config store export` carries them only sealed, or lists them as omitted when no secrets keys are available.",
    "permission": true
  },
  {
    "key": "configuration-api.permissions",
    "permission": true,
    "title": "Only people granted Application configuration can read or change it",
    "expected": "A user with View reads the configuration but every item shows noPermission and a change is refused with 403; a user without the grant gets 403 and a signed-out request gets 401."
  },
  {
    "key": "configuration-api.change-live",
    "title": "An administrator changes the log level of a running application through the API after a dry run",
    "expected": "The dry run changes nothing; the change reports takesEffect now, the instance logs at the new level and the item shows customized with its default."
  },
  {
    "key": "configuration-api.shadowed-by-env",
    "title": "An administrator stores a value that an environment variable controls",
    "expected": "The write is saved but reports takesEffect shadowed with the variable name; the item keeps the environment value, shows lockedByEnv and lists the stored value."
  },
  {
    "key": "configuration-api.idempotent-write",
    "title": "An administrator writes the same value twice and then the default value",
    "expected": "The repeated write changes nothing and keeps the revision; writing the default keeps the stored value and warns CONFIG_STORE_EQUALS_BASE."
  },
  {
    "key": "configuration-api.conflict",
    "title": "Two administrators change the configuration from the same revision",
    "expected": "The later change is refused with 409 and the current revision, and the first change stays stored."
  },
  {
    "key": "configuration-api.restart",
    "title": "An administrator asks to restart instances after changing a setting that needs a restart",
    "expected": "`GET /api/config` shows the value still in use with the value after the restart beside it; without a restart orchestrator the request answers that the instances must be restarted by hand, and `/api/config/status` lists the instances waiting for the restart."
  },
  {
    "key": "configuration-api.cluster-sync",
    "title": "An administrator changes a live setting while several instances share the database",
    "expected": "Every instance applies the value after the notification or within the poll interval, and `/api/config/status` shows all online instances on the latest revision."
  },
  {
    "key": "configuration-api.cluster-diverged",
    "title": "An operator checks whether instances run with the same deployment configuration",
    "expected": "`/api/config/status` reports deploymentRevisionDiverged or envRevisionDiverged when an instance reads a different file or environment, and warns when several instances use a notifier that reaches only one process."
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
    "expected": "The CLI and API identify the rejected path, explain why its value is invalid, and include the validator’s repair guidance when available."
  },
  {
    "key": "configuration-api.external-store-unavailable",
    "title": "An operator diagnoses a connection failure for a custom configuration store",
    "expected": "The CLI and API name the selected store and show how to edit config.yml offline."
  }
]
```
