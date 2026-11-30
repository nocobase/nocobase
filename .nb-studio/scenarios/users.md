---
function: Users
---

# Users

```json
[
  {
    "key": "users.actions-follow-grants",
    "title": "What an administrator may do to members follows their user grants",
    "expected": "An identity holding only Users · View sees the member list and member details but is offered no invite, create, edit, disable, delete, reset-password, revoke-sessions or assign-role controls, and each of those requests sent directly is refused with 403 and changes nothing. An identity that also holds Users · Invite can invite a member, still without the other controls. A member without any user grant does not see Users.",
    "permission": true
  },
  {
    "key": "users.self-and-last-admin",
    "title": "An administrator cannot delete themselves or disable the last superuser",
    "expected": "Deleting one's own account is refused with a message that self-deletion is not allowed, and disabling or deleting the last remaining superuser is refused as the last assignment; both accounts stay enabled and can still sign in.",
    "permission": true
  },
  {
    "key": "users.disabled-locked-out",
    "title": "A disabled member can no longer use the application",
    "expected": "After an administrator disables a member, that member cannot sign in, an existing session of theirs is refused on its next request, and a sharing rule naming them no longer gives them anything. After the account is enabled again, the member signs in and sees the same pages as before.",
    "permission": true
  },
  {
    "key": "users.invitation-link",
    "title": "An invitation link works only for the person invited and stays with its inviter",
    "expected": "Opening a valid invitation link without signing in shows the invitation and lets the invited person accept it; once accepted, revoked or expired, the same link shows that the invitation can no longer be used. Only the administrator who created the invitation can copy its link again; another administrator with the invite grant may resend it by email but is refused the link. A made-up token shows that the invitation does not exist.",
    "permission": true
  }
]
```
