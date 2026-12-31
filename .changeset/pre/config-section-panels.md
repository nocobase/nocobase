---
'@nocobase/app-client': patch
'@nocobase/app-plugin-config': patch
'@nocobase/app-plugin-mail': patch
'@nocobase/app-plugin-file': patch
'@nocobase/app-plugin-notification': patch
'@nocobase/app-plugin-agents': patch
'@nocobase/app-plugin-knowledge': patch
'@nocobase/app-skills': patch
---

Give the Interface and appearance, Mailboxes, File storage and Notification channels sections of System settings › Application configuration panels of their own: a live preview of the application shell above grouped branding, color, layout and footer controls; the OAuth redirect URL to copy above the mail Providers; setting a default disk and testing a running disk from its row; and the built-in notification channels apart from the others. Mail, file storage and notification settings pages link to their section for people who may open it, and the AI agents and knowledge base sections get translated titles. Named entry cards accept extra row actions through `renderActions`, and a variant registration can give its rows an `icon`.
