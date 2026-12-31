---
function: Page access of a role
---

```json
[
  {
    "key": "roles.page-defaults-undo",
    "title": "An administrator opens a page for a role and keeps or undoes the View it brings",
    "expected": "Checking a page under Page access, or turning on the Enter page switch of Roles under System settings, also turns on the View its objects declare and says so with an Undo link; Undo turns off only that View, the page stays checked and a warning says it opens empty with a button that turns View back on.",
    "permission": true
  },
  {
    "key": "roles.page-any-object",
    "title": "An administrator sees whether a page that shows several objects opens empty for a role",
    "expected": "Under Page access, Mailboxes, which shows a person's own mail and Team mailboxes, has no Opens empty tag and is not listed by the Warnings filter while the role holds Use mailbox or Team mailboxes · View. With neither, it shows Opens empty and offers Use mailbox first and Team mailboxes: View after it, each button naming its object.",
    "permission": true
  },
  {
    "key": "roles.settings-page-access",
    "title": "An administrator grants System settings actions without the page",
    "expected": "Actions that require a closed page show Open the page, which opens it and clears the warning. Actions that work independently show no warning or extra label. Granting data rules alone does not prompt the administrator to open Roles. Capabilities without a page show a dash in the Enter page column.",
    "permission": true
  }
]
```
