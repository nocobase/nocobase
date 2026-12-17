---
function: CLI topic extensions
---

```json
[
  {
    "key": "cli-topics.run",
    "title": "A developer runs an extension command under the base plugin's topic",
    "expected": "The command prints the extension's result under the base topic without exposing a separate topic for the extension."
  },
  {
    "key": "cli-topics.mismatch",
    "title": "A developer diagnoses conflicting extension declarations",
    "expected": "CLI help identifies the package and shows the different target values from package.json and the plugin entry."
  },
  {
    "key": "cli-topics.missing",
    "title": "A developer opens CLI help without the base plugin installed",
    "expected": "Help lists the remaining commands and warns which extension was skipped and which topic it needs."
  },
  {
    "key": "cli-topics.collision",
    "title": "A developer diagnoses a duplicate command under a shared topic",
    "expected": "The CLI identifies the conflicting command and both packages that declare it."
  }
]
```
