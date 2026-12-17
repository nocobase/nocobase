---
function: Authentication settings
---

```json
[
  {
    "key": "authentication-settings.configure-password",
    "title": "An administrator updates password sign-in settings",
    "expected": "The saved password sign-in options are shown when authentication settings are reopened.",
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
    "key": "authentication-settings.guide-switch-type",
    "title": "An administrator switches a provider guide between single sign-on and social sign-in in the address",
    "expected": "The guide starts over with the first provider of the new type, nothing stays locked, and its title and breadcrumb name the new type.",
    "permission": true
  },
  {
    "key": "authentication-settings.sign-in-page-entries",
    "title": "An administrator checks which sign-in options the sign-in page offers",
    "expected": "Sign-in page contents, above the sign-in method list, puts each enabled sign-in option that adds a button, such as the platform's own sign-in, under Shown, and puts entries that are off or configured without a button under Not shown with the reason; third-party sign-in buttons are listed as not shown only when the sign-in page has none."
  },
  {
    "key": "authentication-settings.sign-in-page-declared-methods",
    "title": "An administrator checks whether an enabled sign-in method appears on the sign-in page",
    "expected": "With LDAP enabled, Sign-in page contents lists the LDAP tab under its configured name in Shown when the application declares it in authentication({ signInMethods }), and in Not shown as enabled but not shown on the sign-in page when the application declares other methods only."
  },
  {
    "key": "authentication-settings.reset-link-validity",
    "title": "An administrator checks how long password reset links stay valid",
    "expected": "With email password recovery turned on, Password & recovery shows Reset link valid for 1 hour from Default, or the configured duration from config.yml once auth.emailAndPassword.resetPasswordTokenExpiresIn is set and the application restarted, apart from how long sign-ins last."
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
    "expected": "One Authentication entry opens the sign-in, SSO, two-factor, and passkey guides. Without page access their URLs show Access denied. Reading the settings also requires View and a signed-in person, even for an administrator’s API key.",
    "permission": true
  },
  {
    "key": "auth.own-sessions",
    "title": "A member sees and ends only their own sessions",
    "expected": "Account and security lists only the signed-in member's own sessions and devices. Ending one of them signs that session out on its next request, while sessions of other members stay signed in; no other member's sessions are listed or can be ended from this page.",
    "permission": true
  }
]
```
