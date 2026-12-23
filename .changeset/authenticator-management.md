---
'@nocobase/app-plugin-authentication': minor
'@nocobase/app-server': minor
'@nocobase/app-template-default': minor
'@nocobase/app-skills': patch
'@nocobase/app-plugin-auth-ldap': patch
'@nocobase/app-plugin-api-keys': patch
---

Add, edit, test, enable and delete authenticators on the Authentication settings page or through `/api/authentication/settings/authenticators`. The page warns before a change that could cut people off from their accounts, and refuses to delete an authenticator something else uses. The sign-in page shows enabled authenticators without code changes through `useAuthenticatorSignInButtons()` and `useAuthenticatorSignInMethods()`, and authenticator types can add panels to the account security page. An authenticator can also manage which accounts it links to people. To adopt the hooks in an existing application, follow the authenticators section of the `nocobase-app-upgrade` Skill.
