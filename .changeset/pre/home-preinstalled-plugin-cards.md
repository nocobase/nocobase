---
'@nocobase/app-template-default': patch
'@nocobase/app-plugin-foundation': patch
---

Show the homepage cards of plugins that are installed but not enabled, such as Knowledge base, Mailboxes and Approvals, in their place among the built-in capabilities, marked Not enabled, to people who may see System settings › Plugins; such a card opens the command that enables the plugin, with the redeploy step in a deployment. The cards follow the order and the titles of the System settings menu, with the Knowledge base, which has no System settings page, last; the AI and Appearance cards now lead administrators to System settings. `@nocobase/app-plugin-foundation/client/page-kit` exports `usePluginRows` so another page can open the plugins page's enable dialog.
