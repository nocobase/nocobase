---
function: "User administration"
---

```json
[
  {
    "key": "users.list",
    "title": "An administrator finds a user",
    "expected": "The Users page shows the matching account and opens that account's details.",
    "permission": true
  },
  {
    "key": "users.create",
    "title": "An administrator creates a user",
    "expected": "A new account with the specified name appears in the Users list.",
    "permission": true
  },
  {
    "key": "users.edit",
    "title": "An administrator edits a user",
    "expected": "The user's details show the updated name after refresh.",
    "permission": true
  },
  {
    "key": "users.disable",
    "title": "An administrator disables a user",
    "expected": "The account is shown as disabled and the user cannot start a new session.",
    "permission": true
  },
  {
    "key": "users.enable",
    "title": "An administrator re-enables a disabled user",
    "expected": "The account can sign in again.",
    "permission": true
  },
  {
    "key": "users.reset-password",
    "title": "An administrator resets a user's password",
    "expected": "The selected user can sign in using the newly set password.",
    "permission": true
  },
  {
    "key": "users.revoke-sessions",
    "title": "An administrator revokes a user's sessions",
    "expected": "A previously signed-in browser for that user is required to sign in again.",
    "permission": true
  },
  {
    "key": "users.set-role",
    "title": "An administrator changes a user's role assignments",
    "expected": "The selected user has the new role in their access details and gains its configured actions.",
    "permission": true
  },
  {
    "key": "users.delete",
    "title": "An administrator removes a disposable user",
    "expected": "The removed account is absent from the Users list and can no longer sign in.",
    "permission": true
  },
  {
    "key": "users.invite",
    "title": "An administrator creates a user invitation",
    "expected": "The pending invitations list contains a new invitation with the intended identity and role.",
    "permission": true
  },
  {
    "key": "users.accept-invite",
    "title": "An invited user accepts an invitation",
    "expected": "The new account can sign in with the role stated in the invitation.",
    "permission": true
  },
  {
    "key": "users.resend-invite",
    "title": "An administrator resends a pending invitation",
    "expected": "The intended test recipient receives a fresh invitation email.",
    "permission": true,
    "requires": [
      "mail"
    ]
  },
  {
    "key": "users.revoke-invite",
    "title": "An administrator revokes a pending invitation",
    "expected": "The invitation can no longer be redeemed by its intended recipient.",
    "permission": true
  }
]
```
