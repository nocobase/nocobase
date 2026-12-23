---
"@nocobase/db": patch
"@nocobase/authorization": patch
"@nocobase/app-plugin-authorization": patch
"@nocobase/app-plugin-authz-default-access": patch
"@nocobase/app-plugin-authz-restriction-rules": patch
"@nocobase/app-plugin-authz-sharing-rules": patch
"@nocobase/app-plugin-api-keys": patch
"@nocobase/app-plugin-approvals": patch
"@nocobase/app-plugin-notification": patch
"@nocobase/app-plugin-notification-in-app": patch
"@nocobase/app-plugin-notification-providers": patch
"@nocobase/app-plugin-notification-web-push": patch
"@nocobase/app-skills": patch
---

Translate the Roles & permissions, API keys and Notifications pages in full into all twelve languages, including the inbox, browser push and channel setup, and revise the Japanese, Korean and Russian wording. The dialog for rotating a personal key now says that its lifetime starts over and may be shorter, and the hint of the bulk permission buttons says that sensitive and app-managed operations are left as they are. Delivery errors and the reasons in Permission check are shown in the reader's language. The reason a stored grant no longer applies is translated too: the core adds `explainGrant` and a `problem` with a code and the names involved, next to the unchanged English text. So is the reason a stored write grant no longer applies, such as a field that cannot be written: `writePolicyProblems` in `@nocobase/db` returns the same kind of `problem` beside each `message`. The role editor's hint now says that permission changes take effect after saving, and the browser push summary no longer counts a paused device as one that is on. Reminders about idle and expiring API keys now arrive in the recipient's own language. The breadcrumbs of the data rule pages now match the names of their tabs. The plugin development Skill gains a translation guide with a glossary and tone rules for each language.

Approvals and its task center are translated in full into all twelve languages too, now including Korean and Russian: every page, dialog, error and validation message, the default notification templates, and the sample shown in their preview. A shortened list of people now counts only those it leaves out: "A, B and 2 more" for four people, not "and 4 more". The summary fields of an approval flow name their type exactly as Form fields does, the preview of a notification template shows its sample words in the template's language, and filters and summary cards no longer cut off longer wording.
