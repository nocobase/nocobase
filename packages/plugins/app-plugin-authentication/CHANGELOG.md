# @nocobase/app-plugin-authentication

## 3.0.0-beta.8

### Minor Changes

- 0e2d7ef: The guide pages are gone from System settings › Authentication: passkeys come with `@nocobase/app-plugin-auth-passkey`, and single sign-on and two-factor authentication are set up on the page itself.

  - Removed: `/settings/authentication/sso` and `/settings/authentication/passkey`, `AUTHENTICATION_SSO_GUIDE_ROUTE_ID`, `AUTHENTICATION_TWO_FACTOR_GUIDE_ROUTE_ID`, `AUTHENTICATION_PASSKEY_GUIDE_ROUTE_ID`, the `authenticationSsoGuide` and `authenticationPasskeyGuide` ejectable units, and the entries `client/page-parts/sso-guide-page` and `client/page-parts/method-guide-page`. A project that ejected a guide removes the page or keeps its own copy of the content.
  - `GET /api/authentication/settings` no longer returns `guide` and `configNote` with a method.
  - A placeholder's `activationPrompt` is shown as one line with a copy button. `passkeyPlaceholder` offers the passkey plugin while it is not registered.
  - An authenticator type can bring the whole text of its button on the sign-in page as `signInText`, which `useAuthenticatorSignInButtons()` returns as `text`.
  - An authenticator type can bring a `description` for the browser, in which `{{link}}` leads to Account and security, and can report a failure in the person's language with `AuthenticatorError`.
  - A field's `placeholder` can be a function of the application, to show the value in effect while a setting is empty.
  - Sign-in attempts with a passkey are audited like those with a password.

## 3.0.0-beta.7

### Patch Changes

- 4b3b8b2: Reduce time spent checking secret fields and listing sign-in methods without retaining redaction decisions across requests.
- 0760761: Reorganize long functions and duplicated or unused code without changing behavior.
- Updated dependencies [0760761]
- Updated dependencies [4b3b8b2]
- Updated dependencies [0760761]
- Updated dependencies [15e0891]
  - @nocobase/app-server@5.0.0-beta.30
  - @nocobase/app-client@4.0.0-beta.30

## 3.0.0-beta.6

### Minor Changes

- 0b6afc3: Two-factor authentication is built in. It is off by default; an administrator turns it on with one switch in System settings › Authentication, without a restart and without code.

  - Each person who wants it sets it up on Personal settings › Account and security with an authenticator app, saves backup codes, and can replace the codes or turn it off there. The QR code is drawn in the browser.
  - Signing in with a password then asks for the six-digit code or a backup code, and can trust the device. People who have not set it up, and social, OIDC and LDAP sign-in, are not asked.
  - The new `two-factor` authenticator has the settings `issuer` and `trustDeviceDays` (0 to 365, 0 asks at every sign-in). `GET /api/authentication/capabilities` reports `trustDeviceDays`.
  - A migration adds `user.twoFactorEnabled` and the `twoFactor` table. An application that created them from the former guide keeps its own, with the people enrolled; the migration only adds the columns its table lacks, and rolling back removes nothing of it.
  - A sign-in page needs `useAuthenticatorSignInMethods()` to show the second step, and takes its heading from the new `useTwoFactorChallenge()`.
  - Its description on the settings page links to Account and security, where people set it up.
  - The two-factor guide page, its `authenticationTwoFactorGuide` ejectable unit and its texts are gone. `AUTHENTICATION_TWO_FACTOR_GUIDE_ROUTE_ID` is deprecated and names no route any more. `qrcode.react` is a new peer dependency.

- 95224fb: Manage every way to sign in on one page: System settings › Authentication now has an Authenticators tab with the list on the left and the chosen authenticator's settings on the right, and a Sessions & security tab.

  - Add, change, test, turn on or off and delete social, OIDC and other plugins' authenticators in place. The switch at the top of an authenticator applies at once, without a restart, and keeps unsaved changes; everything else, sign-in with a username and bearer token access included, is saved with its form. Email and password holds the password rules, registration and recovery. The single sign-on guide is gone; its address and those of the former tabs lead to the new places.
  - Password sign-in can be turned off there (`auth.emailAndPassword.enabled`, `passwordSignIn` in `PATCH /api/authentication/settings`). Sign-in by email and by username and password registration stop at once; passwords and usernames are kept. `GET /api/authentication/capabilities` reports `passwordSignInAvailable`, and `usePasswordSignInAvailable()` lets a sign-in page leave out its password form.
  - The last way to sign in cannot be turned off, restored to off or deleted: the server answers `400` `AUTHENTICATION_LAST_SIGN_IN_METHOD`.
  - While password sign-in is off, a person cannot unlink the last account they can still sign in with, on Account and security or through `POST /api/auth/unlink-account`.
  - Social and OIDC sign-in show the provider's icon on the sign-in, Account and security and settings pages, unless the type registers its own.
  - A social sign-in takes an optional `label`, the name on its button and in the list of authenticators, as OIDC does; without one the button shows the provider's name.
  - `authenticatorPlaceholdersToken` lets a plugin or application offer an authenticator type that is not running yet, with how to activate it, and a type's `settingsForm` receives the type, fields, saved secrets, problems and callback URL.
  - `client/page-parts/authentication-settings-page` exports `AuthenticatorsTab` in place of `MethodsTab`, `RegistrationTab` and `PasswordTab`, and no longer `Issues`: a project that ejected the Authentication page ejects it again.

### Patch Changes

- 1952789: Require Hono 4.13.28 or later to address a security advisory in the HTTP server.
- fc6a48b: Show page titles in System settings and Personal settings at 20px instead of 24px on phones; the desktop size is unchanged.
- cba3b38: System keys and Review member keys keep the search box, the filters and the New system key button when a search or filter fails, so it can be changed or cleared without reloading the page. The Authentication settings ask before unsaved changes to Email & password are left for another page through a link, the back arrow of a phone or the browser's Back.
- bb5954b: Changing a password or display name and inviting users now ask before Cancel, the close button, Escape or a click outside drops what was typed. While a password or display name is being saved, its dialog stays open and the browser's Back button does not leave the page.

  A failed save now shows above the first field of the change password, display name, invite users, new role and model service dialogs and of the Appearance page, and what was typed stays. A wrong current password, a new password of the wrong length, two new passwords that differ and an Appearance value the server refuses are told under their own fields.

  The model service dialog marks its required fields, and deleting a role asks in an alert dialog that a click outside no longer closes.

- fc6a48b: Show the same required asterisk in every form, after the label with one size, weight and gap. `@nocobase/app-client` exports it as `RequiredMark`, and `Label` and `FieldLabel` draw it with their new `required` prop. The Transfer to field of Delete department has it after its label, and Add price for a coding tool marks its model and prices.
- Updated dependencies [820f016]
- Updated dependencies [65b6632]
- Updated dependencies [e1c7a62]
- Updated dependencies [e9fb740]
- Updated dependencies [1952789]
- Updated dependencies [9932395]
- Updated dependencies [fc6a48b]
- Updated dependencies [e9fb740]
  - @nocobase/app-client@4.0.0-beta.29
  - @nocobase/app-server@5.0.0-beta.29
  - @nocobase/audit@3.0.0-beta.5
  - @nocobase/authorization@3.0.0-beta.4
  - @nocobase/i18n@3.0.0-beta.3
  - @nocobase/mailer@3.0.0-beta.3

## 3.0.0-beta.5

### Patch Changes

- 4e47726: Keep session preparation and shutdown error handling consistent across authentication entry points.
- 299fe15: Show the required asterisk after the label of every required field when editing a model price, changing the password or display name, editing a mail template or label, and adding a department, members or a job title.
- 89b4fcd: Show the column headings of the sign-in methods, notification channels, notification templates, delivery log, plugins and database fields lists in the same size, weight, height, padding and color as the other settings lists. Notification templates marks a channel type without a configured channel with a warning icon and tooltip instead of a second heading line, and shows its categories as lighter, shorter rows. The plugins list no longer repeats the enabled and not-enabled counts as bars inside the table.
- Updated dependencies [2632174]
- Updated dependencies [8964dc1]
- Updated dependencies [4e47726]
- Updated dependencies [4e47726]
- Updated dependencies [4e47726]
- Updated dependencies [4f91786]
  - @nocobase/app-server@5.0.0-beta.28
  - @nocobase/db@3.0.0-beta.4

## 3.0.0-beta.4

### Minor Changes

- f04a12b: Add, edit, test, enable and delete authenticators through `/api/authentication/settings/authenticators`, and turn username sign-in, command line sign-in and API keys on or off, change or restore them from their rows on the Authentication settings page. The page shows which configuration turns each sign-in method on, and tells a method that is off or could not be used from one that is not configured. A change that could cut people off from their accounts asks first, and an authenticator something else uses is not deleted. The sign-in page shows enabled authenticators without code changes through `useAuthenticatorSignInButtons()` and `useAuthenticatorSignInMethods()`, and authenticator types can add panels to the account security page. An authenticator can also manage which accounts it links to people. To adopt the hooks in an existing application, follow the authenticators section of the `nocobase-app-upgrade` Skill.

### Patch Changes

- 0059b6b: The Account and security page shows linked accounts, two-factor authentication and passkeys above the signed-in devices. A provider an authenticator configures is listed there under its sign-in page name, in the person's language, with the icon its type registers. `GET /api/authentication/providers` returns them as the optional `label` and `authenticatorType`; `name` is unchanged.
- c599f41: The prompts of the single sign-on and social sign-in guides configure `auth.authenticators` instead of `genericOAuth()` and `socialProviders`, and no longer ask for `signInButtons` or an account linking setting, which authenticators make unnecessary. For Feishu, DingTalk and WeCom, which do not follow the OIDC standard, the prompt contains an authenticator type to register in the application. The Skill describes how an application provides a type of its own.
- 021b633: Export `useSessionIdentity()` from the client entry: who is signed in as `user id:session id`, or `null` while nobody is or outside `AuthenticationProvider`, so a plugin can follow sign-in and sign-out without requiring the provider.
- c8b02a5: Pick who a data rule applies to in place and explain whom it covers, keep one primary action per page, ask before a dialog drops typed input with clearly named buttons, keep form failures beside the form, name denied pages for people instead of by route, and fix creating extraction tasks in the office flows example.
- 41becc5: Rewrite the Japanese, Korean and Russian text of Users, sign-in and account security, LDAP, Knowledge, Scheduled tasks, File storage, Plugins, table views, Demo mode, the database explorer and audit operations, and correct wrong wording in the other languages; in Knowledge, words such as "Propose", "Slug" and "Space actions" had been translated with an unrelated meaning in seven languages. The built-in password reset and email verification messages are now written in the language of the page they were requested from, in any of the twelve languages, instead of English and Chinese together; `AuthRequestOptions` takes an optional `locale` for this, and a custom `auth.passwordReset.template` is unaffected. Knowledge explains more refusals in the interface language, and Demo mode shows its dates, counts and the reason an operation failed in that language. The Plugins page shows the name and description of every built-in plugin in the twelve languages, and the table settings drawer names its close button in the interface language instead of the application's. Knowledge and Scheduled tasks no longer show the server's English message for a refusal they do not recognise, and explain missing records and missing permissions in the interface language. The LDAP connection test now says that the service account's credentials are used and that the selected user's own password is not sent, and the notices on restricted Knowledge name the space's managers.
- Updated dependencies [f04a12b]
- Updated dependencies [062ab88]
- Updated dependencies [f04a12b]
- Updated dependencies [41becc5]
- Updated dependencies [f7210cd]
- Updated dependencies [41becc5]
- Updated dependencies [41becc5]
- Updated dependencies [41becc5]
  - @nocobase/app-server@5.0.0-beta.27
  - @nocobase/i18n@3.0.0-beta.2
  - @nocobase/app-client@4.0.0-beta.28
  - @nocobase/db@3.0.0-beta.3
  - @nocobase/authorization@3.0.0-beta.3
  - @nocobase/audit@3.0.0-beta.4

## 3.0.0-beta.3

### Minor Changes

- ae95a11: Configure the ways to sign in as plain data under `auth.authenticators`: usernames, device authorization, bearer tokens, social and OIDC providers, and API keys. A change in `config.yml` or the configuration store applies on every instance without a restart, and one broken entry no longer affects the others. Plugins add their own types with `authenticatorTypesToken`, `defineAuthenticatorVariant()` and `clientAuthenticatorTypesToken`. Existing `plugins` and `socialProviders` keep working and win over an authenticator with the same id.
- 4ba202d: API keys and agents can be given the operations and system settings that used to be out of their reach; page access is not one of them. Operations that used to be reserved for signed-in people, such as changing roles, data rules, accounts, authentication, mail and model services, managing API keys, deleting approval flows and editing knowledge, are now marked sensitive or high risk instead: select-all and templates, a plugin's own included, never tick them, a high-risk one asks for a confirmation, and their endpoints accept a key or an agent that was given the action.

  A personal key that follows its owner (Same as me) takes every action its owner may take through the API, reading the user directory and high-risk actions included; only page access and browser sign-in flows stay out of its reach. An agent works with Community approvals by the approval permissions it was given and its person holds; what it does is recorded in the history as done by an agent, and what a person does in their own name, such as approving, stays closed to it. The initial permissions of a Custom personal key leave out every sensitive and high-risk action. An agent that follows its person's business permissions takes no high-risk action: give it a custom scope and select the action by name. A key or an agent that manages API keys can never give a key more than it holds itself. An agent edits or manages knowledge only when it was given `kb.knowledge/edit.*` or `manage.*` by name. It edits a skill only when it was given `agents.skills/manage` or `agents.workspace/edit.*` itself, not because its person created the skill.

  For plugin authors: declare `risk: 'sensitive' | 'high'` instead of `humanOnly`, which is for `page:*` only, and accept scoped credentials on the route with `auth.required({ scopedKeys: true })`. `Authorization.risk(resource, action)` reads an action's risk, and an issued credential's `actions()` answers what it was given. `ScopedApiKeys.templatePermissions()` still returns a template's risky actions. An ejected New personal key page calls `applyTemplate` instead of `chooseTemplate` and drops its `confirming` dialog. `HUMAN_ONLY_SETTINGS` and `HUMAN_ONLY_BUSINESSES` of the agents plugin and `HUMAN_ONLY_KEYS` and `KEY_EXCLUDED_KEYS` of the approvals plugin are gone.

### Patch Changes

- 98e3163: Let people see and change their display name in Account & security.
- 9e91683: Show the providers of the single sign-on and social sign-in guides as a single choice, give the guide's labels, copy buttons and deployment step a consistent style, and make a missing public address stand out from the note about where the value is set.
- c377b0f: Unify System settings page headers, refresh buttons, and mobile filter toolbars across core plugins and the Default template: keep `PageHeader` actions aligned on the right on every viewport with icon-only action buttons below `sm`, place one consistent outline icon Refresh button at the far right of non-form settings headers, inline the Personal API keys link into the API keys header note, remove Scheduler's disabled placeholder New task button, and collapse mobile (`< 768px`) list filter bars into a single row with a search input (or primary range selector) and a bottom filter sheet.
- 16ec355: Polish several system settings pages. Authentication renames its sign-in preview to "Sign-in page contents", since it lists both shown and hidden entries. The system key search and the MCP module search show a magnifier and a button that clears the search in one click; clearing the MCP search keeps which modules are open. "Reset to default" on Appearance and the other configuration settings is a small button with a restore icon that reads as clickable without hovering. The page size menu on Departments & members and Job titles is the same menu as the Users list, still offering 10, 20 and 50.
- Updated dependencies [9e91683]
- Updated dependencies [4ba202d]
- Updated dependencies [eac8722]
- Updated dependencies [ae95a11]
- Updated dependencies [e15894b]
- Updated dependencies [3900b4a]
- Updated dependencies [4ba202d]
- Updated dependencies [2bab457]
- Updated dependencies [ca3156c]
- Updated dependencies [23d57bf]
- Updated dependencies [3892ceb]
- Updated dependencies [ff6111f]
  - @nocobase/app-server@5.0.0-beta.26
  - @nocobase/authorization@3.0.0-beta.2
  - @nocobase/audit@3.0.0-beta.3
  - @nocobase/mailer@3.0.0-beta.2
  - @nocobase/db@3.0.0-beta.2
  - @nocobase/app-client@4.0.0-beta.27
  - @nocobase/caching@3.0.0-beta.1
  - @nocobase/i18n@3.0.0-beta.1
  - @nocobase/service-provider@3.0.0-beta.1

## 3.0.0-beta.2

### Patch Changes

