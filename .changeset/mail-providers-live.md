---
'@nocobase/app-plugin-mail': patch
'@nocobase/app-plugin-integrations': patch
---

Mail declares `mail.providers` as applied live, so a mail service saved, enabled or disabled on the Integrations page, or written to the configuration store, takes effect at once again; the Integrations plugin warns when a section holds what its page saved for a restart.
