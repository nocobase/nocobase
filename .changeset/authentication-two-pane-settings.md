---
'@nocobase/app-plugin-authentication': minor
---

Manage every way to sign in on one page: System settings › Authentication now has an Authenticators tab with the list on the left and the chosen authenticator's settings on the right, and a Sessions & security tab.

- Add, change, test, turn on or off, restore and delete social, OIDC and other plugins' authenticators in place. The switch at the top of an authenticator applies at once, without a restart, and keeps unsaved changes; everything else, sign-in with a username and bearer token access included, is saved with its form. Email and password holds the password rules, registration and recovery. The single sign-on guide is gone; its address and those of the former tabs lead to the new places.
- Password sign-in can be turned off there (`auth.emailAndPassword.enabled`, `passwordSignIn` in `PATCH /api/authentication/settings`). Sign-in by email and by username and password registration stop at once; passwords and usernames are kept. `GET /api/authentication/capabilities` reports `passwordSignInAvailable`, and `usePasswordSignInAvailable()` lets a sign-in page leave out its password form.
- The last way to sign in cannot be turned off, restored to off or deleted: the server answers `400` `AUTHENTICATION_LAST_SIGN_IN_METHOD`.
- While password sign-in is off, a person cannot unlink the last account they can still sign in with, on Account and security or through `POST /api/auth/unlink-account`.
- Social and OIDC sign-in show the provider's icon on the sign-in, Account and security and settings pages, unless the type registers its own.
- A social sign-in takes an optional `label`, the name on its button and in the list of authenticators, as OIDC does; without one the button shows the provider's name.
- `authenticatorPlaceholdersToken` lets a plugin or application offer an authenticator type that is not running yet, with how to activate it, and a type's `settingsForm` receives the type, fields, saved secrets, problems and callback URL.
- `client/page-parts/authentication-settings-page` exports `AuthenticatorsTab` in place of `MethodsTab`, `RegistrationTab` and `PasswordTab`, and no longer `Issues`: a project that ejected the Authentication page ejects it again.