- 33b859f: Clarify the Chinese copy of the invitation dialog, Account and security, Notifications and My mailboxes, and show a pointer cursor on the "Go to Preferences" and "Show runs" links.
- Updated dependencies [5964de1]
- Updated dependencies [5178479]
- Updated dependencies [482bff9]
- Updated dependencies [98d78bc]
- Updated dependencies [ccb5801]
- Updated dependencies [59fc924]
- Updated dependencies [e95ecfd]
- Updated dependencies [f45dcee]
  - @nocobase/audit@3.0.0-beta.2
  - @nocobase/app-client@4.0.0-beta.26
  - @nocobase/app-server@5.0.0-beta.25

## 3.0.0-beta.1

### Minor Changes

- 5879c10: Edit the registration, password and session settings in place on System settings › Authentication.

  - The Registration, Password & recovery and Sessions & security tabs are forms of setting cards with a save bar that appears once something changed. Saving sends only the changed settings with the configuration revision; when someone else saved first, their values are loaded and the input is kept. Leaving the page with unsaved changes asks first.
  - Self-registration, sign-in after registering, email verification, password lengths, password reset and its mailer, session lifetime and refresh, session storage, the session cookie cache and rate limiting can be changed there, and apply to new requests without a restart. Email verification is refused while the application has no verification email sender.
  - A setting an environment variable, the code or `config.locked` fixes, or every setting while the application keeps no configuration store or the reader lacks the new `Configure` permission of Authentication, shows its value as text with where it comes from.
  - Password reset and email verification send through the application mailers chosen at each email, so the first mailer added on System settings › Notifications, or a changed default, is used without a restart. The mailer select follows the default mailer unless another is chosen, and lists every other mailer once by name.
  - Email verification no longer needs code: while it is required and the code sends no verification email itself, the verification email goes out through the same mailer as password reset, in English and Chinese like the reset email. A code callback still takes precedence. Turning verification on is refused until a mailer and `app.publicOrigin` let the email be sent, and turning password recovery on is refused until something can send the reset email.
  - The Invitation emails row on Registration chooses the invitation mailer (`users.invitations.mailer`) the same way, saved with the other settings in one update and used by the next invitation.
  - Without any mailer or other sender, the mailer row shows no select, only a link to adding an email channel on System settings › Notifications, and email verification and the new Invitation emails row on Registration show the same link. A sender the deployment sets, such as `auth.email` or a legacy channel, is shown as it is.
  - The Sessions & security card of accounts that cannot sign in counts disabled users and service accounts, as Authentication refuses them and leaving out deleted accounts: "None" when there are none, otherwise the number, with disabled users linking to User management filtered to them for those who may open it. `GET /api/authentication/settings` reports them as `security.blockedAccounts`.
  - When saving is refused, the reason the server gives shows under the setting it names, and a reason no setting holds is listed in the save bar.
  - The Sign-in methods tab lists the methods in a table like the other settings tables, with the status badges they use.
  - `PATCH /api/authentication/settings` saves the settings, and `GET /api/authentication/settings` reports for each setting whether it is `editable`, the mailers password reset can use, and the `configuration` revision.
  - The "How to change" snippets and the explanations under each setting are gone: the setting names, controls, options and units say what they do, and only the problems at the top, input errors and where a fixed value comes from remain.

### Patch Changes

- dda452b: Harden the authentication boundary. Disabled and deleted accounts are refused on every `/api/auth/*` endpoint, whatever credential they present, and neither the session cookie cache nor a shared cache's copy of the session keeps a revoked session or a disabled or deleted account signed in, including on Better Auth's own `/get-session`. Better Auth's rate limits and session IP addresses use the address anchored to the connection peer, so forged forwarding headers no longer bypass sign-in limits and direct connections no longer share one bucket; invalid `trustedProxies` entries stop startup. Trailing slashes no longer skip the audit, which now also records password reset requests, email changes, account deletion, session revocation, account linking, provider sign-ins, device, two-factor and passkey operations, and the ID of created or revoked API keys. Better Auth logs follow the application log level with their details redacted. In production the initial administrator seed refuses to run without `users.initialAdmin` or with the example password, and the initial password must respect the configured password lengths; installations that already ran this seed see a checksum warning on the next `nocobase db apply`, which `nocobase db repair` clears. Every key in `auth.secrets` must be non-empty and not the example placeholder. OAuth tokens are encrypted at rest by default, Better Auth uses the cache as secondary storage only when the cache is shared between instances, every password reset ends earlier sessions and live connections, reset links issued before the password last changed stop working, an administrator's password reset, disable or deletion removes pending reset links, a link sent before an account was disabled stays invalid after it is enabled again, whatever the configured link lifetime (a new `lastDisabledAt` column on users records when each account was last disabled; the upgrade fills it in for accounts that are disabled at that time), and changing a user's email asks for verification again. The API documentation refuses issued credentials such as agent run tokens, and the username availability check requires a sign-in while sign-up is closed.
- 7643de5: System settings › Authentication no longer reports single sign-on or social sign-in as on when its providers lack required settings. A provider configured without its client id or client secret, or a `genericOAuth()` provider without a discovery or authorization URL, is now named on its row with what it lacks, and the row shows "Incomplete" while no provider is complete. `GET /api/authentication/settings` reports this as the `incomplete` status and the new `incompleteProviders` field.
- af5da5b: Keep people signed in when a session read fails with a server error, a rate limit or a lost connection, and keep a signed-in page mounted while the session is read again. Changing the password with "Sign out of other devices" now takes the new session in place, so this device stays marked current and realtime follows it. The device list says to sign in again instead of offering a retry that keeps failing, the password actions ignore a second submit, and a `redirect` with control characters no longer breaks sign-in. The unused `redirectTo` option of the password sign-in and registration actions is removed, error messages no longer load every English page message, and the skill and README now match Better Auth 1.7 and the current permission model.
- 85b372e: Keep authentication filters scoped, match literal text across databases, and guard concurrent account updates.
- 85b372e: Recognize multiple generic OAuth registrations and list only complete providers with their type for account linking.
- 85b372e: Isolate people from service accounts in user management, defer session changes until commit, and index active directory searches.
- ebf826a: Close plugin dialogs, sheets and confirmations with the mobile Back gesture, show the backdrop of confirmations opened inside another dialog, enlarge their close buttons on phones, and let the Agents conversation details be swiped closed.
- af5da5b: Signing out now leaves the signed-in pages as soon as the server confirms it, even when the next session read fails, and a password change that signs out other devices keeps this device marked current until its new session can be read. `useAuthentication()` adds `signedOut()`, `adoptSession(token)` and `pendingSessionToken`.
- 3b3e2a0: Fix invitation identity checks and concurrent state changes, large role filters, scoped account creation and preference updates. Clean up deleted users' preferences and direct role assignments.
- 6bd3106: Reorder the System settings categories and built-in pages so `/settings` opens User management first, with no dividers and `systemSettingsMenu` left `undefined` by default so custom categories follow `navigation.order`. The built-in categories are now ordered `account`, `ai`, `messages`, `automation`, `data`, `application`, `system`; the built-in plugins give their settings pages explicit orders; File storage and the Database Explorer move to Data and files; and MCP access moves into the AI submenu between Skills and Usage. Every settings URL, route id and page grant is unchanged; `MCP_SETTINGS_CATEGORY` from `@nocobase/app-plugin-agents/client/routes` is deprecated and now names the AI category.
- cf23bfe: Start all NocoBase 3 packages below `3.0.0` on the `3.0.0-beta.x` version line (beginning at `3.0.0-beta.1`) to avoid confusion with NocoBase 2 and avoid `0.x` semver caret breaks after exiting prerelease, and republish `>=3.0.0` packages against the updated workspace dependency ranges.
- Updated dependencies [d1ce77c]
- Updated dependencies [dda452b]
- Updated dependencies [66f2678]
- Updated dependencies [91c033b]
- Updated dependencies [85b372e]
- Updated dependencies [94a6905]
- Updated dependencies [ec289b2]
- Updated dependencies [ebf826a]
- Updated dependencies [94a6905]
- Updated dependencies [fbd0875]
- Updated dependencies [6bd3106]
- Updated dependencies [cf23bfe]
  - @nocobase/app-server@5.0.0-beta.24
  - @nocobase/db@3.0.0-beta.1
  - @nocobase/app-client@4.0.0-beta.25
  - @nocobase/audit@3.0.0-beta.1
  - @nocobase/authorization@3.0.0-beta.1
  - @nocobase/caching@3.0.0-beta.1
  - @nocobase/i18n@3.0.0-beta.1
  - @nocobase/mailer@3.0.0-beta.1
  - @nocobase/service-provider@3.0.0-beta.1

## 3.0.0-beta.0

## 2.0.0-beta.35

### Minor Changes

- e7729f6: Add batched person lookups, historical names, filtered directory pages and counts, and transactional hooks for single and bulk account removal.

### Patch Changes

- Updated dependencies [5b4ae76]
- Updated dependencies [88259c1]
- Updated dependencies [56e12f7]
- Updated dependencies [56e12f7]
- Updated dependencies [1e23ad0]
- Updated dependencies [e7729f6]
- Updated dependencies [fca1cdf]
- Updated dependencies [eb4004e]
- Updated dependencies [7a3c815]
  - @nocobase/audit@0.1.0-beta.4
  - @nocobase/app-server@5.0.0-beta.22
  - @nocobase/app-client@4.0.0-beta.23
  - @nocobase/db@1.0.0-beta.35

## 2.0.0-beta.34

### Patch Changes

- d9fd004: Open the single sign-on, social sign-in, two-factor and passkey guides from System settings › Authentication again. "How to enable" changed the address but kept showing the settings page. An application that replaces or ejected the Authentication page has to place `<Outlet />` from `react-router` at the end of it to show the guides.
- Updated dependencies [6dfdd78]
- Updated dependencies [9190175]
- Updated dependencies [1f2e5ee]
- Updated dependencies [dd7aa0a]
  - @nocobase/app-client@4.0.0-beta.22
  - @nocobase/app-server@5.0.0-beta.21
  - @nocobase/i18n@2.0.0-beta.4
  - @nocobase/authorization@1.0.0-beta.21

## 2.0.0-beta.33

### Patch Changes

- 5339f7b: Signed-in users enter the application without waiting for the WebSocket connection. Sign-in, sign-out and account switches still reconnect it as the current identity in the background, first permission and page reads go over HTTP at once instead of waiting up to ten seconds for a slow or blocked connection, and a later acknowledgement still revalidates permissions and refreshes data. The Default template replaces the full-screen "Unable to connect" page with a non-blocking warning notice below the header for offline devices and connections that cannot open, with a Retry now action, and hides it when the network recovers. On a phone the notice keeps to one line and unfolds to show its full message.
- 0eecfbe: Answer `400 INVALID_ARGUMENT` with reason `INVALID_USERNAME` and a field violation on `username` when creating a user, editing a user or accepting an invitation with a username that breaks the username rules, instead of a 500. The New user, Edit user and invitation forms now state the username rules under the field, check them before sending, show the server's refusal under Username, and explain a save whose result is unknown with a Retry action that sends the original input again. Only a retry refused for a reason that proves the first save was never made (an invalid or taken username, email or password) frees the form for a corrected save; any other refusal keeps the original operation key and points to the Users list. A reopened form asks to check the list before saving anew. The invitation page locks the details while an acceptance's result is unknown, retries only that request, and sends the invitee to sign in when the retry finds the account already created.
- Updated dependencies [5339f7b]
- Updated dependencies [e63ec2e]
- Updated dependencies [6961ba4]
- Updated dependencies [55ceadd]
  - @nocobase/app-client@4.0.0-beta.21
  - @nocobase/app-server@5.0.0-beta.20

## 2.0.0-beta.32

### Minor Changes

- 718e9b2: A plugin that configures a single sign-on or social provider for its own use can now hide it with `signInMethodsToken`'s `hideProvider(providerId)`: the Authentication settings page and `GET /api/authentication/providers` leave it out, so it is not shown as a configured provider, does not turn the single sign-on row on and is not offered for linking in Account and security. The plugin adds its own row with `add()` to show its status.

  The Authentication settings page keeps Add a provider on the single sign-on and social rows once they are on, links to User management only for those who may read users and points to the row actions there, copies each configuration example with one click, translates its comments and notes every value an environment variable sets, and shows a spinner on Retry while the settings are read again. The single sign-on, two-factor and passkey guides lead their breadcrumb through Authentication, and stay available when the Authentication page is replaced or ejected; the single sign-on guide names social sign-in in its title and breadcrumb when it guides one, starts over when the address switches between the two, and translates the Feishu, DingTalk and WeCom presets and the comments of its configuration example. A method's database migration is shown as a translated note beside its code (`configNote` in `GET /api/authentication/settings`). The menu uses its own icon, the pages use the shared page container and header (`SettingsPage` stays exported for ejected pages), and every language now translates the whole plugin.

  Account and security only offers Change password once it knows the person has a password, empties the Change password dialog when it is cancelled, ignores a password change answered after the dialog was closed and sends no second change until the first is answered, shows a spinner, an error and a retry while devices, linked accounts or providers load or fail instead of listing every provider as not linked, and stops acting on a list whose refresh failed until it is read again, re-enables Link when linking returns no address, asks before unlinking an account and before signing out of all other devices, and explains `SESSION_NOT_FRESH`, `ACCOUNT_NOT_FOUND` and `APP_ACCESS_DENIED`. The authorization plugin binds the new `authenticationPermissionCheckToken`, through which these pages check permissions.

- 218da73: Let an application declare which sign-in methods its sign-in page renders with `authentication({ signInMethods })`. The Authentication settings page then lists those under the name the application configured, such as LDAP's `ldap.label`, and marks an enabled method the sign-in page does not show. A method can also give its entry's default name (`entryTitle`), and the page shows the id to declare beside a method it marks as not shown.
- 6b96db6: Add `Auth.withTransaction(transaction, work)`, which gives trusted server code typed operations to find, create, link, update and lock users and accounts in a transaction it owns, with the authentication hooks applied.

### Patch Changes

- 2dbf444: Record LDAP sign-ins in the audit log and describe them as public in the API document.
- 52a582f: The "What the sign-in page shows" panel on the Authentication settings page now lists an enabled sign-in method that another plugin adds to the sign-in page, such as a platform's own single sign-on, instead of reporting that no third-party sign-in buttons are shown.
- 585f28e: Report missing configuration sections required by registered server plugins and their providers during configuration checks.
- 585f28e: Enable validated scalar overrides for client settings, locale, logging, API limits, authentication, agents and mail. Refresh client settings on the next page request and restrict concurrency writes to the default backend selector.
- d39a6af: Separate settings page access from API operations, migrate saved grants, and restrict sensitive operations to signed-in people. Agent run tokens can read Knowledge documents and propose changes when authorized. They can no longer edit documents directly, manage permissions, or accept or reject proposals, even when acting for the initiator.

  Stop all replicas before applying the authorization migration and restart them together.

- b0bb42e: Separate the Users page from account actions, enforce record scopes on directory queries and account changes (including previously ejected write routes), and require a sign-in session for personal preferences.
- de55a43: User management now invites people, resets passwords and deletes users from `/settings/users`. Holders of the invite grant get an Invite users dialog, which takes several addresses and the roles the new accounts get and shows each address's result with a link to copy when no email went out, and the open invitations under the list, each with Copy new link for its inviter, Resend email and Revoke. Revoking an invitation is now audited and logged as a security event. The dialog waits for the roles an invitation gives by default before sending and offers a retry when they fail to load, and the original inviter of an invitation with roles is offered Resend email and Copy new link only while they may still assign roles. The row menu adds Edit, Reset password, with a show-password button and the application's password length, where a retry after an unknown outcome sends the password first entered, and Delete, offered only when the application configured user deletion (`GET /api/users/options` now reports `deletionEnabled` and `passwordPolicy`) and never for the viewer's own account.

  The list shows the username and creation date, shows roles as labels with a "+N" for the rest, sorts by name, email or creation date, has a refresh button, and shows one card per user with a Sort menu on a phone. `GET /api/users` accepts `sort=email` and `sort=createdAt`, and the account service's list sorts by them.

  Confirmation dialogs no longer nest a paragraph inside a paragraph, forget the last error when reopened, keep their text while closing, and enabling a user is no longer styled as destructive. Errors name the actual reason, such as disabling the last account that holds a required role or a protected role, instead of saying the input is invalid, and an email or username conflict marks that field. The New user and Edit user forms use the list's read of the role options instead of reading them again and shows one error when they fail, explains when the viewer may create users but not assign roles, and the Edit user form no longer marks the roles as required. The roles hint mentions the access every signed-in user keeps when the application grants it. Emails are checked after trimming, the success message uses the saved name, and the Simplified Chinese status reads 已禁用 consistently.

