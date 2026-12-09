---
function: Application configuration file
---

```json
[
  {
    "key": "configuration-file.read-effective",
    "title": "An operator identifies where an effective configuration value comes from",
    "expected": "The CLI lists the requested leaf values with their sources and reports success in JSON. It masks fields declared secret by a configuration factory, secrets in connection URLs and key-value strings, and exact copies of secret values."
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
  }
]
```
