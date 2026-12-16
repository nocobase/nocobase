---
'@nocobase/app-plugin-mail': patch
'@nocobase/app-template-default': patch
'@nocobase/app-skills': patch
---

Stop preinstalling Mail in new applications: the Default template no longer depends on or registers `@nocobase/app-plugin-mail` or its `mail` configuration, and the plugin now declares the `do-not-preinstall` policy while carrying its own configuration field metadata in `mailConfig`. Applications that need two-way mailbox synchronization or team mail install and register `@nocobase/app-plugin-mail` on demand; shared outbound mailers (`mailers`) for password reset, user invitations and email notification channels remain unaffected.
