---
'@nocobase/app-plugin-authentication': minor
'@nocobase/app-server': minor
'@nocobase/app-template-default': minor
'@nocobase/app-skills': patch
'@nocobase/app-plugin-auth-ldap': patch
'@nocobase/app-plugin-api-keys': patch
---

Add, edit, test, enable and delete authenticators through `/api/authentication/settings/authenticators`, and turn username sign-in, command line sign-in and API keys on or off, change or restore them from their rows on the Authentication settings page. The page shows which configuration turns each sign-in method on, and tells a method that is off or could not be used from one that is not configured. A change that could cut people off from their accounts asks first, and an authenticator something else uses is not deleted. The sign-in page shows enabled authenticators without code changes through `useAuthenticatorSignInButtons()` and `useAuthenticatorSignInMethods()`, and authenticator types can add panels to the account security page. An authenticator can also manage which accounts it links to people. To adopt the hooks in an existing application, follow the authenticators section of the `nocobase-app-upgrade` Skill.
