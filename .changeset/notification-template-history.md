---
"@nocobase/notification": patch
"@nocobase/app-plugin-notification": patch
"@nocobase/app-plugin-notification-providers": patch
---

Save and reset localized notification templates, inspect skipped recipients, and expire completed dispatches. System settings › Notifications warns before overwriting text somebody else changed, marks direct-only templates, lists the sends that skipped people, and sets how long the delivery log is kept. If a custom email body omits the target link, the system appends it automatically. Existing applications must add `@nocobase/notification` to their own `dependencies` and run the plugin migrations when upgrading.