- 9dc1490: Show automatic sign-in and model token limits with their actual values, editor types and pending restart paths. Allow administrators to read explicitly declared non-secret scalars without publishing them to anonymous users.
- Updated dependencies [ead00ec]
- Updated dependencies [585f28e]
- Updated dependencies [8bc0034]
- Updated dependencies [1931318]
- Updated dependencies [eecdac1]
- Updated dependencies [4220c5e]
- Updated dependencies [e3c0f34]
- Updated dependencies [a2cc867]
- Updated dependencies [2f0b273]
- Updated dependencies [957e1b5]
- Updated dependencies [585f28e]
- Updated dependencies [120b31c]
- Updated dependencies [723f1ba]
- Updated dependencies [18a8c01]
- Updated dependencies [0d02342]
- Updated dependencies [0be93bb]
- Updated dependencies [1d0fb8d]
- Updated dependencies [585f28e]
- Updated dependencies [684ba17]
- Updated dependencies [4af2f32]
- Updated dependencies [bfc4951]
- Updated dependencies [5e0c017]
- Updated dependencies [585f28e]
- Updated dependencies [90fffb1]
- Updated dependencies [ff23220]
- Updated dependencies [088dac0]
- Updated dependencies [e3c0f34]
- Updated dependencies [9fcbd08]
- Updated dependencies [b8f2103]
- Updated dependencies [9dc1490]
  - @nocobase/audit@0.1.0-beta.3
  - @nocobase/app-server@5.0.0-beta.19
  - @nocobase/app-client@4.0.0-beta.20
  - @nocobase/mailer@1.0.0-beta.4
  - @nocobase/db@1.0.0-beta.34
  - @nocobase/authorization@1.0.0-beta.20

## 2.0.0-beta.31

### Patch Changes

- 6ae54eb: Declare which configuration paths are writable, how changes apply, which paths are secret, and which fields each driver accepts. Export those declarations and path types in a value-free build manifest, and report fields that do not belong to the selected variant.
- Updated dependencies [f919569]
- Updated dependencies [6ae54eb]
- Updated dependencies [a74b558]
- Updated dependencies [ab409f6]
- Updated dependencies [f5a9a0d]
- Updated dependencies [4462812]
- Updated dependencies [975ab9d]
- Updated dependencies [f05b7c4]
- Updated dependencies [f54df1b]
- Updated dependencies [6ce66a2]
- Updated dependencies [14b10c0]
  - @nocobase/app-server@5.0.0-beta.18
  - @nocobase/db@1.0.0-beta.33
  - @nocobase/audit@0.1.0-beta.2
  - @nocobase/caching@1.0.0-beta.6
  - @nocobase/service-provider@0.1.0-beta.3
  - @nocobase/app-client@4.0.0-beta.19

## 2.0.0-beta.30

### Minor Changes

- 0709d4e: Publish editable source for API key, authentication and authorization settings pages and API endpoints, so applications can eject and customize them while keeping their existing routes and access policies.

### Patch Changes

- Updated dependencies [c48fc3c]
  - @nocobase/app-server@5.0.0-beta.17
  - @nocobase/app-client@4.0.0-beta.18

## 2.0.0-beta.29

### Patch Changes

- d42346c: Retire the Examples application template. `@nocobase/app-template-examples` is no longer published, and `create-app` drops the `examples` template alias, so `--template examples` no longer names a template; `default` is the open-source template. The Default template, the Skills shipped with the application, library and plugin packages, and the comments in the server, CLI and database driver packages no longer refer to the Examples template.
- Updated dependencies [246e624]
- Updated dependencies [d42346c]
  - @nocobase/app-server@5.0.0-beta.16

## 2.0.0-beta.28

### Patch Changes

- e564cf0: Speed up application builds and type checks with native TypeScript and incremental checking. Keep the TypeScript 6 compiler API available and avoid loading server-only types through browser-facing demo, authentication, and file contracts.
- bb3f461: Use type-aware Oxlint without installing ESLint and edit plugin registrations independently of the application’s TypeScript version.
- 91beb98: Use a shared TypeScript project graph for framework builds and keep incremental build metadata outside the published packages.
- Updated dependencies [bb3f461]
- Updated dependencies [16eddb5]
  - @nocobase/app-client@4.0.0-beta.15
  - @nocobase/app-server@5.0.0-beta.13
  - @nocobase/db@1.0.0-beta.32
  - @nocobase/audit@0.1.0-beta.1
  - @nocobase/caching@1.0.0-beta.5
  - @nocobase/i18n@2.0.0-beta.2
  - @nocobase/service-provider@0.0.2-beta.2

## 2.0.0-beta.27

### Patch Changes

- 888bca5: Configure audit body capture and additional redaction in application YAML. Body capture defaults to off, and target resolution can use any available context without reading disabled bodies. Application and route redaction use `{ fields, paths }`.
- 1952789: Declare whether each product plugin is enabled by default, preinstalled only, available separately, or deprecated.
- cf23bfe: Stop publishing CHANGELOG.md in the package; the changelog stays in the repository.
- Updated dependencies [888bca5]
- Updated dependencies [c1f20c6]
  - @nocobase/audit@0.1.0-beta.1

## 2.0.0-beta.26

### Patch Changes

- 52d0b0d: Configure audit capture for application operations and send events to multiple named destinations, including JSON Lines files. Configuring a destination enables explicitly declared audit operations by default. Audit uses the application authentication settings for its trusted proxies and forwarded IP headers.

  The official templates assemble auditing with `AuditProvider` and ship the file driver. Custom application composition roots can add the provider and the audit configuration factory when they use audit routes or transports. Applications using only `@nocobase/app-server` can start without the audit package.

  Built-in audit operations store English default names and translation keys. The official templates load Repository labels in the viewer's language, and JSON Lines keeps the original event names. Separate labels identify assigning and removing permission sets and enabling and disabling users and keys.

- 1b92cdb: Use ampersands in English settings navigation labels, including “Roles & permissions” and “Workflows & automation”.
  Use “角色与权限” for the Simplified Chinese roles and permissions label.
- 78bdca8: Use “Authentication” in English and “身份认证” in Simplified Chinese in navigation, page headings and permission settings.
- 87e3dac: Apply the authentication proxy rules to anonymous verification sends, give signed-in users their own send quota, and preserve the old-phone credential when the new-phone code is incorrect.
- Updated dependencies [cc0bf33]
- Updated dependencies [4561d5f]
- Updated dependencies [52d0b0d]
- Updated dependencies [c12d990]
- Updated dependencies [1b92cdb]
- Updated dependencies [1b92cdb]
- Updated dependencies [1b92cdb]
- Updated dependencies [9acf418]
  - @nocobase/app-server@5.0.0-beta.12
  - @nocobase/db@1.0.0-beta.31
  - @nocobase/audit@0.1.0-beta.0
  - @nocobase/app-client@4.0.0-beta.14

## 2.0.0-beta.25

### Minor Changes

- 29c62bd: Expose the active authentication transaction connection so server extensions can commit or roll back their database changes together with authentication.

### Patch Changes

- Updated dependencies [300f760]
- Updated dependencies [28a7606]
- Updated dependencies [8ff2df3]
  - @nocobase/app-client@4.0.0-beta.13
  - @nocobase/app-server@5.0.0-beta.10

## 2.0.0-beta.24

### Minor Changes

- a6b9b74: Add two settings pages to the authentication plugin. System settings › Accounts › Sign-in and authentication (`/settings/authentication`) shows the effective sign-in methods, registration, password, password recovery and session settings, where each value comes from (environment variable, `config.yml`, code or default), the problems to fix such as password recovery being off or `app.publicOrigin` missing, a "How to change" snippet per section, and a "How to enable" guide for single sign-on, social sign-in, two-factor authentication and passkeys that builds the callback URL where one is needed and an editable prompt for a development agent to turn the method on in the application's repository; it is read-only and saves nothing. Personal settings › Account › Account and security (`/me/security`) lets every signed-in person change their password, sign out of other devices, see and sign out command-line and browser sessions, and link or unlink single sign-on and social accounts through Better Auth's own endpoints. Applications replace either page with `authentication({ settingsComponentLoader, accountSecurityComponentLoader })` or `routeComponentOverrides`, and name the providers their sign-in page shows a button for with `authentication({ signInButtons })`.

  The authentication plugin adds `GET /api/authentication/settings`, which needs the new `authentication.settings` settings item's `read` action and never returns a secret, signing key, client secret or mail credential, and `GET /api/authentication/providers`, the providers a signed-in person can link. Other plugins add rows to the page's sign-in methods with `signInMethodsToken`; the API keys plugin adds its API keys row. The authorization plugin declares the `authentication.settings` item and binds `authenticationSettingsAccessToken`. The templates' `config.example.yml` points to the new page.

### Patch Changes

- a6b9b74: A Permission Set protected by name stays its owner's even under another owner's protected key prefix, whichever is registered first, so an application whose root or default set is named in a reserved prefix still starts; a prefix protection may also leave named keys alone (`except`). Deleting a user whose deletion was interrupted after the account was marked deleted finishes the remaining cleanup instead of doing nothing.
- a6b9b74: Declare the plugin's title and one-line description in English and Chinese under `nocobase` in `package.json`, which the App Foundation plugins page lists it by.
- Updated dependencies [a6b9b74]
- Updated dependencies [a6b9b74]
- Updated dependencies [a6b9b74]
- Updated dependencies [a6b9b74]
- Updated dependencies [a6b9b74]
- Updated dependencies [a6b9b74]
- Updated dependencies [a6b9b74]
- Updated dependencies [a6b9b74]
- Updated dependencies [a6b9b74]
- Updated dependencies [1048669]
  - @nocobase/app-client@4.0.0-beta.12
  - @nocobase/caching@1.0.0-beta.5
  - @nocobase/app-server@5.0.0-beta.9
  - @nocobase/db@1.0.0-beta.30
  - @nocobase/i18n@2.0.0-beta.2
  - @nocobase/service-provider@0.0.2-beta.2

## 2.0.0-beta.23

### Patch Changes

- 8647bb2: Return visitors to the original application path, query and fragment after signing in.

## 2.0.0-beta.22

### Patch Changes

- b33e134: Upgrade Better Auth and its API key integration to 1.7.21 with aligned runtime dependencies. Keep password reset eligibility checks inside the active authentication transaction.
- Updated dependencies [dd0a34f]
  - @nocobase/mailer@1.0.0-beta.3
  - @nocobase/app-server@5.0.0-beta.5

## 2.0.0-beta.21

### Patch Changes

- 1952789: Update authentication, editor, and validation dependencies to patched releases.
- Updated dependencies [44bf26a]
- Updated dependencies [1952789]
  - @nocobase/app-server@5.0.0-beta.5

## 2.0.0-beta.20

### Minor Changes

- 7508a76: Move the password-reset mailer reference from auth.email.mailer to auth.passwordReset.mailer. Update existing references directly; the old field is no longer accepted. Keep private inline SMTP/Resend settings, existing environment mappings, callbacks and default sender selection.
- a2a6385: Add Russian (ru-RU) and Korean (ko-KR) to the plugins Studio uses, and correct terminology in their existing translations: an issue is a task (it was translated as a magazine issue or a problem in several languages), a runtime is an execution environment, Agent and My Agent stay consistent, and an issue's executor and the backlog status read correctly. The remaining English strings in the agents plugin's translations are translated. Calendars follow Russian and Korean, and a browser asking for Traditional Chinese (zh-HK, zh-Hant-TW) now lands on zh-TW instead of zh-CN.

### Patch Changes

- Updated dependencies [fb4659d]
- Updated dependencies [1cda4c3]
- Updated dependencies [7d970d6]
- Updated dependencies [bb1dff2]
- Updated dependencies [a2a6385]
  - @nocobase/app-server@5.0.0-beta.2
  - @nocobase/db@1.0.0-beta.26
  - @nocobase/i18n@2.0.0-beta.2
  - @nocobase/app-client@4.0.0-beta.9

## 2.0.0-beta.19

### Patch Changes

- 78bdca8: Sign in new accounts by default in application templates, warn about ambiguous registration configurations, and expose request acceptance for neutral unsigned-in feedback.
- Updated dependencies [9998ac4]
- Updated dependencies [87f1ea5]
- Updated dependencies [6507d01]
  - @nocobase/app-client@4.0.0-beta.8
  - @nocobase/app-server@5.0.0-beta.1

## 2.0.0-beta.18

### Minor Changes

- 4411984: Configure named application mailers once for password reset, user invitations and email notifications. App-server validates `mailers`, adds explicit environment mappings and a private startup snapshot, and registers a `MailSenderFactory` from which Authentication, Users and each email notification channel create their own exclusive sender and close it after stopping their own work, so closing one never affects another. Legacy inline senders, channel selection and standalone Auth, Provider factories and hand-composed hosts keep working without new arguments. New applications can send reset and invitation emails without installing Notification. Restart after changing email configuration; configuration reload does not hot-switch active senders.

### Patch Changes

- 9933a9a: Allow applications to define issued-credential admission consistently with their command policies. Support run-authenticated project creation, activity and label reads, issue uploads and project resources. Restrict comment edits and deletions to the authenticated originating run, and accept run credentials when reading a release.

  Apply the same trusted application admission to knowledge and owner-checked conversation routes without bypassing their business permissions or ownership checks.

  Check issue visibility before collecting plan rehearsal baselines so a refused row cannot disclose hidden issue fields or dependency identifiers.

- cf23bfe: **Breaking:** Remove the deprecated `@nocobase/app-server/mailer` entry and its `Mailer`, `mailerToken`, `createMailer`, `MailerProvider`, and notification configuration exports. Replace `MailExecutions.close(waitMs)` and `drain()` with `stop()` and `wait()`; transport `close()` now cancels supported network work and waits for its original completion without a nested timeout. Application owners must apply the outer shutdown budget. Create exclusive senders with `@nocobase/app-server/mailers` and declare notification config with `@nocobase/app-plugin-notification-providers/config`. Existing inline SMTP/Resend YAML, environment mappings, and provider/channel APIs remain supported.

  Default and Examples now show `mailers.default: system` and explicitly map `MAILERS_SYSTEM_*`; the example configuration remains empty at runtime. The previous `MAILERS_TRANSACTIONAL_*` sample prefix was not published. Applications may still choose any valid mailer name and custom environment prefix.

- Updated dependencies [6cc8acf]
- Updated dependencies [5934070]
- Updated dependencies [1e018f1]
- Updated dependencies [cf23bfe]
- Updated dependencies [4411984]
  - @nocobase/app-client@4.0.0-beta.7
  - @nocobase/caching@1.0.0-beta.4
  - @nocobase/db@1.0.0-beta.25
  - @nocobase/app-server@5.0.0-beta.0
  - @nocobase/mailer@1.0.0-beta.2

## 2.0.0-beta.17

### Patch Changes

- 88d35b8: Wait for both permission topics on each connection identity preparation while preserving HTTP fallback.
- cf23bfe: Move Redis realtime broadcasting to the commercial Realtime Redis plugin. Register its Server plugin before selecting Redis in an application, or import the standalone broker from its `/broker` entry. Preserve the Memory default, service identity, authorization and recovery protocol, and republish runtime consumers against the new host and realtime major versions. Install the compatible commercial cohort before deploying the final removal.
- Updated dependencies [88d35b8]
- Updated dependencies [83f28b1]
- Updated dependencies [cf23bfe]
  - @nocobase/app-client@4.0.0-beta.6
  - @nocobase/app-server@4.0.0-beta.0

## 2.0.0-beta.16

### Minor Changes

- b6934ad: Add an independent SMTP or Resend sender for password recovery with private environment configuration, bounded execution and legacy channel compatibility.

### Patch Changes

- b6934ad: Resolve deprecated password recovery channels inside Authentication and use its own transport and execution lifecycle for both built-in senders. Explicitly enabled legacy applications with valid email channels no longer need a host MailerProvider or installed notification/mailbox plugin. Keep custom callback priority, opt-in requirements, safe diagnostics and single-submission behavior. Remove unused host mailer registrations from templates and fixtures; the published host API remains frozen for external consumers. Keep sender selection and deprecation diagnostics on the main Authentication instance, without repeating them for transaction-bound administration instances.
- Updated dependencies [d3f0c92]
- Updated dependencies [a0b4568]
- Updated dependencies [12b1f64]
- Updated dependencies [b6934ad]
- Updated dependencies [5ce4a7c]
- Updated dependencies [b6934ad]
- Updated dependencies [171f7fb]
  - @nocobase/app-client@4.0.0-beta.5
  - @nocobase/app-server@3.0.0-beta.5
  - @nocobase/db@1.0.0-beta.24
  - @nocobase/mailer@0.1.0-beta.1

## 2.0.0-beta.15

### Patch Changes

- 25e7bd3: Make Member a visible, editable creation default and honor explicitly empty role lists. Initialize new person accounts transactionally across existing creation paths. Preserve existing Member grants and users through a new transactional seed before removing the global assignment, without restoring later role removals. Keep protected administrators and authenticated account basics unchanged.

  Stop old account writers and upgrade Authentication, Authorization, and Users together before applying database tasks and reopening traffic. Existing applications must also merge the updated template user pages and translations; plugin upgrades do not replace application-owned source. Restore a database backup with matching old packages if rollback is required.

