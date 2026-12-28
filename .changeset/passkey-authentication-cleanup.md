---
'@nocobase/app-plugin-authentication': minor
---

The guide pages are gone from System settings › Authentication: passkeys come with `@nocobase/app-plugin-auth-passkey`, and single sign-on and two-factor authentication are set up on the page itself.

- Removed: `/settings/authentication/sso` and `/settings/authentication/passkey`, `AUTHENTICATION_SSO_GUIDE_ROUTE_ID`, `AUTHENTICATION_TWO_FACTOR_GUIDE_ROUTE_ID`, `AUTHENTICATION_PASSKEY_GUIDE_ROUTE_ID`, the `authenticationSsoGuide` and `authenticationPasskeyGuide` ejectable units, and the entries `client/page-parts/sso-guide-page` and `client/page-parts/method-guide-page`. A project that ejected a guide removes the page or keeps its own copy of the content.
- `GET /api/authentication/settings` no longer returns `guide` and `configNote` with a method.
- A placeholder's `activationPrompt` is shown as one line with a copy button. `passkeyPlaceholder` offers the passkey plugin while it is not registered.
- An authenticator type can bring the whole text of its button on the sign-in page as `signInText`, which `useAuthenticatorSignInButtons()` returns as `text`.
- An authenticator type can bring a `description` for the browser, in which `{{link}}` leads to Account and security, and can report a failure in the person's language with `AuthenticatorError`.
- A field's `placeholder` can be a function of the application, and a type in the browser can bring `settingPlaceholders`, to show the value in effect while a setting is empty.
- Sign-in attempts with a passkey are audited like those with a password.
