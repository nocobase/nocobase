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
    "key": "authentication-settings.verify-email-sign-in",
    "title": "A member with an unverified email address signs in while email verification is required",
    "expected": "With the right password, by email or username, the sign-in page says that a verification email was sent and offers Resend verification email; after opening the link in it, the member signs in, also after an administrator changed their address. A wrong password sends nothing and shows the usual message, and sending too often shows Too many attempts. An invalid or expired link returns to the sign-in page, which says how to get a new one.",
    "requires": ["mail"]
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
    "expected": "Leaving with unsaved changes through the settings menu, the back arrow of a phone or the browser's Back asks first, and Keep editing keeps them, while moving between the parts of Email & password asks nothing; when another administrator saved first, the newer values are loaded, the edited input is kept and saving again succeeds. Turning an authenticator on or off with the switch at its top or from its menu applies at once and keeps what is typed in its form.",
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
    "title": "An administrator turns two-factor authentication on and changes its settings",
    "expected": "Two-factor authentication is listed after Email & password and is off at first. Its description links to the Account & security page. Its switch turns it on at once, without a restart, and Account and security then offers it. The issuer and the number of days a device stays trusted apply once saved; 0 days asks for a code at every sign-in, on devices trusted before too, and more than 365 is refused. It does not count as a way to sign in when the last one is turned off.",
    "permission": true
  },
  {
    "key": "authentication-settings.enroll-two-factor",
    "title": "A user sets up two-factor authentication",
    "expected": "On Account and security, the user enters their password, scans the QR code or types the key into an authenticator app, and confirms with a first six-digit code. The backup codes are then shown once to copy and save, and the section says that it is on. A wrong password or code is refused, and leaving before the first code changes nothing.",
    "permission": true
  },
  {
    "key": "authentication-settings.sign-in-with-factor",
    "title": "A user signs in with a password and a second factor",
    "expected": "After the password, the sign-in page asks for the six-digit code. The home page opens only once a valid code or an unused backup code is entered; each backup code works once. With Trust this device chosen, the next sign-in on that device asks for the password only. People who have not set it up sign in as before.",
    "permission": true
  },
  {
    "key": "authentication-settings.remove-two-factor",
    "title": "A user turns off their two-factor authentication or replaces their backup codes",
    "expected": "Both take the user's password. New backup codes replace the old ones, which stop working. Once turned off, the section offers to set it up again and the next sign-in asks for the password only.",
    "permission": true
  },
  {
    "key": "authentication-settings.configure-passkeys",
    "title": "An administrator adds passkey sign-in with the passkey plugin registered",
    "expected": "Passkey is added without filling in anything: the page has only the switch and the name shown by the browser, whose empty field shows the application's name, and no Advanced settings. The sign-in page offers Sign in with a passkey, and Passkey is no longer offered under Add an authenticator. Turning it off with the switch at the top applies at once and removes the button. A passkey is never the last way to sign in: turning off the last other method is refused.",
    "permission": true
  },
  {
    "key": "authentication-settings.enroll-passkey",
    "title": "A user adds a passkey to their account",
    "expected": "The new passkey is listed on Account and security under the name the person gave it, with its device type, whether it is backed up and when it was added; it can be renamed there.",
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
    "expected": "After confirming in a dialog, the passkey disappears from Account and security and no longer signs in.",
    "permission": true
  },
  {
    "key": "authentication-settings.passkey-not-registered",
    "title": "An administrator chooses Passkey while the passkey plugin is not registered",
    "expected": "Add an authenticator offers Passkey and shows one line with the command that registers the plugin and a button that copies it. Nothing can be saved, and the sign-in page and Account and security show no passkey."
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
    "expected": "One Authentication entry opens the settings. Without page access its URL shows Access denied. Reading the settings requires View and changing them Configure, which is high risk: a Custom or system key changes them only when given Configure, and an administrator’s Same as me key does both.",
    "permission": true
  },
  {
    "key": "auth.own-sessions",
    "title": "A member sees and ends only their own sessions",
    "expected": "Account and security lists only the signed-in member's own sessions and devices. Ending one of them signs that session out on its next request, while sessions of other members stay signed in; no other member's sessions are listed or can be ended from this page.",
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
    "expected": "The sign-in page says the account is not linked to a user yet and to link it in Account and security; the existing user is not signed in and nothing is linked.",
    "permission": true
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
    "expected": "The address of the former registration or password tab opens that part of Email & password.",
    "permission": true
  }
]
```
