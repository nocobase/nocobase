---
'@nocobase/app-plugin-mail': patch
---

Saving mail settings that change nothing now answers `409 CONFIG_REVISION_CONFLICT` for an outdated `revision` and `400 CONFIG_STORE_DISABLED` without a configuration store, as any other save does. Saving the value an environment variable currently sets replaces a different saved value instead of leaving the old one to return when the variable is removed. A mail Provider added through the API without a `title` is refused when its `name` is already shown for another Provider, and a generated name avoids such names.