## 2.0.0-beta.14

### Minor Changes

- 756f3df: Offer every enabled person account through Demo Mode quick sign-in and automatically sign anonymous home-page visitors in as an existing Super Admin. Preserve existing sessions, account passwords and permissions. Add trusted server session creation to Authentication so Demo Mode no longer depends on dataset ownership or known passwords. Preload and share the account list so the account submenu opens immediately on hover, including when the floating entry is hidden.

## 2.0.0-beta.13

### Patch Changes

- 0c5c4ff: Isolate language sessions and all default authentication cookies by the complete public application mount path, including root and nested applications. Preserve port isolation and explicit cookie configuration. Fix template root-path configuration and share a cookie-name-safe path encoder.

  Visitors using default authentication cookie names must sign in again after upgrading. Old cookies and server records are neither migrated nor deleted; records expire normally, and rolling back can recognize old logins again. Explicit names and prefixes remain unchanged and must be unique across applications with overlapping paths.

  Existing applications must merge the updated `server/config/session.ts` and root-path handling in `server/config/app.ts` into their own source as well as upgrade dependencies; dependency updates alone do not replace copied template configuration. See the application cookie isolation guide in the upgrade Skill for the exact edits and verification steps.

- Updated dependencies [0c5c4ff]
- Updated dependencies [0c5c4ff]
  - @nocobase/app-server@3.0.0-beta.3
  - @nocobase/app-client@4.0.0-beta.2

## 2.0.0-beta.12

### Patch Changes

- 1952789: Complete all ten supported languages in plugin and example plugin catalogues, including model suggestions and test Web Push notifications. Align calendars and invitation emails, support locale-specific plural forms, and validate resource loading and formatting.

  Correct joined translation text and distinguish configuration save actions, refund stages, and domain-specific operation labels.

- Updated dependencies [1952789]
  - @nocobase/i18n@2.0.0-beta.1
  - @nocobase/app-client@4.0.0-beta.0

## 2.0.0-beta.11

### Patch Changes

- 1952789: Require explicitly declared realtime topics and authorize dynamic resources before subscription and delivery. Isolate the server core behind a broker contract, retain the application adapter and service tokens, and handle asynchronous publication throughout plugins and examples. Add acknowledged browser subscriptions, bounded recovery and heartbeat handling, shared React refresh helpers, original-session revalidation, transport limits, and usage documentation. The included adapter remains in-process; events are transient and clients recover by refetching after acknowledgement.
- 7afd595: Remove Refine from the client runtime

  The application shell no longer mounts Refine. `@nocobase/app-client` drops `app.refine`, `app.refineConfig`, `AppClientRefineConfig`, `AppClientRefineRegistry`, `AppClientRefineSetters`, `AppClientRefineSetterValue` and the provider-context methods `runWithProviderContext` and `runWithProviderContextAsync`, which existed only to attribute Refine settings to the provider that made them. Nothing in the repository read what was registered there: a title set through `app.refine.setOptions` never reached the page, and Refine resources never produced a menu entry.

  Refine also created the TanStack Query cache that pages read through `useQueryClient()`; `AppClientProviders` now creates it in the same place, the same way, so pages and plugins behave as before. `@tanstack/react-query` becomes a peer dependency of `@nocobase/app-client` and joins the identity-sensitive packages that plugins must declare as peers.

  `@nocobase/i18n/client` drops `createRefineI18nProvider`, `CreateRefineI18nProviderOptions` and `RefineI18nProvider`. `@nocobase/app-plugin-repository-example` drops its Client ServiceProvider and the `./client/providers` export, which only registered Refine resources.

  `nocobase build` builds the client with `vite build` instead of `refine build`, and `@nocobase/app-cli` no longer lists `@refinedev/cli` as an optional peer. The Default and Examples templates remove every `@refinedev/*` development dependency. The development and plugin Skills no longer mention Refine, and the upgrade Skill explains how an existing application removes its `this.app.refine` calls and Refine packages.

- Updated dependencies [1952789]
- Updated dependencies [1952789]
- Updated dependencies [1952789]
- Updated dependencies [1952789]
- Updated dependencies [1952789]
- Updated dependencies [7afd595]
  - @nocobase/app-client@4.0.0-beta.0
  - @nocobase/app-server@3.0.0-beta.0
  - @nocobase/i18n@2.0.0-beta.0
  - @nocobase/caching@0.1.0-beta.3
  - @nocobase/db@1.0.0-beta.21
  - @nocobase/service-provider@0.0.2-beta.2

## 2.0.0-beta.10

### Minor Changes

- c0b7537: Prepare the signed-in realtime identity before mounting template pages to avoid repeated loading after login. Expose session preparation and retry state, and show a retryable connection error with sign-out when initialization times out. Keep runtime permission invalidation and session isolation.

### Patch Changes

- eb4b081: Include application-owned user and role administration in the application templates, with dynamic permission categories, scope controls, independently saved role assignments and conflict-safe role updates. Add authorized latest-user reads and stable server-side name sorting. A new reversible authorization migration adds a revision token to existing permission sets; clients may supply the token to reject stale updates atomically while existing callers remain compatible.

  Deliver administration automatically whenever an application uses configurable capabilities, including process definitions, standard diagrams, supported parameters and authorized execution history. Refresh the shared process canvas and installed lifecycle examples with semantic node cards, execution status, a dotted background and accessible viewport controls. Refine the cards with type icons and separate status footers, parameter badges, outlined edge labels, motion-aware active transitions and canvas summaries; reserve space for controls when sizing the graph.

  Keep bare Default applications Home-only. Supply reusable administration routes and reconcile core user and permission management and additional settings throughout development according to the business capabilities actually used, independently of the iteration number. Examples registers the prepared settings because it already contains business features.

  Ship a standard TanStack Table v8 DataTable and companions in both application templates, including controlled server pagination and sorting. Reuse it in user administration and instruct application agents to reuse the provided implementation and repair incompatible dependencies instead of substituting custom table engines.

  Proactively declare configurable business thresholds and reviewer rules during process development without requiring an explicit user prompt. Reconcile validated, authorized parameters and diagram bindings throughout iteration, preserve snapshot and task semantics, and expose real transition-bound configuration in the shared diagram.

  Extend capability-driven administration guidance to non-workflow business parameters, dictionaries, document numbering, operation records, organization relationships, enabled authentication features, notifications, integrations, document processing, AI/knowledge and shared business defaults. Include concrete persistence, authorization, concurrency and acceptance contracts, while preserving Home-only creation and deployment-owned configuration.

  Standardize process administration as a directory-first DataTable even for a single process, with process-scoped definition, explicit node configuration and execution records. Reconcile additional registered processes into the same directory, validate process identifiers and permission scopes server-side, and preserve list navigation state.

  Compact the shared permission editor into resource rows with wrapping action checkboxes, adjacent scope selectors and optional atomic visible-group selection. Synchronize both templates and document source upgrade integration without overwriting application-specific grants or role policies.

  Improve process readability with optional node descriptions and configuration actions, an initial readable zoom bound, overview navigation and focus-driven panning. Document bounded-canvas composition and explicit full-definition access when technical paths are hidden.

  Render single-action page permissions as one title checkbox, omit redundant per-resource counters and bulk toggles, and use localized breadcrumb titles for pages without navigation entries.

  Keep record-scope controls inline with action checkboxes, remove redundant single-scope captions, and localize raw collection scope labels in the template permission models.

  Default lifecycle diagrams to a vertical, automatically sized canvas with readable narrow-screen sizing and top-positioned viewport controls, while preserving explicit compact-view overrides. Require capability-driven process directory, definition/design, node configuration and execution-history delivery in new applications without adding unused settings to bare Home-only apps.

  Bind parameterized custom record scopes to native filter conditions with a reusable draft editor, preserve object selections and independent scope policies, and reject incomplete custom filter grants at the authorization HTTP boundary. Keep no-record scopes explicit and verify saved scopes against real list/detail/write endpoints.

- Updated dependencies [98b3862]
- Updated dependencies [1cdbaf4]
- Updated dependencies [5fe8773]
- Updated dependencies [b22d999]
- Updated dependencies [0037dd2]
- Updated dependencies [14b7aec]
- Updated dependencies [49f61b9]
- Updated dependencies [0037dd2]
  - @nocobase/db@1.0.0-beta.21
  - @nocobase/app-client@3.0.0-beta.2
  - @nocobase/app-server@2.0.0-beta.8
  - @nocobase/caching@0.1.0-beta.3
  - @nocobase/i18n@1.0.0-beta.7
  - @nocobase/service-provider@0.0.2-beta.2

## 2.0.0-beta.9

### Patch Changes

- bdb0581: A public realtime topic can be defined with `authenticated: true` (`defineTopic` and `registerTopic` of `@nocobase/app-server/realtime`): subscribing without a signed-in principal is then refused with `AUTHENTICATION_REQUIRED`, as for a user topic, and publishing skips connections without one. The projects plugin's `pm:changes`, the agents plugin's `agents:runners` and Studio's `studio:issues:runs`, whose announcements name records by id, now reach signed-in connections only. The authentication plugin opens the realtime connection again when the signed-in person changes, so a page signed in without a reload receives these topics and user topics.
- Updated dependencies [69e212c]
- Updated dependencies [943a9a8]
- Updated dependencies [943a9a8]
- Updated dependencies [1cd749c]
- Updated dependencies [bdb0581]
- Updated dependencies [9b946f4]
  - @nocobase/app-server@2.0.0-beta.7
  - @nocobase/db@1.0.0-beta.20

## 2.0.0-beta.8

### Minor Changes

- 9e99702: Add a lightweight SMTP/Resend mailer and host email service using the existing notification channel configuration. Built-in notification email Providers delegate to the shared transport implementation while retaining their registration and submission-result contracts. Email diagnostics now use fixed messages that cannot expose provider bodies or credentials.

  Add explicitly enabled automatic password recovery through the host mailer, with bounded background submission, account-independent rate limiting, account-state checks. Existing custom senders remain available when no password reset switch is declared; explicit disablement or disabling password sign-in closes all reset endpoints. Only automatic recovery defaults to revoking existing sessions, and explicit session configuration wins.

  Register the host mailer in both templates and Studio, add bilingual reset success and retry feedback, and show opt-in recovery in Studio's example configuration. Operators must explicitly enable recovery and configure an enabled SMTP/Resend channel in their deployment; existing deployments are not modified.

  Automatic credential links require an explicitly configured public origin (`app.publicOrigin` / `APP_PUBLIC_ORIGIN`), or a direct Better Auth consumer's restricted host configuration, so a client-controlled Host cannot choose the reset-link destination. Custom sender configuration remains compatible.

  Reject malformed SMTP authentication settings when validating email channel availability.

  Keep default SMTP password and Resend API key environment mappings optional and secret in deployment manifests. Applications may explicitly require selected credentials, while enabled email channels still validate their configuration.

  Space recovery links on reset error pages in both templates and Studio, allowing them to wrap on narrow screens.

  Request-logging middleware remains unchanged. Default email links first reach a token-bearing API path, which request path/message logs may record. Default output sanitizes token query values in Referer strings, while raw/custom outputs may still retain them; deployment and request-log protection need separate follow-up before exposing this flow.

### Patch Changes

- Updated dependencies [9e99702]
  - @nocobase/mailer@0.1.0-beta.0
  - @nocobase/app-server@2.0.0-beta.6

## 2.0.0-beta.7

### Patch Changes

- d54dd59: Show actionable origin errors with the browser address and the app.publicOrigin setting in config.yml. Use localized authentication errors for sign-out in both templates while preserving the session on failure.

## 2.0.0-beta.6

### Patch Changes

- cf23bfe: Republish every package so the `latest` dist-tag points at its current beta release, matching `beta`.
- Updated dependencies [cf23bfe]
  - @nocobase/app-client@3.0.0-beta.1
  - @nocobase/app-server@2.0.0-beta.4
  - @nocobase/caching@0.1.0-beta.3
  - @nocobase/db@1.0.0-beta.19
  - @nocobase/i18n@1.0.0-beta.7
  - @nocobase/service-provider@0.0.2-beta.2
  - @nocobase/snowflake@1.0.0-beta.4

## 2.0.0-beta.5

### Patch Changes

- 251d19e: Report password reset availability from the authentication server, hide unavailable self-service recovery, and let authorized Studio members reset another member's password.
- ca0bfe2: Return invitation links after successful email delivery and let authorized original inviters generate a fresh link without sending email. Show copy controls for newly created and resent invitations, confirm rotation, and explain when a concurrent change makes the link unavailable. Keep scalar URLs complete in CLI text output; structured fields retain their compact display.

  Preserve registration through invitation links without requiring an email channel or configured public origin. Links use app.publicOrigin when configured and otherwise the invitation request origin. Acceptance leaves the new account's email unverified. Existing accounts must sign in with the invited identity, and each token accepts only its own invitation. Only token hashes are stored; rotation invalidates the previous link.

  When no authentication base URL is configured, derive the trusted origin for cookie writes from each request URL using Better Auth's proxy-header policy. This allows same-origin invitation acceptance with unrelated or session cookies while rejecting cross-origin writes and preserving configured origins.

  Retrieve plugin invitations through their domain-authorized endpoint. Recheck the original inviter's current role and project permissions. Other managers may resend email but do not receive credentials; scoped credentials remain email-only. Renewal ignores deleted projects if at least one remains, checking access to each remaining project, and rejects renewal if all selected projects are gone.

  Send invitation credentials through a transient notification attempt without durable message snapshots, automatic retries or raw provider diagnostics. Preserve safe failure categories and submission status. Batches use at most five concurrent sends and a shared 30-second mail-delivery budget. Recheck each link after sending or exhausting the budget so concurrent closure or rotation does not expose invalid links or discard other recipients and existing-account project updates.

## 2.0.0-beta.4

### Patch Changes

- 17a183c: Respect the configured public origin during local development instead of overriding it with a loopback address. Explain rejected sign-in origins with actionable English and Chinese messages, and document verification of the browser-facing address and authentication request.

## 2.0.0-beta.3

### Minor Changes

- c796cb9: Remove the Settings and Dev route surfaces. `@nocobase/app-client` no longer exports `defineSettingsRoutes()`, `defineDevRoutes()`, `isAppClientSettingsRouteGroup()`, `isAppClientDevRouteGroup()` or their definition, contribution and registered-route types, and the resolved runtime no longer carries `settingsRouteTree`, `devRouteTree`, `settings`, `settingGroups`, `devRoutes` or `devRouteGroups`. `AppClientSettingsRouteNavigation` is renamed `AppClientRouteNavigation` and `AppClientSettingIcon` is renamed `AppClientRouteIcon`. A contribution to any parent other than `app` now fails registration with a message that names `defineAppRoutes()`. Plugins contribute no settings or dev pages; an application that wants a configuration page declares it with `defineAppRoutes()` in its own navigation, for example under a Settings group.

  The default and examples templates drop the settings layout, the `/settings/*` route, the dev route plumbing, and the Settings and Inbox buttons in the header; the `/inbox` page and the inbox block stay. The examples template no longer registers `@nocobase/app-plugin-departments-example`, which is removed. Upgrading an application means removing `defineSettingsRoutes([])` from `client/routes.ts`, the `settingsRouteTree` and `devRouteTree` props passed to `AppRouter`, and any settings layout it kept, and moving its own settings pages to `defineAppRoutes()`. Every package that depends on or peers with `@nocobase/app-client` is released again so that its published range accepts `3.0.0-beta.0`.

### Patch Changes

- c796cb9: Remove NocoBase Hub. `@nocobase/app-plugin-hub`, `@nocobase/app-template-hub` and `@nocobase/hub-cli` are no longer published, and every package that offered or described the Hub drops it.

  Breaking for `@nocobase/app-installer`: it installs, upgrades and rolls back from a deployment archive only. `install --template`, `install --keep-source`, `upgrade --to`, `upgrade --rebuild`, `upgrade --keep-source` and `status --offline` are removed, as are the `latest` and `updateAvailable` members of the `status` result and the `rebuilt` and `notes` members of the `upgrade` result. An installation an earlier version built from the published Hub template is refused with `STATE_UNSUPPORTED`; manage it with the app-installer version that installed it. The error codes that only a template build reported (`PNPM_MISSING`, `PNPM_UNSUPPORTED`, `REGISTRY_UNREACHABLE`, `VERSION_NOT_FOUND`, `DISK_LOW`, `CREATE_FAILED`, `DRIVER_INSTALL_FAILED` and `BUILD_FAILED`) are no longer produced, and pm2 always kills the process tree of an application it stops.

  Breaking for `@nocobase/create-app`: `--template hub` is no longer a template name, and a generated application no longer gets a `.env`.

  The Default template no longer depends on `@nocobase/hub-cli`, so an application generated from it has no `pnpm nocobase hub` commands. An application upgraded from an earlier version that published to a Hub removes the dependency with `pnpm nocobase package remove @nocobase/hub-cli` and deletes `.nocobase/hub.json`; the `nocobase-app-upgrade` Skill describes the steps. The application Skills, the plugins' documentation and the in-app test notification text no longer mention the Hub.

