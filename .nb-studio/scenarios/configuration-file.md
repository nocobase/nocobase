---
function: Application configuration file
---

```json
[
  {
    "key": "configuration-file.init-commercial-driver",
    "title": "An operator initializes a configuration without the KingbaseES, Dameng, or OceanBase driver",
    "expected": "The DRIVER_MISSING error identifies the required package and directs the operator to authenticate at https://pkg-v3.nocobase.com/ before installation."
  },
  {
    "key": "configuration-file.check-commercial-driver",
    "title": "An operator checks a configuration that requires a missing KingbaseES, Dameng, or OceanBase driver",
    "expected": "The config check finding identifies the affected connection, the driver package, and the Pro registry at https://pkg-v3.nocobase.com/ alongside the installation instructions."
  },
  {
    "key": "configuration-file.missing-section",
    "title": "A developer checks a plugin that requires an unregistered configuration section",
    "expected": "The offline check reports config-section-missing with the plugin name, section and registration instructions for server/config/index.ts."
  },
  {
    "key": "configuration-file.auto-optional",
    "title": "A developer sets an optional field without editing the deployment file",
    "expected": "With the database store enabled, the automatic target saves the override in the store and leaves config.yml unchanged."
  },
  {
    "key": "configuration-file.read-effective",
    "title": "An operator identifies where an effective configuration value comes from",
    "expected": "The CLI lists the requested leaf values with their sources, including saved overrides and named deployment sources. When APP_LOG_LEVEL overrides logging.level, the probe identifies the environment as the target and agrees with the list and API that the effective value is read-only. It masks declared secrets, credentials in connection strings, and exact copies of secret values."
  },
  {
    "key": "configuration-file.set-yaml",
    "title": "An operator updates YAML configuration after previewing the change",
    "expected": "The YAML file contains valid previewed values, including children added under an empty section, and retains its comments. An invalid scalar edit leaves the file intact, including when the configuration file is specified by a relative path."
  },
  {
    "key": "configuration-file.unset-yaml",
    "title": "An operator removes YAML configuration overrides",
    "expected": "The selected overrides are absent and the CLI identifies any fallback source. Shadowing diagnostics identify only the public parent of sensitive paths."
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
    "expected": "The exported JSON lists section rules, field descriptions, allowed values, environment variable mappings, and non-sensitive code defaults for the selected sections."
  },
  {
    "key": "configuration-file.runtime-live",
    "title": "An application developer changes a running application's log level",
    "expected": "The running application writes debug log entries as soon as the runtime update succeeds."
  },
  {
    "key": "configuration-file.runtime-env-shadowed",
    "title": "An operator checks whether repeating a stored log-level write will change the effective level",
    "expected": "Strict mode reports that the environment still overrides the stored log level, even though the requested value is already in the store."
  },
  {
    "key": "configuration-file.runtime-restart",
    "title": "An application developer schedules a configuration change for the next restart",
    "expected": "The application uses the saved value after restarting, and reports it as pending before restarting."
  },
  {
    "key": "configuration-file.runtime-unset",
    "title": "An application developer removes a stored override",
    "expected": "The setting falls back to its deployment or code default. A repeated reset reports no change and preserves the deployment value."
  },
  {
    "key": "configuration-file.runtime-conflict",
    "title": "An application developer avoids overwriting a concurrent runtime edit",
    "expected": "The second write using the same revision is refused and the first write remains stored."
  },
  {
    "key": "configuration-file.yaml-store-shadowed",
    "title": "An operator checks whether a YAML edit will change a stored setting",
    "expected": "The CLI reports the edit as shadowed and explains how to update or reset the store override. For a locked path, it tells the operator to remove the matching lock first. Strict mode exits with an error while preserving the edited YAML."
  },
  {
    "key": "configuration-file.auto-route-offline",
    "title": "An operator edits a bootstrap setting while the configuration store is offline",
    "expected": "The CLI reports the file as the target and the YAML contains the new bootstrap value."
  },
  {
    "key": "configuration-file.reject-mixed-targets",
    "title": "An operator avoids a partial edit across the deployment file and runtime store",
    "expected": "The CLI names the paths for each target and both sources retain their original values."
  },
  {
    "key": "configuration-file.set-json-batch",
    "title": "An operator saves related configuration values in a single JSON batch",
    "expected": "A valid batch updates the selected configuration source together, preserving YAML comments for file edits. An invalid batch leaves that source intact."
  },
  {
    "key": "configuration-file.protect-env-assignment",
    "title": "An operator uses an environment variable to supply a secret",
    "expected": "The CLI blocks accidental storage of the variable name and accepts the value with the environment flag without printing the secret."
  },
  {
    "key": "configuration-file.store-default-on",
    "title": "An operator starts a new or upgraded application without configuring the store",
    "expected": "`config status` shows the database store, and a runtime write through `config set --target store` is saved."
  },
  {
    "key": "configuration-file.store-turned-off",
    "title": "An operator keeps the configuration store off with APP_CONFIG_STORE=none",
    "expected": "The application starts normally, `config check` reports no store warning, and a runtime write is refused because the store is disabled, with a suggestion to write the file instead."
  },
  {
    "key": "configuration-file.find-settings-by-section",
    "title": "An operator discovers settings and environment variables for one section",
    "expected": "The filtered results show only matching settings and variables, including descriptions and which required variables are missing."
  },
  {
    "key": "configuration-file.repair-suggestions",
    "title": "An operator identifies the repairs needed before starting the application",
    "expected": "The configuration check summarizes the recommended fixes for errors and shows how to rerun the check."
  },
  {
    "key": "configuration-file.variant-contract",
    "title": "A plugin developer inspects the fields supported by a new provider",
    "expected": "The section manifest lists the provider’s nested fields, types, choices and write policy without secret examples or deployment lock state."
  },
  {
    "key": "configuration-file.variant-check",
    "title": "A developer checks plugins with conflicting provider declarations",
    "expected": "The check reports CONFIG_INVALID at the affected group before any provider settings are applied."
  },
  {
    "key": "configuration-file.probe-entry",
    "title": "An operator chooses where to create a named entry",
    "expected": "The explanation for a group or an unused valid name shows its key pattern, discriminator, variants, lock state and recommended target, with the revision when a store is active."
  },
  {
    "key": "configuration-file.variant-redaction",
    "title": "An operator reads settings shared by two provider types",
    "expected": "The CLI shows the public value for one provider and masks the same field for the other provider in the effective and layer values."
  },
  {
    "key": "configuration-file.variant-create",
    "title": "An operator saves a new provider with private settings",
    "expected": "After restart the provider is available with its private settings intact and no orphan or plaintext warnings."
  },
  {
    "key": "configuration-file.variant-switch",
    "title": "An operator switches provider types and supplies a newly private value",
    "expected": "For separate assignments and a complete JSON entry, the CLI warns that a command-line secret stays in shell history and recommends --from-env. A matching environment variable name is rejected before writing to the file or store."
  },
  {
    "key": "configuration-file.variant-reset",
    "title": "An operator resets a saved provider override",
    "expected": "The provider uses the deployment value again and the CLI identifies the deployment as its source."
  }
]
```
