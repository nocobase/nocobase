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
    "expected": "Automatic sign-in and account selection preserve the chosen identity’s business permissions. The demo data card shows View only, and attempts to import, clear, reset, or change configuration require password sign-in. The data and settings stay unchanged.",
    "permission": true
  },
  {
    "key": "demo-mode.phone-switch",
    "title": "A visitor on a phone switches the demo account from the header",
    "expected": "On a 390px phone the header stays on one line and its demo button reads only the short text, such as Demo; the visitor picks another account from it and the same page reloads as that account."
  }
]
```