- Updated dependencies [c796cb9]
- Updated dependencies [c796cb9]
- Updated dependencies [98e79a5]
- Updated dependencies [fb7b576]
  - @nocobase/app-server@2.0.0-beta.3
  - @nocobase/app-client@3.0.0-beta.0
  - @nocobase/i18n@1.0.0-beta.6
  - @nocobase/caching@0.1.0-beta.2
  - @nocobase/db@1.0.0-beta.18
  - @nocobase/service-provider@0.0.2-beta.1

## 2.0.0-beta.2

### Patch Changes

- bb8484b: Support CDN_BASE_URL for frontend asset URLs in application and Docker source builds. Add resolveAssetUrl for shipped static files, migrate template logos, and document its distinction from runtime application URLs.
- Updated dependencies [bb8484b]
  - @nocobase/app-client@2.0.0-beta.2
  - @nocobase/app-server@2.0.0-beta.1
  - @nocobase/caching@0.1.0-beta.2
  - @nocobase/db@1.0.0-beta.18
  - @nocobase/i18n@1.0.0-beta.5
  - @nocobase/service-provider@0.0.2-beta.1

## 2.0.0-beta.1

### Minor Changes

- bc1e83f: Derive Better Auth's keys from the application's secrets keys. When the configuration sets neither `auth.secret` nor `auth.secrets`, the plugin passes Better Auth versioned `secrets` derived from `secrets.keys` for the purpose `@nocobase/app-plugin-authentication/better-auth`, so adding a key to `secrets.keys` rotates them; an `auth.secret` set alongside `secrets.keys` is passed as Better Auth's legacy secret so data encrypted before still decrypts, and `auth.secret` alone keeps working as before. With neither, the application refuses to start with `ApplicationNotConfiguredError` naming `secrets.keys` and `SECRETS_KEYS`. `resolveAuthSecrets` is the new resolver; `resolveAuthSecret` is deprecated.

  Better Auth signs its session cookie with the current key only, so putting a new key first signs every user out once, and so does adding `secrets.keys` to an application that only had `auth.secret`. Encrypted account data, such as OAuth tokens, stays readable while the older key remains in the list.

- bc1e83f: Add service accounts and scoped-credential checks. A user now has a `kind` (`person`, or `service` for an account that acts only through API keys) and a `description`, added by the migration `202610020101_add_user_kind`; existing users are people. A service account never signs in: every session it would get is refused with `SERVICE_ACCOUNT_NO_LOGIN`, whichever sign-in method created it, it is never given a password or a linked provider, and its reset link is never sent. `UserAdministrationService` gains `createServiceAccount` and `updateServiceAccount`, reports `kind` and `description`, lists people unless asked for `kind: 'service'` or `'all'`, and refuses to set a service account's password (`SERVICE_ACCOUNT_NO_PASSWORD`). `auth.required()` refuses a scoped credential — an API key with a scope, recognized by checks registered with `auth.addScopedCredentialCheck`, or any key of a service account — with 403 `SCOPED_KEY_FORBIDDEN` unless the route opts in with `required({ scopedKeys: true })`.
- bc1e83f: Command-line sign-in through the browser with Better Auth's official device authorization (RFC 8628). The templates enable `deviceAuthorization()` and `bearer()` in `server/config/auth.ts`, accepting the client id `nocobase-cli`, register `deviceAuthorizationClient()` in `client/config/auth.ts`, create the `deviceCode` table in a new migration (`202610060001_create_device_code`), and add a signed-in `/device` page built from the new `device-approval` UI Library block, preinstalled in `client/extensions/nocobase-device-approval/`. An existing application adopts it by copying those pieces and running `pnpm nocobase db apply`.

  The authentication plugin places an app-local `verificationUri` such as `/device` below the application's public base path, documents a `bearerAuth` security scheme beside `cookieAuth` when `bearer()` is enabled, and documents `/api/auth/device/code` and `/api/auth/device/token` as callable without a credential. A guest page now sends a signed-in visitor to its `redirect` search parameter when it names a path in the application, and to `/` otherwise. The Skill gains a reference on enabling any official Better Auth plugin, including the migration its tables need.

  The API keys plugin refuses an API key on the device approval endpoints (`/api/auth/device`, `/device/approve`, `/device/deny`) with `API_KEY_SESSION_FORBIDDEN`: approving issues a session, which takes a sign-in.

- bc1e83f: `auth.required()` refuses a scoped credential in the standard error body — 403 `PERMISSION_DENIED`, reason `SCOPED_KEY_FORBIDDEN`, domain `authentication` — instead of `{ code, message }`.
- 37c8d20: Add issued credentials: `Auth.addCredentialResolver()` lets a plugin recognize a credential of its own, such as an agent's run token, as a scoped session acting for a user (`AuthSession.credential`). A route accepts it only when it opts in to scoped credentials and its own security requirements list the credential's scheme; otherwise it answers 403 `CREDENTIAL_NOT_ACCEPTED`. `@nocobase/app-server/router` adds `declaredRouteOf()` and `routeAcceptsScheme()` for reading the answering route's declaration from a middleware.

### Patch Changes

- bc1e83f: Show authentication errors in the person's language. The password sign-in, registration and reset actions now map the server's error code (Better Auth's, such as `INVALID_EMAIL_OR_PASSWORD`, its username plugin's, and this plugin's `ACCOUNT_DISABLED` and `SERVICE_ACCOUNT_NO_LOGIN`) to a message from the plugin's new `en-US` and `zh-CN` locales, report a rate limit and an unreachable server in their own words, and otherwise fall back to a generic localized message instead of the response's status text (a wrong password used to read "Unauthorized"). `AuthenticationActionError` gains an optional `code`. The plugin now declares `@nocobase/i18n` as a peer dependency, which applications already install.
- bc1e83f: Describe a service account as the identity an application may give an API key of its own, rather than as a robot, in the Skill and the code documentation.
- bc1e83f: Better Auth's endpoints under `/api/auth/` stay documented but are left off the application's command line: they are the browser's sign-in and session flow.
- be0fbbd: Client code merges class names with the `cn` package instead of `clsx` and `tailwind-merge`, so the plugins declare `cn` as a peer dependency in their place. The application templates provide it; an application that does not declare `cn` yet adds it to its `devDependencies`, or the client build cannot resolve these plugins. The AI employee registry item `nocobase-ai` lists `cn` instead of `clsx` and `tailwind-merge`, and the authentication plugin drops the two unused development dependencies.
- 37c8d20: Describe every environment variable an application reads, and write the description into the build. An environment mapping now carries optional metadata — `description`, `secret`, `required`, `generate` (`secret`, `secretKeys` or `password`) and `firstStartOnly` — given as the second argument of `envString`, `envInteger` and `envBoolean` (the third of `envStrings`), and the helpers record the value's `type`. `@nocobase/config` also exports `isSecretPath`, which tells a secret path by its last word. Metadata changes nothing about how a variable is read.

  `AppConfig.environmentVariableMappings()` in `@nocobase/app-server` returns each variable's full mapping with its absolute path, `{ AUTH_SECRET: { path: 'auth.secret', type: 'string', … } }`; `sectionEnvironmentVariables()` still returns the paths alone. `@nocobase/app-server/config` adds `buildVariablesManifest`, `requiredOf`, `isExamplePlaceholder` and `KNOWN_EXAMPLE_PLACEHOLDERS`: a variable is required unless the code defaults or `config.example.yml` give its path a real value — `admin123` and `replace-with-a-unique-secret` count as none — it can be generated, or `required: false` says so. `@nocobase/app-server/database` adds `connectionEnvironment(connection, prefix = 'DB')`, which maps `<prefix>_DIALECT`, `_HOST`, `_PORT`, `_DATABASE`, `_USERNAME`, `_PASSWORD`, `_SSL` and `_FILENAME` onto a connection, and `defineAppDatabaseConfig` takes a second argument, `{ env, validate }`, to declare them. `AppIdentityConfig` gains `sampleData`. `SECRETS_KEYS`, `API_BODY_LIMIT` and `API_TIMEOUT` carry their metadata, and `AUTH_SECRET` from `@nocobase/app-plugin-authentication` is a secret a deployment may generate.

  `@nocobase/app-plugin-users` exports `defineUsersConfig` and `USERS_ENVIRONMENT` from `@nocobase/app-plugin-users/server/config`, mapping `INITIAL_ADMIN_USERNAME`, `INITIAL_ADMIN_EMAIL` and `INITIAL_ADMIN_PASSWORD` onto `users.initialAdmin`, read only on the first start; `UsersConfig` declares `initialAdmin`.

  `@nocobase/app-cli` adds `pnpm nocobase config variables [--out <file>]`, which prints the manifest — every variable with its path, description, whether it is a secret, required, generated or read only on the first start — and `pnpm build` writes it to `dist/variables.json` before generating the server package; a failure fails the build. `config env` marks each variable as a secret or required, and its `--json` entries gain `secret` and `required`.

  The templates declare `DB_*` for the main connection in `server/config/database.ts`, `INITIAL_ADMIN_*` in `server/config/users.ts` (new in Default and Examples; Hub switches to `defineUsersConfig`), `APP_SAMPLE_DATA` for `app.sampleData`, and a description on every variable they map. `config.example.yml` no longer shows `${NAME}`, which was never expanded. Nothing changes for an application that sets none of the new variables: `users.initialAdmin` keeps its example values and `config init` is unchanged. To adopt this in an existing application, copy `server/config/database.ts`, `server/config/users.ts` (and its entry in `server/config/index.ts`), `app.ts` and the `env` declarations of the other section files from the new template version.

- Updated dependencies [37c8d20]
- Updated dependencies [37c8d20]
- Updated dependencies [37c8d20]
- Updated dependencies [37c8d20]
- Updated dependencies [37c8d20]
- Updated dependencies [37c8d20]
- Updated dependencies [37c8d20]
- Updated dependencies [37c8d20]
- Updated dependencies [37c8d20]
- Updated dependencies [6993158]
- Updated dependencies [a6796d9]
- Updated dependencies [37c8d20]
- Updated dependencies [37c8d20]
- Updated dependencies [37c8d20]
- Updated dependencies [37c8d20]
  - @nocobase/app-client@2.0.0-beta.1
  - @nocobase/app-server@2.0.0-beta.1
  - @nocobase/db@1.0.0-beta.18
  - @nocobase/caching@0.1.0-beta.2
  - @nocobase/i18n@1.0.0-beta.5
  - @nocobase/service-provider@0.0.2-beta.1

## 2.0.0-beta.0

### Major Changes

- e123790: Move `@nocobase/app-server`, `@nocobase/app-client`, `@nocobase/app-plugin-authentication`, `@nocobase/app-plugin-users`, `@nocobase/app-plugin-hub`, `@nocobase/app-plugin-workflow` and `@nocobase/app-plugin-ai-employee` to the 2.0.0 prerelease line. The HTTP API migration released in 1.0.0-beta.N changed every route and the error body, but in prerelease mode a `major` changeset on a version that is already a `1.0.0` prerelease only increments the prerelease number, so nothing in the version said the change was breaking. These packages now release as `2.0.0-beta.0`, and every package that depends on or peers with one of them is released again so that its published range is `^2.0.0-beta.0` rather than a `^1.0.0-beta` range the new versions do not satisfy. An application upgrading to these versions upgrades all of them together.

### Patch Changes

- Updated dependencies [e123790]
  - @nocobase/app-client@2.0.0-beta.0
  - @nocobase/app-server@2.0.0-beta.0

## 2.0.0-beta

Moves the package to the 2.0.0 prerelease line, so that the breaking changes released as 1.0.0-beta.25 show in the major version. This version is never published; the first release on the line is 2.0.0-beta.0.

## 1.0.0-beta.25

### Major Changes

- 3f01f61: Every failed `/api` response now has one body, `{ error: { code, status, reason, domain, message, localizedMessage?, fieldViolations?, metadata?, requestId } }`, following Google's AIP-193: `code` is the HTTP status, `status` one of a fixed set such as `NOT_FOUND`, and `reason` the stable, machine-readable cause clients branch on.

  - `@nocobase/app-server/router` exports `ApiError`, which a route throws to answer in that body, and `parseApiInput()`, which validates input against a zod schema inside Hono's `validator()` and answers `400 INVALID_ARGUMENT` naming every invalid field. The application renders anything a route does not: an unexpected error is an opaque `500 INTERNAL`, Hono's `HTTPException` and any error carrying a 4xx `status` keep it, and an unknown `/api` path is a JSON `404 ROUTE_NOT_FOUND` instead of the SPA page. Every `/api` response carries the request's id in `x-request-id`, reusing a safe id the caller sent, and the request log uses the same id. Repository routes report their errors in the new body, with the Repository error code as `reason` and `domain` `app`; a write refused by Policy carries its `path` and `details` in `metadata`.
  - `ApiClientError` (from `@nocobase/api-client`, re-exported by `@nocobase/app-client`) replaces `code` with `reason` and `domain`, read from the new body; `requestId` falls back to the body when the header is absent. Replace `error.code === 'X'` with `error.reason === 'X'`.
  - `AuthorizationDeniedError` carries `reason` `AUTHORIZATION_DENIED` and `domain` `authorization`, and its `getResponse()` answers the new body.
  - `auth.required()` answers an anonymous request with `401 UNAUTHENTICATED`, reason `AUTHENTICATION_REQUIRED`, and a credential Better Auth refuses with its status and Better Auth's code as `reason`, instead of `{ code: 'UNAUTHORIZED' }` and Better Auth's own body. Better Auth's own routes under `/api/auth/` are unchanged.
  - The authorization routes answer a denial with `403 PERMISSION_DENIED` and invalid settings input with `400 INVALID_ARGUMENT`, reason `INVALID_AUTHORIZATION_INPUT`, instead of `{ code: 'FORBIDDEN' }` and `{ code: 'INVALID_AUTHORIZATION_INPUT' }`.

- 21d274c: The users, authentication and authorization HTTP APIs follow the HTTP API specification: camelCase paths, standard methods, validated input and the standard error body. Every route checks permission before it validates the request, every JSON body is a strict schema that rejects unknown fields with `400 INVALID_ARGUMENT` and reason `INVALID_INPUT`, and every failure is `{ error: { code, status, reason, domain, message, requestId } }`. Clients branch on `ApiClientError.reason`.

  Users (`/api/users`):

  - `GET /users?search=` is now `GET /users?q=`, and answers `{ data: [...], meta: { page, pageSize, total } }` instead of `{ data: { items, page, pageSize, total } }`. `UsersClient.list()` still returns `{ items, page, pageSize, total }` and takes `q` instead of `search`.
  - `DELETE /users/:userId` with body `{ confirm: true }` is now `DELETE /users/:userId?confirm=true`, answering `204` with no body; deleting a user who no longer exists answers `404 USER_NOT_FOUND`.
  - `PUT /users/:userId/role-scopes/:scope` is now `PUT /users/:userId/roleScopes/:scope`.
  - `POST /users/:userId/reset-password` is now `POST /users/:userId/resetPassword`, and `POST /users/:userId/revoke-sessions` is now `POST /users/:userId/revokeSessions`; both answer `204` instead of `{ data: { success: true } }`.
  - Errors: `USER_NOT_FOUND` is `404 NOT_FOUND`; `SELF_DELETE_NOT_ALLOWED`, `USER_DELETION_NOT_CONFIGURED`, `PROTECTED_ROLE_ASSIGNMENT` and a role scope's `UserRoleScopeError` with status `409` (such as Hub's `HUB_ADMIN_REQUIRED` and `USER_HAS_APPS`) are `400 FAILED_PRECONDITION` with domain `users`; `LAST_ASSIGNMENT` is `400 FAILED_PRECONDITION` with domain `authorization` instead of `409`; `USER_EMAIL_CONFLICT`, `USER_USERNAME_CONFLICT` and `USER_IDENTITY_CONFLICT` are `409 ALREADY_EXISTS` and `PASSWORD_TOO_SHORT` and `PASSWORD_TOO_LONG` are `400 INVALID_ARGUMENT`, all with domain `authentication`; a role scope named in a request body or filter that does not exist is `400 ROLE_SCOPE_NOT_FOUND`. `INVALID_USER_INPUT` is replaced by `INVALID_INPUT`. The users page no longer shows a server's `message`.

  Authentication: a cookie-bearing write from an untrusted origin answers `403 PERMISSION_DENIED`, reason `INVALID_CSRF_ORIGIN`, domain `authentication`, instead of `{ code: 'INVALID_CSRF_ORIGIN' }`. `/api/auth/*` is unchanged. The API key documentation describes a rejected key in the standard error body.

  Authorization (`/api/authz` is now `/api/authorization`):

  - `/authz/permissions` → `/authorization/permissions`.
  - `/authz/permission-sets[...]` → `/authorization/permissionSets[...]`; `PUT /permission-sets/:key` → `PATCH /permissionSets/:key`, which changes only the fields it names (`title: null` clears the title); `DELETE /permission-sets/:key/assignments/:id` → `DELETE /permissionSets/:key/assignments/:assignmentId`.
  - `GET /authz/permission-sets/effective/:type/:id` → `GET /authorization/permissionSets?subjectType=:type&subjectId=:id`.
  - `POST /authz/inspector/decision` → `POST /authorization/inspector/decide`; `POST /authz/inspector/batch` → `POST /authorization/inspector/batchDecide`; `POST /authz/inspector/configured` with `{ subject }` → `GET /authorization/inspector/configuredAccess?subjectType=&subjectId=`.
  - `GET <surface>/subjects/:type?search=` → `?q=`, answering `{ data: [...], meta: { page, pageSize, total } }` instead of `{ data: { items, total } }`; `pageSize` defaults to 20 instead of 30. `AuthorizationClient.listSubjects()` still returns `{ items, total }`.
  - `GET <rule>/records/:collection` no longer decodes the collection name a second time. It pages by `page` and `pageSize` (default 20, at most 100) and answers `{ data, meta: { page, pageSize, total } }` instead of silently truncating at 100 records, and a name the database holds no Collection for is `404 COLLECTION_NOT_FOUND` instead of an empty list. The settings pages' record pickers request the first page of 100.
  - `GET /permissionSets`, `GET /permissionSets/:key/assignments` and each `GET /<rule>` answer `{ data, meta: { total } }`.
  - A rule create or rename to a key another rule of the same plugin already uses is `409 ALREADY_EXISTS` with reason `RULE_ALREADY_EXISTS` and `metadata.key`, checked before the write and mapped from the unique index, instead of an opaque `500`. A rule key may not be `options`, `subjects` or `records`, the fixed segments beside `/<rule>/:key`, and a sharing or restriction rule may not list a subject twice; both are `400 INVALID_INPUT` with a field violation on `key` or the repeated `subjects.<index>`. `INVALID_AUTHORIZATION_INPUT` for a rule the registered model refuses names the offending field, such as `resource.id` or `actions.0.scopeKey`, in `fieldViolations`.
  - The rule plugins are served at `/api/authorization/defaultAccess`, `/api/authorization/sharingRules` and `/api/authorization/restrictionRules` instead of `/api/authz/default-access`, `/api/authz/sharing-rules` and `/api/authz/restriction-rules`; `PUT /<rule>/:key` → `PATCH /<rule>/:key`, which changes only the fields it names; deleting an unknown rule answers `404 RULE_NOT_FOUND` instead of `204`. Their settings item ids, such as `authorization.sharing-rules`, are unchanged.
  - Errors, all with domain `authorization`: `PROTECTED_PERMISSION_SET` is `400 FAILED_PRECONDITION` instead of `403`; `PERMISSION_SET_SUBJECT_NOT_ALLOWED` is `400 INVALID_ARGUMENT` instead of `403`; `LAST_ASSIGNMENT` is `400 FAILED_PRECONDITION` instead of `409`; `PERMISSION_SET_CONFLICT` and `DEFAULT_ACCESS_CONFLICT` are `409 ALREADY_EXISTS` (the latter with `metadata.existing`); `PERMISSION_SET_NOT_FOUND`, `ASSIGNMENT_NOT_FOUND`, `UNKNOWN_SUBJECT_TYPE` and `RULE_NOT_FOUND` are `404 NOT_FOUND`. `INVALID_PAGINATION` and `INVALID_SUBJECT_IDS`, and the inspector's `INVALID_AUTHORIZATION_INPUT` for a malformed body, are replaced by `INVALID_INPUT`; `INVALID_AUTHORIZATION_INPUT` remains for a grant or rule the registered model does not accept. Listing the assignments of an unknown Permission Set answers `404`.
  - Repository endpoints guarded by `authz.database.authorizeRepository()` are matched as `POST /{name}/{action}`, and a refused one answers `403 PERMISSION_DENIED` with reason `AUTHORIZATION_DENIED` instead of `{ code: 'FORBIDDEN' }`.
  - `@nocobase/app-plugin-authorization/server/extension`: `createRuleSupportRoutes(authz, rule)` is now `createRuleSupportRoutes(authz, { path, settings })`, so a rule's camelCase route prefix and its settings item id are named separately; `createSettingsRouter(translate?)` takes a translator for a rule plugin's own domain errors and hands everything else to `apiErrorHandler`; new exports `settingsAccess(id, action)` middleware, `toAuthorizationApiError`, `AUTHORIZATION_ERROR_DOMAIN`, `AuthorizationInputError`, `assertRuleKeyAvailable`, `rethrowRuleConflict`, `ruleAlreadyExists`, `RESERVED_RULE_KEYS`, and the zod schemas `DataScopeRuleBody`, `DataScopeRulePatchBody`, `SubjectRuleBody`, `SubjectRulePatchBody`, `RuleParams`, `RuleKeyInput`, `SubjectsInput`, `ReferenceInput`, `TitleInput`, `RecordSelectionInput` and `RuleActionInput`. `validateDataScopeRule` throws `AuthorizationInputError`, a `TypeError` naming the offending field.
  - `@nocobase/authorization` documents that an uncaught `AuthorizationDeniedError` answers the standard error body, and that the application plugin's surface is `/api/authorization`.
  - `permissionSetErrorMessage()` reads `ApiClientError.reason`, and the management pages show a server failure as `errors.requestFailed` instead of its `message`. Client surface names passed to `loadOptions`, `listSubjects`, `useAuthorizationPageData` and `SubjectPicker`'s `settings` are camelCase: `permissionSets`, `inspector`, `defaultAccess`, `sharingRules`, `restrictionRules`.

