---
"@nocobase/app-server": patch
---

An environment variable of a `defineAppConfig()` field without `type` is now read as the type of its boolean, number or array default, and as an integer when the field sets `integer: true`; it used to arrive as text. `sectionSettings()` refuses an unusable field path when it is created instead of on the first save, and hides fields with secret-looking names when the configuration it reads cannot say what is sensitive.
