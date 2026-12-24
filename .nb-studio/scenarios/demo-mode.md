---
function: Demo access
---

```json
[
  {
    "key": "demo-mode.settings",
    "title": "An operator reviews Demo Mode settings",
    "expected": "In Demo Mode an authorized viewer sees the saved policy and enabled identities. An administrator signed in with a password can manage data and configuration through the API. An API key can read its permitted settings. A key or an agent changes the configuration or resets data only when it was given both viewing and managing them. Outside Demo Mode the entry is absent.",
    "permission": true
  },
  {
    "key": "demo-mode.sign-in",
    "title": "A visitor uses an enabled demo identity",
    "expected": "Automatic sign-in and account selection preserve the chosen identity’s business permissions. Without the reset passphrase, visitors cannot reset, import, clear, or configure the demo. The data and settings stay unchanged.",
    "permission": true
  },
  {
    "key": "demo-mode.guest-entry",
    "title": "A visitor opens a sign-in or registration link",
    "expected": "The visitor enters the requested return page or the home page without seeing a sign-in form. When automatic entry is disabled or fails, the sign-in page stays usable without repeated redirects."
  },
  {
    "key": "demo-mode.reset",
    "title": "A viewer restores the original demo data",
    "expected": "After confirming with the deployment passphrase, the viewer sees progress followed by the original sample records or a failure reason. A second reset is unavailable during the operation. Without a configured passphrase the button is absent and the data stays unchanged.",
    "permission": true
  },
  {
    "key": "demo-mode.lock",
    "title": "A visitor retries an incorrect reset passphrase",
    "expected": "An incorrect entry shows an error. After five consecutive mistakes, visitors see a 15-minute lock even in a new session and the data stays unchanged."
  },
  {
    "key": "demo-mode.phone-switch",
    "title": "A visitor on a phone switches the demo account from the header",
    "expected": "On a 390px phone the header stays on one line and its demo button reads only the short text, such as Demo; the visitor picks another account from it and the same page reloads as that account."
  }
]
```