### Minor Changes

- 463a7a8: A new `@nocobase/app-plugin-authentication/testing` entry lets other packages' tests act as a signed-in user. `signIn(app, { email | username, password })` signs in through the application's own sign-in route and returns the session: its user, its cookie, and a `fetch` that sends requests as that user, resolving a path against the application's API root. `DEFAULT_ADMIN_CREDENTIALS` names the administrator the default-administrator seed creates when `users.initialAdmin` is not configured. Nothing in it depends on a test runner.
- 0b933b3: Let signed-in sessions and API keys read the application's OpenAPI document, and document Better Auth's endpoints in it.

  - `@nocobase/app-plugin-authentication` registers an access check that lets a request with a valid session read `GET /api/swagger` and the Swagger UI at `GET /api/swagger/docs`; the session is resolved without extending its expiry or setting cookies. It also merges Better Auth's endpoints into the document from Better Auth's own OpenAPI generator, at their full `/api/auth/...` paths and tagged `Authentication`, including those of the Better Auth plugins the application configures. Browser-only steps (social sign-in and account linking, the OAuth callback, email links and the error page) are left out, and Better Auth's own `/reference` page is not served. The `/api/auth/*` route is declared hidden. The document names the session cookie as the `cookieAuth` security scheme, with the cookie name Better Auth actually sets under the application's configuration (cookie prefix and `__Secure-` prefix included), and requires it at the top level; Better Auth's endpoints a caller reaches without a session — sign-in, sign-up, the password reset request and reset, the verification email, username availability, `get-session` and `ok` — declare `security: []`. `Auth.getSession()` accepts `{ disableRefresh: true }`, `Auth.plugin(id)` returns a configured Better Auth plugin, `Auth.openAPISchema()` returns Better Auth's generated description, and `Auth.sessionCookieName()` returns the session cookie's name.
  - `@nocobase/app-plugin-api-keys` registers an access check that lets a request carrying a valid, enabled, unexpired API key read the same document. It also adds the API key header to the document as the `apiKeyAuth` security scheme — the first header the configured `apiKey()` plugin reads keys from, `x-api-key` by default — offered beside `cookieAuth` as an alternative, so Swagger UI's "Authorize" sends a key with every request it makes; without a configuration that turns keys into sessions it adds nothing. `apiKey()` now exposes its configurations as `options.configurations`, and the server entry exports `findRequestApiKey()` and `createApiKeyApiDocsAccess()`.

### Patch Changes

- 7e5b7d4: Describe the sign-in pages as application code that wires the UI Library's presentational authentication components (`auth-forms`, `auth-methods`, `auth-split-layout`) to the headless actions, in place of the removed `auth-ui` block, in the authentication Skill, its README and the development Skill's i18n and styling references.
- be0fbbd: User administration's search and the workflow list's search parameter `q` match regardless of case on every database. They used the Repository's default string mode, which follows the database's own comparison: case-insensitive on SQLite and MySQL, case-sensitive on PostgreSQL, where searching `alice` did not find `Alice`. Both now pass `{ mode: 'insensitive' }`.
- be0fbbd: Tests in these plugins and example plugins take their fixtures from `@nocobase/app-testing` alone: database fixtures such as `createDatabaseTest()`, `describeMigration()` and `expectCollection()` from `@nocobase/app-testing/server`, and the command runner from `@nocobase/app-testing/cli`. Each package replaces its `@nocobase/db-testing` development dependency with `@nocobase/app-testing`. Nothing any of them ships changes.
- be0fbbd: Database tests in these plugins and example plugins take their database from `@nocobase/db-testing` instead of configuring an in-memory SQLite database, so they run on SQLite by default and on the database `NOCOBASE_TEST_DB_DIALECT` selects otherwise. Schema assertions that read `PRAGMA` output or `sqlite_master` are written with `expectCollection()` against Field and Collection names, migration up and down tests use `describeMigration()`, and the SQLite triggers that made a write fail are replaced by spies on the write. Each package replaces its `@nocobase/db-sqlite` development dependency with `@nocobase/db-testing`; nothing any of them ships changes.
- Updated dependencies [21d274c]
- Updated dependencies [21d274c]
- Updated dependencies [299b35a]
- Updated dependencies [463a7a8]
- Updated dependencies [21d274c]
- Updated dependencies [7f9450e]
- Updated dependencies [4403687]
- Updated dependencies [be0fbbd]
- Updated dependencies [463a7a8]
- Updated dependencies [be0fbbd]
- Updated dependencies [7dbc54b]
- Updated dependencies [463a7a8]
- Updated dependencies [be0fbbd]
- Updated dependencies [463a7a8]
- Updated dependencies [7dbc54b]
- Updated dependencies [3f01f61]
- Updated dependencies [21d274c]
- Updated dependencies [0b933b3]
- Updated dependencies [21d274c]
  - @nocobase/app-server@1.0.0-beta.33
  - @nocobase/app-client@1.0.0-beta.25
  - @nocobase/db@1.0.0-beta.17
  - @nocobase/caching@0.1.0-beta.2
  - @nocobase/service-provider@0.0.2-beta.1

## 1.0.0-beta.24

### Patch Changes

- 02d5402: `@nocobase/app-cli` is now the whole application command line: it provides the `nocobase` bin and absorbs `@nocobase/nb3-cli` (command assembly, the plugin contract, plugin and Skill management) and `@nocobase/app-tools` (`dev`, `build`, `start`, `server-deps`). Neither of those two packages is published any more, and there is no compatibility period.

  - **Commands.** Standard commands leave the `app` topic: `nocobase db apply`, `nocobase config init`, `nocobase collections generate`. `app db doctor` is now `collections doctor`, `app i18n:check` is now `locales check`, and `app upload`/`app deploy` are `release upload`/`release deploy`, registered only when `package.json` sets `nocobase.cli.publishing: true`. New commands `dev`, `build`, `start`, `dist retarget` and `dist check` replace the application's `scripts/*.mjs`. `plugin skills sync` and `plugin cli-hooks` are removed; use `skills sync`. `app` now holds only an application's own commands.
  - **Discovery.** Commands are found by path: an application's `cli/commands/orders/sync.ts` answers to `nocobase app orders sync`, with no index to maintain. The bin finds the application from the nearest `package.json` (`nocobase.templateKind` for a source checkout, `nocobase.buildTarget` for a built `dist/`), or from `NOCOBASE_APP_ROOT`; applications no longer have a `cli/index.ts`. A built-in command runs without importing the application's plugins.
  - **Plugins.** A plugin's topic is its package name without the scope and `app-plugin-` prefix, so the scheduler's commands move from `schedule` to `scheduler` and the CLI example's from `demo` to `cli-example`. `defineCliPlugin` accepts `devCommands`, which a built `dist/` leaves out; the workflow plugin's `check` and `build` are development commands. Plugins declare `@nocobase/app-cli` as their peer instead of `@nocobase/nb3-cli`.
  - **Deployment.** `nocobase build` writes `dist/cli/index.js`, so `node dist/cli/index.js db apply` runs from any directory without pnpm; `dist/package.json` keeps only the `start` and `nocobase` scripts. The `migrate` and `seed` scripts it used to generate pointed at commands that no longer existed and are gone. Development tooling (`typescript`, `tsx`, `vite`, `prettier`, `tar`, `@nocobase/dev-config`) is an optional peer, so a deployment installs none of it.
  - **Templates.** Scripts are reduced to `postinstall`, `dev`, `build`, `start` and the quality checks; every other command is `pnpm nocobase <topic> <command>`. `scripts/`, `cli/index.ts` and `cli/commands/index.ts` are removed.

  Upgrading an existing application requires moving to the new layout in one step: see "Shared application scripts and commands" in the `nocobase-app-upgrade` Skill (`packages/app/app-skills/skills/nocobase-app-upgrade/references/edge-cases.md`) for the full procedure. Messages that named `nocobase app db repair` and similar commands now name the new ids.

- Updated dependencies [02d5402]
- Updated dependencies [dbf5631]
- Updated dependencies [05af1d4]
- Updated dependencies [4adcf24]
- Updated dependencies [ec92b20]
- Updated dependencies [ec92b20]
- Updated dependencies [757eedf]
  - @nocobase/app-server@1.0.0-beta.27
  - @nocobase/db@1.0.0-beta.16
  - @nocobase/app-client@1.0.0-beta.21
  - @nocobase/caching@0.1.0-beta.2
  - @nocobase/service-provider@0.0.2-beta.1

## 1.0.0-beta.23

### Minor Changes

- f6c3cd8: Let a configuration section declare validation and the fields the browser may read, and use it to hide sign-up when the server has disabled it.

  `defineAppConfig` in `@nocobase/app-server/config` now also takes an object, `{ defaults, validate, public }`, where `defaults` is an object or a function of the runtime; the function form keeps working unchanged. `validate` may be async and reports with `ctx.error(path, message, { fix })` and `ctx.warning(path, message)`. It runs when the application starts, where an error stops the start with every problem listed, on `AppConfig.reload()`, which refuses a configuration that breaks a rule and keeps the running one, and in `pnpm config:check`, which reports each problem with code `invalid`. `defineAppDatabaseConfig` now checks that `database.default` names a configured connection and that every connection sets a dialect. `checkConnections` moved from `@nocobase/app-cli` into `@nocobase/app-server/database`.

  `public` lists leaf fields, relative to the section, that are sent to the browser in a separate `public` block of the page's runtime configuration. The browser reads them with `config.public.get('<section>.<field>')` at the same path as on the server; `config.get` never returns them and, in development, throws when asked for one, and `config.public.get` warns with the published paths when asked for one that is not. Anything not listed is never sent, and an object, function or instance cannot be listed. `i18n.defaultLocale` is now always published this way; the client still falls back to `client.i18n.defaultLocale`. `pnpm config:check` lists the published values, and its `--json` result carries them under `public`.

  `@nocobase/app-plugin-authentication` adds `defineAuthConfig` for the `auth` section, which validates the `emailAndPassword` switches and publishes `emailAndPassword.enabled` and `emailAndPassword.disableSignUp`, and `useSignUpAvailable()` on the client. The templates declare `auth` with it, their `PasswordLoginForm` hides the sign-up link and `/register` redirects to `/login` while the server refuses sign-up. An existing application keeps working but must switch `server/config/auth.ts` to `defineAuthConfig({ defaults: { ... } })` for this to take effect; until then the plugin logs a warning at startup. Copy the updated `password-login-form.tsx` and `pages/auth/register.tsx` from the new template version to get the same behavior.

