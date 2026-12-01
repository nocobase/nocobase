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
    "key": "user-scopes.multiple-roles",
    "title": "An administrator lets one role condition name several roles and previews the result",
    "expected": "A new role condition offers one role with Multiple roles off, and choosing another role replaces it; with Multiple roles on, both roles show as chips and Preview lists the first role's people, then the people only the second role adds, each once; a saved single-role condition opens with its role and Multiple roles off, and turning the switch off keeps only the first role."
  },
  {
    "key": "user-scopes.multiple-invalid",
    "title": "A role condition saved with several roles but without Multiple roles is refused",
    "expected": "A saved role condition holding two roles without Multiple roles shows that its saved settings are invalid, with Reset, and Preview lists nobody; resolving the same scope through the API is refused as invalid parameters on that condition's roles."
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
