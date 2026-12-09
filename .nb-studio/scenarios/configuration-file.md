---
function: Application configuration file
---

```json
[
  {
    "key": "configuration-file.read-effective",
    "title": "An operator identifies where an effective configuration value comes from",
    "expected": "The CLI lists the requested leaf values with their sources, including saved overrides and named deployment sources. It masks declared secrets, credentials in connection strings, and exact copies of secret values."
  },
  {
    "key": "configuration-file.set-yaml",
    "title": "An operator updates YAML configuration after previewing the change",
    "expected": "The YAML file contains the previewed values, including children added under an empty section, and retains its comments."
  },
  {
    "key": "configuration-file.unset-yaml",
    "title": "An operator removes YAML configuration overrides",
    "expected": "The selected overrides are absent and the CLI identifies any fallback source."
  },
  {
    "key": "configuration-file.reject-stale-edit",
    "title": "An operator avoids overwriting a newer configuration edit",
    "expected": "The CLI reports a revision conflict and the newer configuration remains intact."
  },
  {
    "key": "configuration-file.report-write-lock",
    "title": "An operator identifies why a configuration edit is blocked",
    "expected": "The CLI reports the path of the existing lock file and leaves the configuration intact."
  },
  {
    "key": "configuration-file.preview-variant-field",
    "title": "An operator previews a setting for the selected database dialect",
    "expected": "The CLI identifies a field that belongs to a different dialect and accepts fields recognized by the selected dialect."
  },
  {
    "key": "configuration-file.add-caching-provider",
    "title": "An operator adds a caching provider to an application with no caching variant declaration",
    "expected": "The CLI accepts the new provider's driver and settings without an unrecognized-key warning."
  },
  {
    "key": "configuration-file.export-manifest",
    "title": "An operator exports the application's configuration contract",
    "expected": "The exported JSON lists each section's rules, known path types, and variant aliases without exposing any configuration values."
  },
  {
    "key": "configuration-file.runtime-live",
    "title": "With the configuration store enabled, an application developer changes a running application's log level",
    "expected": "The running application writes debug log entries as soon as the runtime update succeeds."
  },
  {
    "key": "configuration-file.runtime-restart",
    "title": "With the configuration store enabled, an application developer schedules a configuration change for the next restart",
    "expected": "The application uses the saved value after restarting, and reports it as pending before restarting."
  },
  {
    "key": "configuration-file.runtime-unset",
    "title": "With the configuration store enabled, an application developer removes a stored override",
    "expected": "The setting falls back to the value provided by deployment configuration or the code default."
  },
  {
    "key": "configuration-file.runtime-conflict",
    "title": "With the configuration store enabled, an application developer avoids overwriting a concurrent runtime edit",
    "expected": "The second write using the same revision is refused and the first write remains stored."
  },
  {
    "key": "configuration-file.yaml-store-shadowed",
    "title": "With the configuration store enabled, an operator checks whether a YAML edit will change a stored setting",
    "expected": "The CLI names the application store as the source that overrides the edited YAML value."
  },
  {
    "key": "configuration-file.store-off-default",
    "title": "An operator runs a new application without enabling the configuration store",
    "expected": "The application starts normally, `config get` shows no store source, `config check` reports no store warning, and a runtime write is refused because the store is disabled."
  }
]
```
