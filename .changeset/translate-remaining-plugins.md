---
"@nocobase/app-plugin-agents": patch
"@nocobase/app-plugin-api-keys": patch
"@nocobase/app-plugin-approvals": patch
"@nocobase/app-plugin-auth-ldap": patch
"@nocobase/app-plugin-authentication": patch
"@nocobase/app-plugin-authorization": patch
"@nocobase/app-plugin-authz-default-access": patch
"@nocobase/app-plugin-authz-restriction-rules": patch
"@nocobase/app-plugin-authz-sharing-rules": patch
"@nocobase/app-plugin-concurrency": patch
"@nocobase/app-plugin-config": patch
"@nocobase/app-plugin-database-explorer": patch
"@nocobase/app-plugin-demo-mode": patch
"@nocobase/app-plugin-department": patch
"@nocobase/app-plugin-file": patch
"@nocobase/app-plugin-foundation": patch
"@nocobase/app-plugin-i18n": patch
"@nocobase/app-plugin-knowledge": patch
"@nocobase/app-plugin-mail": patch
"@nocobase/app-plugin-message-broker": patch
"@nocobase/app-plugin-notification": patch
"@nocobase/app-plugin-notification-in-app": patch
"@nocobase/app-plugin-notification-providers": patch
"@nocobase/app-plugin-notification-web-push": patch
"@nocobase/app-plugin-organization": patch
"@nocobase/app-plugin-scheduler": patch
"@nocobase/app-plugin-table-views": patch
"@nocobase/app-plugin-template-print": patch
"@nocobase/app-plugin-users": patch
"@nocobase/app-plugin-verification": patch
"@nocobase/audit": patch
---

Rewrite the Japanese, Korean and Russian text of Users, sign-in and account security, LDAP, Knowledge, Scheduled tasks, File storage, Plugins, table views, Demo mode, the database explorer and audit operations, and correct wrong wording in the other languages; in Knowledge, words such as "Propose", "Slug" and "Space actions" had been translated with an unrelated meaning in seven languages. The built-in password reset and email verification messages are now written in the language of the page they were requested from, in any of the twelve languages, instead of English and Chinese together; `AuthRequestOptions` takes an optional `locale` for this, and a custom `auth.passwordReset.template` is unaffected. Knowledge explains more refusals in the interface language, and Demo mode shows its dates, counts and the reason an operation failed in that language. The Plugins page shows the name and description of every built-in plugin in the twelve languages, and the table settings drawer names its close button in the interface language instead of the application's. Knowledge and Scheduled tasks no longer show the server's English message for a refusal they do not recognise, and explain missing records and missing permissions in the interface language. The LDAP connection test now says that the service account's credentials are used and that the selected user's own password is not sent, and the notices on restricted Knowledge name the space's managers.
