---
'@nocobase/app-plugin-user-sync': patch
---

Show the results of a sync more clearly:

- "Linked" is violet in the preview and the history, so it can be told from "Updated", "Renamed" and "Moved" by color.
- A sync with nothing to write says that everything is up to date, or how many reminders there are, also when the source has users or departments that are always ignored.
- The details of a sync mark a deleted source, and say in red that nothing was written when every item had an error.
- Departments and users without changes look the same in the preview and in the details.
