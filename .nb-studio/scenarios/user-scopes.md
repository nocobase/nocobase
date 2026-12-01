---
function: User scopes (choosing people)
---

```json
[
  {
    "key": "user-scopes.search",
    "title": "An administrator finds people to choose by name",
    "expected": "Searching user scope candidates for part of a name lists only the enabled people whose name, username or email matches, sorted by name, 20 per page with the total; the next page lists the rest, and a disabled account never appears."
  },
  {
    "key": "user-scopes.preview",
    "title": "An administrator previews whom specific users plus a role name",
    "expected": "Resolving specific users B and A followed by the System administrator role answers B, then A, then each administrator not already listed, each person once; a disabled user named in the scope is absent, and the total matches the listed ids."
  },
  {
    "key": "user-scopes.refused",
    "title": "A scope that names a deleted role or an unknown condition type is refused",
    "expected": "Resolving a scope whose second condition names a role that has been deleted answers that the role no longer exists and names the second condition; a condition with a type no plugin provides is refused as unavailable, and neither returns any people."
  },
  {
    "key": "user-scopes.permission",
    "title": "Only people who may view users can search and resolve user scopes",
    "expected": "An identity holding Users · View can list the condition types, search candidates and resolve a scope, and its command line offers the user scope commands; a member without any user grant is refused with 403 on all three and is not offered those commands; an anonymous request is refused with 401.",
    "permission": true
  }
]
```
