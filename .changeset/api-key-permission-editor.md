---
'@nocobase/app-plugin-authorization': minor
'@nocobase/app-plugin-api-keys': minor
---

System and personal API key permissions now use the role editor's shell. System settings shows each module beside the actions it allows, without a page column, and page access and people-only actions are no longer listed as locked choices: they are left out and named in a folded note under the table. The quick settings bar (Read only, Clear and, for personal keys, templates and Everything I can do) is part of the key permission editor, so system keys offer it too; Read only and Clear set the whole key, extension tabs included, and drop grants no tab shows. Extension tabs such as Multi-portal set only the resources of the surfaces they declare, as in the role editor, and the key's tab counts are its operations. The system key detail switches between Permissions and Activity with a segmented control, the two record pickers are one component, and Same as me states that it never includes page access or people-only actions and that reading the user directory needs a Custom key.
