---
function: Authentication settings
---

```json
[
  {
    "key": "authentication-settings.configure-password",
    "title": "An administrator changes the password rules and password recovery in place",
    "expected": "After saving Email & password under Authenticators, the new minimum and maximum lengths apply to the next registration or password change without a restart, a minimum above the maximum is refused under its input, and reopening the page shows the saved values.",
    "permission": true
  },
  {
    "key": "authentication-settings.configure-registration",
    "title": "An administrator turns self-registration off in place",
    "expected": "After saving on Registration & invitations of Email & password, the sign-in page no longer offers sign-up and the server refuses registrations without a restart; turning it on again brings both back. Email verification cannot be turned on while the application has no verification email sender.",
    "permission": true
  },
  {
    "key": "authentication-settings.configure-sessions",
    "title": "An administrator changes session lifetime and sign-in rate limiting in place",
    "expected": "After saving on Sessions & security, new sign-ins stay signed in for the saved lifetime, and with rate limiting on, sign-in attempts beyond the saved number within the window are refused until it ends.",
    "permission": true
  },
  {
    "key": "authentication-settings.settings-read-only",
    "title": "A person looks at a setting they cannot change on the Authentication page",
    "expected": "A setting an environment variable or the code fixes cannot be changed and names what sets it. Without the Configure permission of Authentication, or without a configuration store, nothing can be changed and one line of text at the top says why; values under Sessions & security also name their source. No authenticator's settings show a Source line, whether it was saved here or comes from the code or the deployment.",
    "permission": true
  },
  {
    "key": "authentication-settings.settings-unsaved",
    "title": "An administrator leaves or saves the Authentication settings with changes someone else saved first",
    "expected": "Leaving with unsaved changes asks first; when another administrator saved first, the newer values are loaded, the edited input is kept and saving again succeeds. Turning an authenticator on or off with the switch at its top or from its menu applies at once and keeps what is typed in its form.",
    "permission": true
  },
  {
    "key": "authentication-settings.form-switches",
    "title": "An administrator changes a switch inside an authenticator's form",
    "expected": "Sign-in with a username under Email & password and Bearer token access under Command line sign-in change only once Save is chosen, together with the other changes of the form, and Discard changes puts them back. When only a part could be saved, the page says so and keeps the rest unsaved.",
    "permission": true
  },
  {
    "key": "authentication-settings.configure-sso",
    "title": "An administrator configures a single sign-on provider",
    "expected": "An OIDC provider added under Authenticators appears as a button with its configured name on the sign-in page after a reload, without a restart, and disappears once it is turned off.",
    "permission": true
  },
  {
    "key": "authentication-settings.sso-login",
    "title": "A user signs in with a configured identity provider",
    "expected": "The user reaches the home page under the account associated with the external identity.",
    "permission": true
  },
  {
    "key": "authentication-settings.configure-two-factor",
    "title": "An administrator updates the two-factor policy",
    "expected": "Authentication settings show the saved second-factor policy.",
    "permission": true
  },
  {
    "key": "authentication-settings.enroll-two-factor",
    "title": "A user enables an authenticator as a second factor",
    "expected": "The security page shows an active authenticator for that account.",
    "permission": true
  },
  {
    "key": "authentication-settings.sign-in-with-factor",
    "title": "A user signs in with a password and authenticator code",
    "expected": "The home page opens only after the valid second factor is accepted.",
    "permission": true
  },
  {
    "key": "authentication-settings.remove-two-factor",
    "title": "A user removes their authenticator enrollment",
    "expected": "The account's security page no longer lists the removed authenticator.",
    "permission": true
  },
  {
    "key": "authentication-settings.configure-passkeys",
    "title": "An administrator enables passkey sign-in",
    "expected": "The saved policy enables the passkey option on the sign-in page.",
    "permission": true
  },
  {
    "key": "authentication-settings.enroll-passkey",
    "title": "A user adds a passkey to their account",
    "expected": "The new passkey is listed under that account's security settings.",
    "permission": true,
    "requires": ["device"]
  },
  {
    "key": "authentication-settings.passkey-sign-in",
    "title": "A user signs in with a registered passkey",
    "expected": "The home page opens under the account that registered the passkey.",
    "permission": true,
    "requires": ["device"]
  },
  {
    "key": "authentication-settings.remove-passkey",
    "title": "A user removes a passkey",
    "expected": "The removed passkey disappears from the account's security page.",
    "permission": true
  },
  {
    "key": "authentication-settings.add-provider",
    "title": "An administrator starts adding an authenticator",
    "expected": "The add button above the list opens the choice of type and that type's fields beside the list, without leaving the page; leaving with typed values asks first.",
    "permission": true
  },
  {
    "key": "authentication-settings.open-method-guide",
    "title": "An administrator opens the two-factor or passkey guide by its address",
    "expected": "The guide shows in place of the Authentication page, matching the address and breadcrumb; going back shows the Authentication page. The page itself offers neither method."
  },
  {
    "key": "authentication-settings.linkable-providers",
    "title": "A member chooses an account to link on the Security page",
    "expected": "The list includes fully configured providers from each single sign-on registration under their configured names and omits incomplete and internal providers."
  },
  {
    "key": "authentication-settings.provider-incomplete",
    "title": "An administrator checks a provider configured without its client secret",
    "expected": "With GitHub configured in code without clientSecret, GitHub is marked as having a problem in the list and its details say clientSecret is missing; once clientSecret is set and the application restarted, the mark and the text are gone."
  },
  {
    "key": "authentication-settings.users-link-permission",
    "title": "An administrator who can open Authentication settings looks for where to invite users",
    "expected": "On Registration & invitations of Email & password, an identity that may also read users sees Invite in Users, which opens User management; an identity that may open Authentication settings but not read users sees no such entry.",
    "permission": true
  },
  {
    "key": "authentication-settings.sign-in-page-entries",
    "title": "An administrator checks whether an authenticator in use appears on the sign-in page",
    "expected": "An authenticator that is on but has no button or form on the sign-in page says so in its details; one the sign-in page shows says nothing."
  },
  {
    "key": "authentication-settings.sign-in-page-declared-methods",
    "title": "An administrator checks whether an enabled sign-in method appears on the sign-in page",
    "expected": "With LDAP enabled, its details say nothing when the application declares it in authentication({ signInMethods }), and that it is on but not shown on the sign-in page when the application declares other methods only."
  },
  {
    "key": "authentication-settings.unlink-account",
    "title": "A user unlinks an external account",
    "expected": "After confirming in a dialog, the account shows Not linked; cancelling the dialog keeps it linked. The last account the person can still sign in with cannot be unlinked, including while password sign-in is off and they only have a password besides it.",
    "permission": true
  },
  {
    "key": "authentication-settings.sign-out-other-devices",
    "title": "A user signs out of all their other devices",
    "expected": "After confirming in a dialog, only this device is listed under Signed-in devices and the other devices must sign in again.",
    "permission": true
  },
  {
    "key": "authentication-settings.linked-accounts-failure",
    "title": "A user opens Account and security while linked accounts cannot be read",
    "expected": "The section says the linked accounts could not be loaded and offers Retry; no provider is shown as not linked until the accounts are read."
  },
  {
    "key": "auth.settings-access",
    "title": "A member opens the Authentication settings",
    "expected": "One Authentication entry opens the settings. Without page access its URL and those of the two-factor and passkey guides show Access denied. Reading the settings requires View and changing them Configure, which is high risk: a Custom or system key changes them only when given Configure, and an administrator’s Same as me key does both.",
    "permission": true
  },
  {
    "key": "auth.own-sessions",
    "title": "A member sees and ends only their own sessions",
    "expected": "Account and security lists only the signed-in member's own sessions and devices. Ending one of them signs that session out on its next request, while sessions of other members stay signed in; no other member's sessions are listed or can be ended from this page.",
    "permission": true
  },
  {
    "key": "authentication-settings.authenticator-hot-switch",
    "title": "An administrator turns an authenticator off and on again in the application's configuration",
    "expected": "With auth.authenticators.device.enabled saved as false, asking for a device code is refused without a restart, on every running instance, and command line sign-in is shown as off; restoring the value brings it back. Signed-in sessions, password sign-in and API keys keep working throughout."
  },
  {
    "key": "authentication-settings.authenticator-broken-entry",
    "title": "An application starts with one broken authenticator among working ones",
    "expected": "The application starts, the log names the broken authenticator and what is wrong without showing its secret, and every other way to sign in works. config check reports the entry as an error."
  },
  {
    "key": "authentication-settings.authenticator-code-first",
    "title": "A developer configures the same sign-in method in code and as an authenticator",
    "expected": "The plugin or provider in server/config/auth.ts is the one in use, it stays on when the authenticator is turned off, and the other authenticators are unaffected."
  },
  {
    "key": "authentication-settings.authenticator-add",
    "title": "An administrator adds an authenticator",
    "expected": "The form shows the fields of the chosen type and the callback URL to register. After saving, the authenticator is selected in the list and on, the sign-in page offers it without a restart, and its client secret is never shown again; the form only says that one is saved.",
    "permission": true
  },
  {
    "key": "authentication-settings.social-tenant",
    "title": "An administrator switches a social sign-in between Microsoft and another provider",
    "expected": "Tenant ID shows only while Microsoft is the provider, both when adding and when changing one. Switching back before saving brings the typed tenant back; after another provider is saved, the tenant is gone.",
    "permission": true
  },
  {
    "key": "authentication-settings.authenticator-secret-like-name",
    "title": "An administrator manages an authenticator whose name reads like a secret",
    "expected": "The built-in api-key and an authenticator added as corp-token are both listed with their state. corp-token can be turned off and deleted, api-key can be turned off and restored, and the other authenticators keep showing their settings and can still be deleted.",
    "permission": true
  },
  {
    "key": "authentication-settings.authenticator-invalid-duration",
    "title": "An administrator enters a code lifetime that is not a length of time",
    "expected": "Saving Command line sign-in is refused with one sentence that names the field and gives examples such as 10m, and the saved value stays in use.",
    "permission": true
  },
  {
    "key": "authentication-settings.authenticator-test",
    "title": "An administrator tests an authenticator before saving it",
    "expected": "Test connection at the top of the settings says whether the identity provider can be reached and accepts the credentials typed in the form, and nothing is saved. Repeated tests are refused for a minute.",
    "permission": true
  },
  {
    "key": "authentication-settings.authenticator-edit-secret",
    "title": "An administrator changes an authenticator without typing its secret again",
    "expected": "The other settings change at once, the saved secret stays in use, and people keep signing in with the provider.",
    "permission": true
  },
  {
    "key": "authentication-settings.authenticator-secret-other-server",
    "title": "An administrator points an authenticator at another server without typing its secret again",
    "expected": "Testing and saving are both refused with a message asking for the secret again, and the saved settings stay as they were.",
    "permission": true
  },
  {
    "key": "authentication-settings.authenticator-identity-change",
    "title": "An administrator changes the issuer of an authenticator people have linked",
    "expected": "A dialog says how many linked accounts may no longer sign in. Cancelling keeps the saved settings; confirming saves the change.",
    "permission": true
  },
  {
    "key": "authentication-settings.authenticator-delete",
    "title": "An administrator deletes an authenticator",
    "expected": "The menu of its row offers Delete. After confirming, it leaves the list and the sign-in page. One that a notification channel uses cannot be deleted and names that channel, and one from config.yml or the code offers no delete.",
    "permission": true
  },
  {
    "key": "authentication-settings.authenticator-restore",
    "title": "An administrator restores an authenticator from config.yml they had changed",
    "expected": "After confirming, the values saved here are removed and the ones from config.yml are in use again.",
    "permission": true
  },
  {
    "key": "authentication-settings.authenticator-conflict",
    "title": "An administrator saves an authenticator someone else changed first",
    "expected": "The save is refused with the reason, the typed values stay in the form, and saving again succeeds.",
    "permission": true
  },
  {
    "key": "authentication-settings.managed-link-any-email",
    "title": "A signed-in user links an account whose email differs from theirs",
    "expected": "The account shows as linked in Account and security, and the user signs in with it from then on.",
    "permission": true
  },
  {
    "key": "authentication-settings.managed-no-email-merge",
    "title": "A person signs in with a provider account whose email belongs to an existing user",
    "expected": "The sign-in page says the account is not linked to a user yet and to link it in Account and security; the existing user is not signed in and nothing is linked."
  },
  {
    "key": "authentication-settings.sign-in-provider-refused",
    "title": "A person comes back from an identity provider without being signed in",
    "expected": "The sign-in page says once why, such as a cancelled sign-in or no matching user, and password sign-in still works."
  },
  {
    "key": "authentication-settings.sign-in-entries-unavailable",
    "title": "A person opens the sign-in page while its list of providers cannot be read",
    "expected": "The password form shows without waiting and signs the person in."
  },
  {
    "key": "authentication-settings.sign-in-after-sign-out",
    "title": "A person signs out inside an identity provider's own app",
    "expected": "The sign-in page stays open instead of signing them in again at once; the provider's button signs them in."
  },
  {
    "key": "authentication-settings.password-off",
    "title": "An administrator turns password sign-in off and on again",
    "expected": "Turned off while another way to sign in is on, signing in by email or username and registering with a password are refused at once and the sign-in page shows no password form. Turned on again, everyone signs in with the same username and password as before.",
    "permission": true
  },
  {
    "key": "authentication-settings.last-sign-in-method",
    "title": "An administrator tries to remove the last way to sign in",
    "expected": "Turning off password sign-in, or turning off or deleting the only identity provider while password sign-in is off, is refused with a message to enable another way first, and it stays in use.",
    "permission": true
  },
  {
    "key": "authentication-settings.former-addresses",
    "title": "An administrator opens a saved address of the former Authentication page",
    "expected": "The address of the former registration or password tab opens that part of Email & password, and the one of the single sign-on guide opens the Authenticators tab.",
    "permission": true
  },
  {
    "key": "authentication-settings.authenticator-activation",
    "title": "An administrator chooses a type the application offers but does not run yet",
    "expected": "The page shows how to activate it and offers nothing to save; without such a type registered, only types the application runs are offered.",
    "permission": true
  }
]
```
