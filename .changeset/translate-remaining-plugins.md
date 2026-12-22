---
"@nocobase/audit": patch
"@nocobase/app-plugin-agents": patch
"@nocobase/app-plugin-auth-ldap": patch
"@nocobase/app-plugin-authentication": patch
"@nocobase/app-plugin-database-explorer": patch
"@nocobase/app-plugin-demo-mode": patch
"@nocobase/app-plugin-file": patch
"@nocobase/app-plugin-foundation": patch
"@nocobase/app-plugin-knowledge": patch
"@nocobase/app-plugin-mail": patch
"@nocobase/app-plugin-scheduler": patch
"@nocobase/app-plugin-table-views": patch
"@nocobase/app-plugin-users": patch
---

Rewrite the Japanese, Korean and Russian text of Users, sign-in and account security, LDAP, Knowledge, Scheduled tasks, File storage, Plugins, table views, Demo mode, the database explorer and audit operations, and correct wrong wording in the other languages; in Knowledge, words such as "Propose", "Slug" and "Space actions" had been translated with an unrelated meaning in seven languages. The built-in password reset and email verification messages are now written in the language of the page they were requested from, in any of the twelve languages, instead of English and Chinese together; `AuthRequestOptions` takes an optional `locale` for this, and a custom `auth.passwordReset.template` is unaffected. Knowledge explains more refusals in the interface language, and Demo mode shows its dates, counts and the reason an operation failed in that language.
