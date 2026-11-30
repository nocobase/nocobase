---
function: "Sign-in and account recovery"
---

```json
[
  {
    "key": "access.sign-in",
    "title": "A registered user signs in with a password",
    "expected": "The user lands on the home page with their account shown in the menu.",
    "permission": true
  },
  {
    "key": "access.reject-credentials",
    "title": "A user tries to sign in with an incorrect password",
    "expected": "The sign-in form explains that the credentials are invalid and the session stays signed out.",
    "permission": true
  },
  {
    "key": "access.sign-out",
    "title": "A signed-in user signs out",
    "expected": "The sign-in page opens and the previous session can no longer open a protected page.",
    "permission": true
  },
  {
    "key": "access.register",
    "title": "A visitor registers when self-registration is open",
    "expected": "The new account can sign in and reach the home page.",
    "permission": true
  },
  {
    "key": "access.registration-closed",
    "title": "A visitor opens registration when self-registration is closed",
    "expected": "The visitor cannot create an account through the registration page.",
    "permission": true
  },
  {
    "key": "access.recover-password",
    "title": "A user requests a password reset email",
    "expected": "The user's inbox receives a reset link for that account.",
    "permission": true,
    "requires": [
      "mail"
    ]
  },
  {
    "key": "access.reset-password",
    "title": "A user changes a password through the reset link",
    "expected": "Only the new password signs in after the reset.",
    "permission": true,
    "requires": [
      "mail"
    ]
  },
  {
    "key": "access.cli-device-login",
    "title": "A user authorizes a command-line session from the device page",
    "expected": "The waiting command line can run as the approving user's identity.",
    "permission": true
  }
]
```
