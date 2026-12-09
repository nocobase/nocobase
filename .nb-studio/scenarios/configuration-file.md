---
function: Application configuration file
---

```json
[
  {
    "key": "configuration-file.read-effective",
    "title": "An operator identifies where an effective configuration value comes from",
    "expected": "The CLI lists the requested leaf values with their sources. It masks secrets in connection URLs and key-value strings, masks exact copies of those secrets, and reports success in JSON."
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
  }
]
```
