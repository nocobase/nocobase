---
function: Authenticators in Authentication settings
---

```json
[
  {
    "key": "authentication-settings-authenticators.unsafe-discovery",
    "title": "An administrator tests an OIDC provider that redirects or changes its discovery URL while keeping a saved secret",
    "expected": "Redirects and cross-origin token endpoints from a changed discovery URL are rejected. A separate token origin works with the saved discovery URL or a newly entered secret.",
    "permission": true
  },
  {
    "key": "authentication-settings.add-provider",
    "title": "An administrator starts adding an authenticator",
    "expected": "The add button above the list opens the choice of type and that type's fields beside the list, without leaving the page; leaving with typed values asks first.",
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
    "key": "authentication-settings.authenticator-title",
    "title": "An administrator recognizes authenticators by their titles in the list",
    "expected": "Each row of the list shows only its state, icon, title and menu. Built-in methods show their type's name; an added authenticator shows its name on the sign-in page when it has one, otherwise the name typed when it was added, even when that differs from its social provider. The title above the settings is the same.",
    "permission": true
  },
  {
    "key": "authentication-settings.social-name",
    "title": "An administrator names a new social sign-in",
    "expected": "The name and the name on the sign-in page follow the chosen provider, such as github and GitHub, each until it is typed. Once added, the name on the sign-in page is both the title in the list and the text of the sign-in button; left empty, the list shows the name and the button the provider's own name.",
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
    "title": "An administrator changes the setting an authenticator recognizes people by, such as the issuer or the external ID attribute",
    "expected": "A dialog asks first when people have linked accounts, when a user synchronization source uses the authenticator, or both. It gives the number of linked accounts and the names of the sources it applies to. Cancelling keeps the saved settings; confirming saves the change. Without either, the change saves at once.",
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
    "key": "authentication-settings.authenticator-activation",
    "title": "An administrator chooses a type the application offers but does not run yet",
    "expected": "The page shows how to activate it and offers nothing to save; without such a type registered, only types the application runs are offered.",
    "permission": true
  }
]
```
