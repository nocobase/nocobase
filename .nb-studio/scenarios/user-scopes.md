---
function: User scopes (choosing people)
---

```json
[
  {
    "key": "user-scopes.available-conditions",
    "title": "A user adds people in a way that works in the current context",
    "expected": "Add people lists only the permitted types whose required context is available. A record field condition is offered only with a record, and selecting it hides the generic user preview."
  },
  {
    "key": "user-scopes.repair-context",
    "title": "A user corrects a saved condition that requires unavailable record data",
    "expected": "The saved card stays visible with an error until the user removes it or switches to a supported option. With only valid fixed choices left, Preview users is available again."
  },
  {
    "key": "user-scopes.repeated-people",
    "title": "An administrator opens a saved selection that repeats a person",
    "expected": "Each enabled person appears once in first-selected order and the total matches the number of people shown."
  },
  {
    "key": "user-scopes.search",
    "title": "An administrator finds people to choose by name",
    "expected": "Searching user scope candidates for part of a name lists only the enabled people whose name, username or email matches, sorted by name, 20 per page with the total; the next page lists the rest, each person once even when the directory changed between pages, and a disabled account never appears. After the search text changes, the list shows Searching… and offers none of the previous search's people until the new results arrive. Reopening the list starts from everyone with an empty search."
  },
  {
    "key": "user-scopes.saved-names-failed",
    "title": "An administrator opens saved specific users while their names cannot be loaded",
    "expected": "The saved people are shown by their IDs with a message that their names could not be loaded and a Retry button; after Retry succeeds, their names replace the IDs and the message disappears."
  },
  {
    "key": "user-scopes.preview",
    "title": "An administrator previews whom specific users plus a role name",
    "expected": "Resolving specific users B and A followed by the System administrator role answers B, then A, then each administrator not already listed, each person once; a disabled user named in the scope is absent, and the total matches the listed ids."
  },
  {
    "key": "user-scopes.any-condition",
    "title": "A user sees how several ways of choosing people combine",
    "expected": "With one entry no relation note exists; after a second entry is added, a screen reader announces the note \"Everyone below is included; duplicates are counted once.\" with the list."
  },
  {
    "key": "user-scopes.multiple-roles",
    "title": "An administrator lets one role condition name several roles and previews the result",
    "expected": "A new role condition offers one role with Multiple roles off, and choosing another role replaces it; with Multiple roles on, both roles show as chips and Preview lists the first role's people, then the people only the second role adds, each once; a saved single-role condition opens with its role and Multiple roles off, and turning the switch off keeps only the first role."
  },
  {
    "key": "user-scopes.legacy-roles",
    "title": "A role condition saved with several roles before Multiple roles existed keeps working",
    "expected": "A saved role condition holding two roles and no Multiple roles setting opens with both roles as chips and Multiple roles on, shows no invalid message, and Preview lists the first role's people, then the people only the second role adds; resolving it through the API at run time answers the same people in the same order."
  },
  {
    "key": "user-scopes.multiple-invalid",
    "title": "A role condition with Multiple roles explicitly off but several roles is refused",
    "expected": "A saved role condition holding two roles with Multiple roles explicitly off shows that its saved settings are invalid, with Reset, and Preview lists nobody; resolving the same scope through the API is refused as invalid parameters on that condition's roles."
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
  },
  {
    "key": "user-scopes.preview-for-someone",
    "title": "Only people who may edit a user can preview a scope as that user",
    "expected": "A member with Users · View can preview a scope for themselves. For another person, the preview shows matching people if the member can edit that account. A visible account outside the edit scope returns 403. Hidden and missing accounts both return 404 with USER_NOT_FOUND.",
    "permission": true
  },
  {
    "key": "user-scopes.preview-reasoning",
    "title": "An administrator previews a condition that depends on a person",
    "expected": "Preview users first asks whom to preview for. After a person is chosen, it shows the people found and one line with how they were found, from that person through the departments looked in to the people, marking a department without a leader. If the administrator may not edit the chosen user, a message says that previewing for someone else needs permission to edit that user, and nobody is shown.",
    "permission": true
  }
]
```