- d18e964: Declare environment variables on the configuration section they set, list them with `pnpm config:env`, and stop shipping environment variables nothing reads.

  `defineAppConfig` takes `env`, a map from variable to a mapping relative to the section, such as `{ APP_SERVER_PORT: envInteger('port') }`. The runtime loads these above the configuration file once the sections are known, and refuses one variable declared for two different fields. `defineAuthConfig` maps `AUTH_SECRET` itself, and the templates declare the rest in `server/config/session.ts`, `server.ts`, `app.ts`, `i18n.ts`, `snowflake.ts` and `spa.ts`. `server/environment.ts` is gone and `server/config.ts` loads only the configuration file. An existing application that keeps its own `server/environment.ts` still works, since a variable mapped twice to the same field is harmless; to move over, copy the `env` of each section file from the new template version and delete the mapping file.

  `pnpm config:env`, also in a built `dist/`, lists every variable the application reads — those its sections declare, with the configuration path each sets, and those the runtime reads itself, `APP_BASE_PATH`, `APP_CONFIG_FILE` and `NOCOBASE_STRICT_STARTUP` — and whether each is set, never its value. `--json` prints the same list. `RUNTIME_ENVIRONMENT_VARIABLES` in `@nocobase/app-server/config` names the runtime-read ones.

  `APP_NAME` is gone from the Hub's `.env.example` and from the `.env` that `create-app` writes for a Hub, which used to set it to the project directory's name: nothing read it, and an application's name follows from `APP_BASE_PATH`. The commented `API_CLIENT_*` lines are gone for the same reason. The Hub template gains a test that every variable `.env.example` names is one `config:env` lists. `pnpm build` no longer copies `DB_*`, `QUEUE_*`, `REDIS_*`, `SMTP_*`, `API_CLIENT_*` and the notification provider variables into `dist/.env`; nothing reads any of them.

### Patch Changes

- 0231d46: Type-check the paths read through `config.public`. `config.public.get` and `has` now accept only paths declared in the new `PublicAppConfig` interface, and `get` returns that field's type, so a mistyped path or a wrong value type fails `typecheck` instead of reading `undefined` at runtime. A section's owner declares its public fields by augmenting the interface from `@nocobase/app-client`; `i18n.defaultLocale` is declared by the client itself, and `@nocobase/app-plugin-authentication` declares `auth.emailAndPassword.enabled` and `auth.emailAndPassword.disableSignUp`. `PublicConfigPath` and `PublicConfigValue` are exported for code that forwards such a path.
- Updated dependencies [f6c3cd8]
- Updated dependencies [c8ddd7d]
- Updated dependencies [f3917b6]
- Updated dependencies [d18e964]
- Updated dependencies [0231d46]
  - @nocobase/app-server@1.0.0-beta.26
  - @nocobase/app-client@1.0.0-beta.20

## 1.0.0-beta.22

### Minor Changes

- d7543b5: Support users.initialAdmin.email for fresh installations, defaulting to admin@nocobase.com when omitted, and document every initial administrator field in the template configuration examples.

## 1.0.0-beta.21

### Major Changes

- 4e58fe3: Remove `@nocobase/app-plugin-install` and the install mode it existed for. Configuration is written by `nocobase app config init` before an application is started.

  The plugin redirected an application to `/install` whenever the authentication secret was the temporary one the runtime invented for an application with no configuration file. That page could never be reached from an application made by `create-app`, which always wrote a `config.yml` and so never entered install mode; it was undocumented, and a Hub-hosted application receives its configuration from the Hub instead. With the templates no longer shipping a configuration file at all, an unconfigured application has no database driver decision made either, and nothing left to serve the page with.

  `resolveAuthSecret` no longer takes the application root and no longer invents a secret. A secret generated at boot is different on every restart, which silently invalidates every session; a missing one is now an error that names the command which writes it. Applications upgrading from an earlier version remove `@nocobase/app-plugin-install` from `package.json` and drop its entries from `client/plugins.ts` and `server/plugins.ts`; applications that had come to rely on the installation page configure themselves with `pnpm config:init` instead.

### Patch Changes

- cda1175: Allow an administrator to submit a user's existing username during an identity update without triggering a false username conflict.
- e286e0d: Check trusted request origins for cookie-authenticated business writes in the authentication middleware, and name newly seeded administrators "Super Admin".
- 80ef702: Match the user search as literal text, and stop reporting server faults as invalid input.

  `UserAdministrationService.list` now reads through the Repository, whose `includes` treats the search term as literal text: `%` and `_` typed into the user search box mean themselves instead of acting as SQL wildcards, where `%` previously listed every account. The page is ordered by creation time with `id` as a tiebreaker, so accounts created in the same instant cannot repeat or disappear between pages.

  The `/api/users` routes answer `400 INVALID_USER_INPUT` only for their own request parsing. A `TypeError` raised anywhere else, such as a defect in a registered `UserRoleScope`, is no longer returned to the caller as invalid input carrying an internal message; it surfaces as a server error.

- Updated dependencies [4e58fe3]
- Updated dependencies [4e58fe3]
- Updated dependencies [4e58fe3]
- Updated dependencies [4e58fe3]
  - @nocobase/app-server@1.0.0-beta.25
  - @nocobase/db@1.0.0-beta.15
  - @nocobase/app-client@1.0.0-beta.19
  - @nocobase/caching@0.1.0-beta.2
  - @nocobase/service-provider@0.0.2-beta.1

## 0.1.0-beta.20

### Patch Changes

- 709f9ed: Update Better Auth and API keys to 1.7.5 and align fresh authentication databases with provider-based account identity. Existing authentication databases must be recreated; the original account migration has changed and no compatibility migration is provided.
- d4783c2: Guide agents to preserve extension components and page source during customization, disable frontend feature availability reversibly, and enforce disabled operations on the server.
- Updated dependencies [fa01814]
- Updated dependencies [ca3188e]
- Updated dependencies [38e5253]
- Updated dependencies [fa01814]
- Updated dependencies [7bde7bd]
- Updated dependencies [5380642]
- Updated dependencies [3187ace]
- Updated dependencies [5380642]
- Updated dependencies [c5f4438]
- Updated dependencies [3187ace]
- Updated dependencies [38e5253]
- Updated dependencies [38e5253]
  - @nocobase/db@1.0.0-beta.13
  - @nocobase/app-server@1.0.0-beta.23
  - @nocobase/app-client@1.0.0-beta.19
  - @nocobase/caching@0.1.0-beta.2
  - @nocobase/service-provider@0.0.2-beta.1

## 0.1.0-beta.19

### Minor Changes

- 43592e9: Support users.initialAdmin credentials for fresh installations, preserving legacy defaults when omitted and assigning root permission to the configured administrator without resetting existing accounts.

### Patch Changes

- Updated dependencies [43592e9]
  - @nocobase/db@1.0.0-beta.12
  - @nocobase/app-server@1.0.0-beta.22

## 0.1.0-beta.18

### Patch Changes

- e13ed84: Make development logs concise and application-scoped while retaining structured file diagnostics. Route configuration and authentication diagnostics through application logging, reduce routine startup and request noise, distinguish optional AI Skill directories from missing configured paths, and align development console settings across templates. Document that deployed applications need rebuilding to adopt the current logging protocol.
- Updated dependencies [e0c4b3d]
- Updated dependencies [e13ed84]
- Updated dependencies [e13ed84]
- Updated dependencies [e13ed84]
- Updated dependencies [00362cf]
- Updated dependencies [e13ed84]
- Updated dependencies [e13ed84]
  - @nocobase/db@1.0.0-beta.10
  - @nocobase/app-server@1.0.0-beta.19
  - @nocobase/app-client@1.0.0-beta.18
  - @nocobase/caching@0.1.0-beta.2
  - @nocobase/service-provider@0.0.2-beta.1

## 0.1.0-beta.17

### Patch Changes

- 60fa139: Add confirmed user deletion for Hub platform administrators. Protect the current user, the last active platform administrator, and users who own applications. Revoke sessions and API Keys transactionally while retaining an inactive identity record for historical attribution. Prevent new applications and publishing keys from being created for deleted owners.
- 60fa139: Reuse the API Keys plugin through configuration-bound server operations and a scoped Authentication plugin API that preserves hooks and caller-owned transactions. Add per-application publishing API key management in Hub with one-time secret display, scoped Release and Deployment access, expiration, revocation, and current-owner permission checks.
- Updated dependencies [d4ca00e]
- Updated dependencies [24e771f]
- Updated dependencies [26ac480]
  - @nocobase/app-client@1.0.0-beta.18
  - @nocobase/db@1.0.0-beta.9
  - @nocobase/app-server@1.0.0-beta.18
  - @nocobase/caching@0.1.0-beta.2
  - @nocobase/service-provider@0.0.2-beta.1

## 0.1.0-beta.16

### Patch Changes

- 028dd7c: Use host-provided peers for shared database types, authorization errors, service tokens, cache registries, and repository filter metadata. Declare their production providers in all application templates so deployments with automatic peer installation disabled retain the required runtime packages. Document the provider contract for generated plugins.

  Existing applications upgrading these packages must add compatible versions of their required shared peers to production dependencies: @nocobase/db, @nocobase/service-provider, @nocobase/repository-input, @nocobase/authorization, @nocobase/caching, @nocobase/i18n, and @nocobase/queue for the standard server stack, plus @nocobase/ai-employee when using its plugin. Update the lockfile and verify the production install; peer declarations do not remove incompatible historical versions automatically.

- Updated dependencies [028dd7c]
  - @nocobase/app-client@1.0.0-beta.17
  - @nocobase/app-server@1.0.0-beta.17
  - @nocobase/db@1.0.0-beta.8

## 0.1.0-beta.15

### Patch Changes

- 89955c5: Upgrade better-sqlite3 to ^13.0.3 and keep its dependency declaration in @nocobase/db-sqlite only. Remove redundant test dependencies from consumers so they use the same SQLite driver as applications.

  Preserve the bundled musl binary when building applications for Alpine Linux.

- @nocobase/app-server@1.0.0-beta.15
  - @nocobase/db@1.0.0-beta.7

## 0.1.0-beta.14

### Patch Changes

- a60decd: Require an explicit absolute baseDir for Server plugins and resolve migrations, seeds, jobs, and package metadata from the loaded plugin copy. Generate and validate database task manifests during builds so TypeScript and JavaScript share source checksums, with verified legacy JavaScript history conversion and synchronized plugin scaffolding and application templates.
- Updated dependencies [63db898]
- Updated dependencies [63db898]
- Updated dependencies [63db898]
- Updated dependencies [63db898]
- Updated dependencies [a60decd]
- Updated dependencies [1a85a86]
- Updated dependencies [1c70f60]
- Updated dependencies [63db898]
  - @nocobase/app-server@1.0.0-beta.15
  - @nocobase/db@1.0.0-beta.7
  - @nocobase/app-client@1.0.0-beta.16
  - @nocobase/service-provider@0.0.2-beta.1

## 0.1.0-beta.13

### Patch Changes

- c258b92: Reject `auth.secret` and `session.secret` left at the placeholder `config.example.yml` ships.

  The example declares both as live keys carrying `replace-with-a-unique-secret`, so that `@nocobase/create-app` can fill them in by replacing a value rather than by uncommenting a line. That leaves one way to end up running on it: copying `config.example.yml` to `config.yml` by hand and starting the application without editing it. The placeholder is a non-empty string, so every existing check accepted it — and it is the same string in every installation that did this, published in this repository.

  `resolveAuthSecret` and `resolveAppSessionConfig` now refuse it, naming the setting and how to generate a replacement. `@nocobase/app-server/config` exports `PLACEHOLDER_SECRET`, `isPlaceholderSecret`, and `assertSecretIsNotPlaceholder` so that anything else reading a secret out of configuration can apply the same rule.

  Applications generated by `create-app` are unaffected: their `config.yml` has real secrets written into it.

- Updated dependencies [c258b92]
  - @nocobase/app-server@1.0.0-beta.14

## 0.1.0-beta.12

### Minor Changes

- 154e09e: Add `AuthClientPluginRegistry`, an augmentable interface that decides what `AuthClient` is typed as.

  The Better Auth client is created inside this package from the application's config, so its type could never be inferred from the plugins the application actually passes. `AuthClient` was pinned to `usernameClient` instead — too narrow for any plugin an application adds, and a plugin that added one had no way to say so except a cast. A plugin package now augments the registry with its client plugin, and `AuthClient` carries it:

  ```ts
  declare module '@nocobase/app-plugin-authentication/client' {
    interface AuthClientPluginRegistry {
      'api-key': ReturnType<typeof apiKeyClient>;
    }
  }
  ```

  This is the same mechanism Better Auth uses for its own server-side plugin registry. Nothing changes for an application that adds no client plugins: the registry seeds `username`, so `AuthClient` is what it was.

### Patch Changes

- 154e09e: Answer a refused credential with Better Auth's own status and body instead of a 500.

  `getSession()` keeps Better Auth's contract: a session, `null` when nobody is signed in, and a thrown `APIError` when a credential is present but refused — an expired or revoked API key. `Auth` had nothing translating that error at the edge, so it escaped `auth.required()` unhandled and Hono answered 500. `required()` and `optional()` now catch an `APIError` and respond with its status and body: `401 KEY_EXPIRED`, `429 USAGE_EXCEEDED`. Nothing changes for a request carrying no credential or a bad cookie. The realtime principal resolver treats a refused credential as no principal.

- Updated dependencies [c01baf6]
  - @nocobase/app-client@1.0.0-beta.15
  - @nocobase/app-server@1.0.0-beta.13

## 0.1.0-beta.11

### Minor Changes

- f17f3a6: Move the password authentication pages to the application. The authentication plugin keeps only the protocol, session state, guards and headless actions: it no longer declares `/login`, `/register`, `/forgot-password` or `/reset-password`, drops the `client/routes` and `client/route-contracts` entries, and removes the `loginPage`/`registerPage` route override options.

  Each application template now declares those four guest routes in `client/routes.ts` and loads the application-owned pages from `client/pages/auth/`, which compose the preinstalled UI from `client/extensions/nocobase-auth-ui/`. The pages use ordinary relative links; URL handling remains with the application router and basename.

- f17f3a6: Support TypeScript authentication options in application templates and use the native authentication client. Keep authentication plugins and callbacks in editable server and client configuration, with YAML as the default format for deployment settings.

  Runtime assembly now prepares complete configuration before application creation. Module configuration factories use defineAppConfig and defaultAppConfigs, receive the runtime once, and retain their defaults when environment configuration reloads.

### Patch Changes

- 43d25b4: Publish the `nocobase-app-plugin-authentication` Agent Skill with the package. It documents the plugin's public server and client surfaces and walks an application Agent through protecting routes, reading the session and customizing the sign-in pages, adding sign-in methods including a custom Better Auth plugin, managing account lifecycle, and deploying safely. Plugin registration synchronizes it into the application's `.agents/skills/`.

  The package-local `docs/` directory is removed; its content now lives in the Skill and in the NocoBase documentation site.

- ceb356b: Fix published package metadata and database test driver registration.
- 40e2d49: Name session cookies after the port an app is reached on, so two apps sharing a host no longer share a session

  Cookies are scoped by host and path but never by port (RFC 6265), so two apps on one host share a cookie jar even on different ports. The cookie name was the only thing left to separate them, and it was derived from the app name alone — which every standalone app defaults to `main`. Two apps started on different ports both wrote `main.session_token` at path `/main`, so the second sign-in overwrote the first, and the overwritten side sent a token its own database had never issued.

  The prefix now carries the port the app is reached on. A configured `publicOrigin` is authoritative, since it is what browsers actually see rather than the listen port a reverse proxy hides; when it carries no explicit port the prefix stays the bare app name, so an existing `https://example.com` deployment keeps its sessions. The listen port is the fallback for development, where `publicOrigin` is usually unset and the port is the only thing telling two apps apart, and it applies only to a standalone app — an embedded app is merged the same template defaults and so carries a `server.port` the host actually owns. Embedded apps keep the bare name, which their base paths already make distinct.

  Development sessions of standalone apps are invalidated once on upgrade, as is any deployment whose `publicOrigin` names an explicit port. Setting `advanced.cookiePrefix` still overrides all of this.

- ceb356b: Support local `Date` values for `date`, `time`, and `datetime` mutations while
  preserving Better Auth date values when records are read through its adapter.
- Updated dependencies [ceb356b]
- Updated dependencies [f17f3a6]
- Updated dependencies [f17f3a6]
- Updated dependencies [ceb356b]
- Updated dependencies [ceb356b]
- Updated dependencies [ceb356b]
- Updated dependencies [ceb356b]
- Updated dependencies [ceb356b]
- Updated dependencies [ceb356b]
- Updated dependencies [ceb356b]
- Updated dependencies [590861e]
- Updated dependencies [e11b855]
- Updated dependencies [72ed008]
- Updated dependencies [ceb356b]
- Updated dependencies [ceb356b]
- Updated dependencies [ceb356b]
- Updated dependencies [ceb356b]
- Updated dependencies [e11b855]
- Updated dependencies [ceb356b]
- Updated dependencies [e11b855]
- Updated dependencies [ceb356b]
- Updated dependencies [40e2d49]
- Updated dependencies [590861e]
- Updated dependencies [ceb356b]
- Updated dependencies [c960d07]
- Updated dependencies [c960d07]
- Updated dependencies [c960d07]
- Updated dependencies [c960d07]
- Updated dependencies [c960d07]
- Updated dependencies [c960d07]
- Updated dependencies [c960d07]
- Updated dependencies [c960d07]
- Updated dependencies [c960d07]
- Updated dependencies [c960d07]
- Updated dependencies [c960d07]
- Updated dependencies [c960d07]
- Updated dependencies [ceb356b]
- Updated dependencies [ceb356b]
- Updated dependencies [c960d07]
- Updated dependencies [c960d07]
- Updated dependencies [ceb356b]
- Updated dependencies [ceb356b]
- Updated dependencies [ceb356b]
  - @nocobase/app-server@1.0.0-beta.11
  - @nocobase/app-client@1.0.0-beta.14
  - @nocobase/db@1.0.0-beta.5

