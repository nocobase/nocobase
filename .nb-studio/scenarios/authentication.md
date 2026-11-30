---
function: Sign-in and account security
---

# Sign-in and account security

```json
[
  {
    "key": "auth.settings-access",
    "title": "Only a role with authentication settings access configures sign-in methods",
    "expected": "An identity holding Authentication settings · View sees Authentication in System settings with its sign-in methods, SSO, two-factor and passkey pages. A member without it does not see the entry, the pages' URLs show \"Access denied\", and the settings API answers 403.",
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
