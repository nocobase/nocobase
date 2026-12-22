---
function: Authentication settings
---

```json
[
  {
    "key": "authentication-settings.configure-password",
    "title": "An administrator changes the password rules and password recovery in place",
    "expected": "After saving from the bar on Password & recovery, the new minimum and maximum lengths apply to the next registration or password change without a restart, a minimum above the maximum is refused under its input, and reopening the page shows the saved values.",
    "permission": true
  },
  {
    "key": "authentication-settings.configure-registration",
    "title": "An administrator turns self-registration off in place",
    "expected": "After saving on the Registration tab, the sign-in page no longer offers sign-up and the server refuses registrations without a restart; turning it on again brings both back. Email verification cannot be turned on while the application has no verification email sender.",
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
    "expected": "A setting an environment variable or the code fixes shows its value as text with its source; without the Configure permission of Authentication, or without a configuration store, every setting shows as text with only its source, and one note at the top says why.",
    "permission": true
  },
  {
    "key": "authentication-settings.settings-unsaved",
    "title": "An administrator leaves or saves the Authentication settings with changes someone else saved first",
    "expected": "Leaving with unsaved changes asks first; when another administrator saved first, the newer values are loaded, the edited input is kept and saving again succeeds.",
    "permission": true
  },
  {
    "key": "authentication-settings.issue-view",
    "title": "An administrator follows a problem listed at the top of the Authentication page",
    "expected": "View opens the tab of the setting to fix and moves to it; after the fix is saved, the problem is no longer listed.",
    "permission": true
  },
  {
    "key": "authentication-settings.configure-sso",
    "title": "An administrator configures a single sign-on provider",
    "expected": "The configured provider appears among the application's sign-in options.",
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
    "title": "An administrator adds another sign-in provider when single sign-on and social sign-in are already on",
    "expected": "Add a provider on the single sign-on or social row opens its guide, with System settings › Authentication › the guide's title in the breadcrumb.",
    "permission": true
  },
  {
    "key": "authentication-settings.open-method-guide",
    "title": "An administrator opens the guide to turn on a sign-in method that is not configured",
    "expected": "How to enable on the single sign-on, social account, two-factor or passkey row shows that method's guide in place of the sign-in method list, matching the address and breadcrumb; going back shows the sign-in method list again."
  },
  {
    "key": "authentication-settings.linkable-providers",
    "title": "A member chooses an account to link on the Security page",
    "expected": "The list includes fully configured providers from each single sign-on registration under their configured names and omits incomplete and internal providers."
  },
  {
    "key": "authentication-settings.provider-incomplete",
    "title": "An administrator checks a provider configured without its client secret",
    "expected": "With GitHub configured without clientSecret as the only social provider, the Social accounts row shows Incomplete instead of On and says github is missing clientSecret; once clientSecret is set and the application restarted, the row shows On without the warning."
  },
  {
    "key": "authentication-settings.users-link-permission",
    "title": "An administrator who can open Authentication settings looks for where to invite users",
    "expected": "On the Registration tab, an identity that may also read users sees Invite in Users, which opens User management; an identity that may open Authentication settings but not read users sees no such entry.",
    "permission": true
  },
  {
    "key": "authentication-settings.guide-choose-provider",
    "title": "An administrator chooses another provider in a single sign-on or social sign-in guide",
    "expected": "Only the chosen provider is selected, and the identifier, callback URL and prompt all name it.",
    "permission": true
  },
  {
    "key": "authentication-settings.guide-switch-type",
    "title": "An administrator switches a provider guide between single sign-on and social sign-in in the address",
    "expected": "The guide starts over with the first provider of the new type, nothing stays locked, and its title and breadcrumb name the new type.",
    "permission": true
  },
  {
    "key": "authentication-settings.sign-in-page-entries",
    "title": "An administrator checks which sign-in options the sign-in page offers",
    "expected": "Sign-in page contents lists each enabled sign-in option that adds a button, such as the platform's own sign-in, and says third-party sign-in buttons are not shown only when the sign-in page has none."
  },
  {
    "key": "authentication-settings.sign-in-page-declared-methods",
    "title": "An administrator checks whether an enabled sign-in method appears on the sign-in page",
    "expected": "With LDAP enabled, Sign-in page contents lists the LDAP tab under its configured name when the application declares it in authentication({ signInMethods }), and as enabled but not shown on the sign-in page when the application declares other methods only."
  },
  {
    "key": "authentication-settings.unlink-account",
    "title": "A user unlinks an external account",
    "expected": "After confirming in a dialog, the account shows Not linked; cancelling the dialog keeps it linked.",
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
    "title": "A member opens the authentication setup guides",
    "expected": "One Authentication entry opens the sign-in, SSO, two-factor, and passkey guides. Without page access their URLs show Access denied. Reading the settings requires View and changing them Configure, which is high risk: an administrator’s Same as me key reads them and cannot change them, and a Custom or system key given Configure can.",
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
    "expected": "With auth.authenticators.device.enabled saved as false, asking for a device code is refused without a restart, on every running instance, and Device authorization is no longer On; restoring the value brings it back. Signed-in sessions, password sign-in and API keys keep working throughout."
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
  }
]
```