## 0.1.0-beta.10

### Minor Changes

- e3fa827: Add reusable user administration and Hub-scoped role-based authorization. Authentication now supports disabled accounts, transaction-aware administration, stable duplicate-identity conflicts, Session revocation, and immediate Realtime disconnects. Authorization supports protected Permission Sets, atomic scoped assignment replacement, and Client permission invalidation. The Users page supports protected role options, readable multi-role editing, explicit unassigned states, and a distinction between direct roles and authenticated-user defaults; password reset and database Session revocation share one transaction. The default App exposes its direct Authorization Permission Sets as application roles while keeping System administrator changes in Authorization. The Hub defines Administrator, Operator, and Viewer roles, batch-loads their user assignments, enforces every Hub and user-management action on the server, protects the final enabled Administrator, and hides unauthorized Client controls. Both templates register the reusable Users plugin; Hub exposes Applications, User management, and a read-only role matrix directly in its control-plane navigation, while the default App keeps Users in Settings. Only the Hub template receives Hub roles, disables public sign-up, and omits ordinary App Settings, workflows, notifications, and example plugins.

### Patch Changes

- Updated dependencies [e3fa827]
- Updated dependencies [c3e02bf]
- Updated dependencies [0a3fa83]
- Updated dependencies [1d042c0]
  - @nocobase/app-server@1.0.0-beta.9
  - @nocobase/app-client@1.0.0-beta.12
  - @nocobase/db@1.0.0-beta.4

## 0.1.0-beta.9

### Patch Changes

- 52d1107: Resolve the shared UI packages through the workspace catalog: `@base-ui/react`, `class-variance-authority`, `clsx`, `lucide-react`, `shadcn`, `tailwind-merge`, and `tw-animate-css`.

  Every package already agreed on one version for each of these — the catalog is what keeps them agreeing. A range edited in one manifest and not the others would otherwise put two copies of a UI primitive into an application's bundle, which is the kind of drift nothing reports until a component behaves differently depending on which plugin rendered it.

  Peer dependencies use `catalog:` too. `pnpm pack` resolves it before publishing, so a consumer still reads an ordinary range.

- 52d1107: Declare the packages each plugin's browser code imports as peer dependencies, so an application that installs the plugin can resolve them while a server deployment installs none of them.

  A plugin's `client/` is not bundled by the plugin: `build` is `tsc`, so `dist/client/*.js` keeps its bare imports and the consuming application's Vite build resolves them. That application has only what the published manifest declares, and npm does not publish `devDependencies` — so a client import declared only there fails with `Could not resolve "…"`. `sonner` and `@xyflow/react` both shipped that way. Ten of these plugins appeared to work only because `app-template-default` happened to declare the same package for its own use; `@nocobase/app-plugin-hub`'s CodeMirror imports had no such coincidence and were unresolvable wherever it was installed.

  Peer dependencies are what satisfy both sides. An application installs one shared copy, and a deployment — which sets `autoInstallPeers: false` — installs none, so packages a server never requires stay out of it. Each keeps a matching devDependency so the workspace still resolves it and the version used here stays pinned. None is marked `optional`: an optional peer is not auto-installed anywhere, including in the application that needs it.

  `create-plugin` emits the same shape and its generated `AGENTS.md` teaches it, so a plugin created tomorrow declares its browser packages as peers rather than repeating the mistake.

- 52d1107: Declare each peer dependency once, dropping the devDependency that used to accompany it.

  The pairing was required on the grounds that a peer range is wide enough for development to drift off this repository's copy. It is not: pnpm installs a peer and links it into the plugin's own `node_modules`, resolving `workspace:^` to the same package `workspace:*` would. A plugin with the devDependency removed still links, typechecks, builds, and tests against it — verified against a clean install with every plugin's `node_modules` deleted first.

  What remained was a second declaration that changed nothing and had to be kept in step with the first. `pnpm peers:check` no longer asks for it, and `create-plugin` no longer emits it.

## 0.1.0-beta.8

### Patch Changes

- 0e9505a: Use the application theme's shadow color in the authentication UI registry recipe and keep it aligned with the preinstalled template copies.
- Updated dependencies [9536bf5]
  - @nocobase/app-client@1.0.0-beta.11

## 0.1.0-beta.7

### Minor Changes

- 90a4903: Replace the composite application transport with application-owned `ApiClient` and `RealtimeClient` services. Client plugins, examples, and application templates now use object-style HTTP request options through the shared API client, while realtime subscriptions resolve their dedicated WebSocket client.

### Patch Changes

- 90a4903: Extract the shared realtime wire protocol and browser WebSocket client into `@nocobase/realtime`. Replace the session-specific client reconnect method with a transport-level `reconnect()` operation, and make the application client and server consume the shared package.
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [a864497]
- Updated dependencies [a864497]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
  - @nocobase/db@1.0.0-beta.3
  - @nocobase/app-server@1.0.0-beta.7
  - @nocobase/app-client@1.0.0-beta.10

## 0.1.0-beta.6

### Minor Changes

- cee3251: Add authenticated realtime subscriptions, refresh their identity after authentication changes, and invalidate in-app notification state through user-scoped events.

### Patch Changes

- 813da59: Declare browser-only packages as devDependencies rather than dependencies, and make `react-i18next` an optional peer of `@nocobase/i18n` provided by `@nocobase/app-client`. Client code is bundled by the consuming application, so these entries did nothing for the bundle while `dist/package.json` pulled every one of them into the server deployment to be installed and never required.
- Updated dependencies [8d88ff4]
- Updated dependencies [43d5bf0]
- Updated dependencies [813da59]
- Updated dependencies [cee3251]
  - @nocobase/app-server@1.0.0-beta.6
  - @nocobase/app-client@1.0.0-beta.9
  - @nocobase/db@1.0.0-beta.2
  - @nocobase/service-provider@0.0.2-beta.1

## 0.1.0-beta.5

### Minor Changes

- 174eab5: Consolidate the browser packages into `@nocobase/app-client`.

  `@nocobase/app-sdk` is gone; its API client now lives in `@nocobase/app-client` and is imported from there. `@nocobase/app-portal-sdk` is deprecated and keeps only what still has consumers: `NocoBaseClient` and the runtime configuration it reads, which exist to reach a v2 NocoBase server, and the route surface containers under `/routing`. Its ACL, auth, data, extension, i18n, and system-settings modules are removed, as is the route tree that `/routing` used to export alongside the surfaces.

  `@nocobase/app-client` gains `resolveAppBase()`, which reports the path the application is mounted at.

  Four plugins built their API client at import time instead of resolving it from the application's service container, so they could not see `api.baseURL` from the application configuration. They now resolve it, which means an application that configures a base URL gets one client rather than two that disagree.

  The injected browser global `NOCOBASE_PORTAL_BASE` is renamed to `APP_BASE_PATH`. Its value has always been the `APP_BASE_PATH` environment variable, and the old name grouped it with the settings that address a v2 NocoBase server. Those keep their names. A client and the server that serves it must be upgraded together.

  `@nocobase/app-plugin-data-provider` is removed. It forwarded the Portal data provider, and applications built on the current client runtime do not use it.

  The Hub template is rebuilt from the default template and now runs the same client and server stack as every other v3 application. Its `/api/apps` endpoint and its v2 API proxy are gone, so a hub's `.env` no longer configures them.

  The Portal SDK's template compatibility check is removed with the rest: it had been disabled behind a constant, and its install script cost every generated project a `pnpm-workspace.yaml` `allowBuilds` entry it did not need. `createPortalViteConfig` no longer takes the plugin that injected it.

- 1527426: Declare identity-sensitive runtime packages as peer dependencies of every plugin.

  A plugin used to list `@nocobase/app-server`, `@nocobase/db`, `@nocobase/service-provider`, `@nocobase/i18n`, `@nocobase/queue`, `@nocobase/app-portal-sdk`, and the plugins it builds on among its `dependencies`. Each of these carries state that only works while exactly one copy of the module exists in the process: `ServiceContainer` keys its bindings by the token object itself, React contexts match only the provider created from the same module, and `@nocobase/queue` registers job classes into a global `Locator`. A `dependencies` range lets a package manager install a second copy to satisfy it, which splits that state.

  The monorepo could never show the problem, because `workspace:` links every consumer to one directory. It appears once a plugin is installed from a registry into an application, and it appears at runtime rather than at install time: a service that is registered reports `Service "..." is not registered`, or a context reads `undefined` under a mounted provider.

  Each of these packages is now a peer dependency paired with a devDependency. The peer is the published contract that makes the installing application provide the single copy; the devDependency pins this repository's copy for development and tests, which the deliberately wide peer range does not. Applications built from the templates are unaffected — they already install every one of these packages directly, which is what satisfies the new peer ranges.

  `pnpm plugin:create` generates the same shape, and `pnpm peers:check` enforces it in CI.

### Patch Changes

- Updated dependencies [174eab5]
- Updated dependencies [ab7b341]
- Updated dependencies [174eab5]
  - @nocobase/app-client@1.0.0-beta.6
  - @nocobase/app-server@1.0.0-beta.4
  - @nocobase/db@1.0.0-beta.2
  - @nocobase/snowflake@1.0.0-beta.3
  - @nocobase/service-provider@0.0.2-beta.1

## 0.1.0-beta.4

### Minor Changes

- ac3f033: Replace aggregated application configuration objects and config factories with typed module-owned configuration definitions. Applications now compose defaults, file providers, environment layers, validation, explicit reloads, and subscriptions through `AppConfig`, while providers read their configuration through `app.config.get(definition)`.
- ac3f033: Export every server plugin from its package's `./server` entry point, and update application composition, plugin discovery, and generated plugins to use the unified entry point.

### Patch Changes

- 78cf0a2: Generate runtime-aware TypeScript, ESLint, Node engine, and development dependency configuration for Client-only, Server-only, and full-stack plugins, including stable package-scoped Queue Job identities.

  Keep plugins aligned with the Agent development contract by giving Queue, System Information, and Workflow Routes path-scoped authentication, documenting the Queue API path and Database declaration source accurately, and storing example tests under each plugin's root test directory.

- fb1a752: Unify Client and Server application composition around the explicit `serviceProviders` contribution and rename Client React tree contributions to `reactProviders`.

  Replace Client bootstrap modules with application-owned ServiceProvider lifecycle hooks, make the default Client start through `ClientApplication` and render through the Browser host, and update built-in plugins and runtime inspection to the new static contribution protocol.

- Updated dependencies [fb1a752]
- Updated dependencies [948304d]
- Updated dependencies [ac3f033]
- Updated dependencies [fb1a752]
- Updated dependencies [78cf0a2]
- Updated dependencies [fb1a752]
- Updated dependencies [fb1a752]
  - @nocobase/app-client@1.0.0-beta.5
  - @nocobase/app-server-kit@0.1.0-beta.3
  - @nocobase/caching@0.1.0-beta.2
  - @nocobase/id-generator@0.1.0-beta.2
  - @nocobase/service-provider@0.0.2-beta.1

## 0.1.0-beta.3

### Patch Changes

- ce4eab8: Add a focused ServiceProvider plugin example with a tokenized heartbeat
  service, lifecycle management, and an HTTP status route. Pass the Application
  directly to providers and standardize service access through `app.container`.
- 7cdffbd: Replace separate API and root route arrays with one ordered `routes` contribution array. Route factories now receive the Application, create and return their own Hono router, and are mounted automatically at `/api` or the application root according to their definition.

  Standardize plugin server modules around `providers/index.ts` and `routes/index.ts` collection entries, `services/` domain implementations, and a stable `tokens.ts` public contract.

  Generated plugins now declare conventional database and queue contribution directories by default. Missing optional directories are ignored until executable migrations, seeds, or jobs are added.

  Generated plugins now include an App-facing starter Agent Skill under the package's `skills/` directory. Plugin registration and skill synchronization copy these package-owned Skills into registered applications' `.agents/skills/` directories.

  Unify Client page contributions behind one `routes` loader. Plugins now use `defineAppRoutes()` and `defineSettingsRoutes()` to add child Routes to the application's two built-in Client Routes, mirroring how Server plugins use `defineRootRoutes()` and `defineApiRoutes()` with the built-in Hono routers.

- 7cdffbd: Add explicit `server/plugin.ts` definitions for Providers, API routes, root routes, database sources, and queue jobs. Register routes in a dedicated Application phase after Provider boot, add reusable HTTP and runtime composition helpers to their owning packages, and remove the default template's duplicate runtime layer and legacy plugin discovery contract.
- Updated dependencies [b049266]
- Updated dependencies [7cdffbd]
- Updated dependencies [7cdffbd]
- Updated dependencies [7cdffbd]
- Updated dependencies [ce4eab8]
- Updated dependencies [7cdffbd]
- Updated dependencies [7cdffbd]
- Updated dependencies [7cdffbd]
- Updated dependencies [7cdffbd]
- Updated dependencies [7cdffbd]
  - @nocobase/app-client@1.0.0-beta.4
  - @nocobase/app-server-kit@0.1.0-beta.2
  - @nocobase/caching@0.0.1-beta.1
  - @nocobase/id-generator@0.0.1-beta.1
  - @nocobase/service-provider@0.0.2-beta.0
  - @nocobase/app-database@0.0.1-beta.1

## 0.1.0-beta.2

### Minor Changes

- c8f38c8: Register client plugins explicitly in the application's `client/plugins.ts` instead of discovering them from `nocobase.plugins` through a Vite virtual module.

  Each plugin now ships a `client/plugin.ts` descriptor, exported as `./client/plugin`, that declares its bootstrap, routes, providers, and route component overrides. An application composes them with `defineClientPlugins([...])`, where array order is bootstrap order and a plugin is enabled by being present. The entry is real, type-checked application source: it can be read, diffed, and edited, and Vite reloads it like any other module.

  Plugins can also accept options. `defineClientPlugin` takes an options type that reaches the bootstrap context, the routes and providers factories, and the route component overrides, so an application can pass a custom login page or a notification label at registration.

  `@nocobase/app-plugin-registry-example` only drops its now-unread `nocobase.plugin.client` manifest field; it contributes no client extensions.

- 1a9732a: Re-export the client registration factory as the default from `client/index.ts`, so an application registers a plugin by importing `<package>/client` instead of `<package>/client/plugin`. `client/plugin.ts` still defines the factory and its `./client/plugin` subpath still resolves; the barrel simply re-exports it.

  Every plugin now declares `sideEffects: false`. An application imports the barrel, which also carries types, helpers, and components, and without that declaration a bundler must assume each of those matters and keeps them in the application entry chunk. With it, importing `<package>/client` costs exactly what importing `<package>/client/plugin` cost: the entry chunk is byte-identical for all eight plugins, where before it grew by 696 bytes for authentication and 88 for file.

  The declaration was checked rather than assumed: every client module's top-level statements are pure declarations, with no global assignment and no bare `import './x.css'`. The CSS imports under `app-plugin-workflow/registry` are copied as source by `registry materialize` and never bundled through `exports`. A plugin that later introduces a module-level side effect must drop the declaration.

  `@nocobase/app-plugin-workflow` additionally points `./client` at `./client/index.ts` rather than `./dist/client/index.js`, matching every other plugin. Consuming the built output made the barrel resolve to a stale artifact, which failed the build outright.

### Patch Changes

- Updated dependencies [062f5b1]
- Updated dependencies [c8f38c8]
  - @nocobase/app-client@1.0.0-beta.3

## 0.0.1-beta.1

### Patch Changes

- 509d812: Localize the shadcn UI components used by applications, plugins, and registries so they can customize their presentation independently. Remove the `@nocobase/app-client/ui` entry point and migrate its consumers to package-local components.
- Updated dependencies [509d812]
  - @nocobase/app-client@1.0.0-beta.1

## 0.0.1-beta.0

### Patch Changes

- da1b1b0: 首次发布。
- Updated dependencies [da1b1b0]
  - @nocobase/app-client@0.0.1-beta.0
  - @nocobase/app-database@0.0.1-beta.0
  - @nocobase/app-sdk@0.0.1-beta.0
  - @nocobase/caching@0.0.1-beta.0
