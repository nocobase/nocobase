---
function: User sync history
---

```json
[
  {
    "key": "user-sync-history.list",
    "title": "An administrator looks at earlier syncs",
    "expected": "History lists every confirmed sync, newest first, with source, result, outcome and operator. It can be filtered by source and by several results, which the filter shows in the same colors as the list, and the filters stay in the address.",
    "permission": true
  },
  {
    "key": "user-sync-history.details",
    "title": "An administrator opens one sync",
    "expected": "The details show who ran it and when, how many users and departments were read, the departments as a tree with what changed, and for each user the outcome, the reason and what was changed. Users can be searched and filtered by outcome; a refresh keeps the search, the filter and the page, and closing the details shows the list as it was.",
    "permission": true
  },
  {
    "key": "user-sync-history.deleted-source",
    "title": "The source of an earlier sync was deleted",
    "expected": "The sync stays in the history under the name the source had and is marked as deleted, in the list and in the details. It can still be chosen as a filter."
  },
  {
    "key": "user-sync-history.incomplete",
    "title": "A sync was interrupted or wrote nothing",
    "expected": "The history says that writing did not finish or that nothing was written, not only that it failed. When every item had an error, the details say at the top, in red, that nothing was written."
  },
  {
    "key": "user-sync-history.restore-ignored",
    "title": "An administrator restores a user or a department that is always ignored",
    "expected": "The settings of the source list who and what is always ignored, with who set it and when. Restoring one takes effect at once without saving the form, and the next sync asks about it again.",
    "permission": true
  },
  {
    "key": "user-sync-history.access",
    "title": "Someone without the permission to manage user sync opens the history or the address of a sync",
    "expected": "The page shows that access is denied, and every request is refused.",
    "permission": true
  }
]
```
