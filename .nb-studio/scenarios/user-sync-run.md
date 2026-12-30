---
function: Syncing users
---

```json
[
  {
    "key": "user-sync-run.first-sync",
    "title": "An administrator syncs a source for the first time and nobody matches an existing account",
    "expected": "The page reads the source, skips the review and shows the departments as a tree and every user who will be created. Nothing is written until it is confirmed; afterwards the page shows how many were created, the new accounts are in Users with their departments, and Done leads to the history with this sync on top.",
    "permission": true
  },
  {
    "key": "user-sync-run.department-names",
    "title": "Departments of the source have the name of an existing department in the same place",
    "expected": "Review departments lists them with the existing department and who syncs it, before Review users. Each is ignored this time by default. Rename existing suggests a free name and refuses one that is empty, too long, contains a slash or is taken. A department that another source syncs cannot be renamed. Rename in bulk and Always ignore all apply to the whole list."
  },
  {
    "key": "user-sync-run.department-ignored",
    "title": "An administrator ignores a department of the source",
    "expected": "The department and everything below it are not written, and the preview says so. Its users are still synced and keep the departments they have. A department that was synced before keeps its name and position."
  },
  {
    "key": "user-sync-run.department-tree",
    "title": "An administrator looks at the departments in the preview",
    "expected": "They are shown the way they are after the sync, with what is created, renamed or moved and the earlier name or position. An existing department that gets another name has a line of its own with its number of members. Unchanged departments are hidden until they are asked for."
  },
  {
    "key": "user-sync-run.department-changed",
    "title": "A department is renamed or moved in the source, or was moved or deleted here",
    "expected": "The same department is renamed or moved and keeps its members, leader and permissions. One that was moved here goes back, and one that was deleted here is created again; the preview says why."
  },
  {
    "key": "user-sync-run.memberships",
    "title": "A synced user also has departments that were added by hand",
    "expected": "The department of the source becomes the primary one, and the ones added by hand stay as additional departments. A user who moves in the source leaves the earlier department of the source only."
  },
  {
    "key": "user-sync-run.department-parent",
    "title": "A source has a parent department, or creates one for its departments",
    "expected": "All departments of the source go below it. The department to create is made in the first sync and found again later, also after it was renamed or moved. Changing the parent moves the departments of the source together."
  },
  {
    "key": "user-sync-run.departments-not-written",
    "title": "Departments cannot be written, for example because reporting lines would form a circle",
    "expected": "No department or membership is written. Accounts are written, the page names the users whose departments are missing and the people in the circle, and the next sync writes the departments."
  },
  {
    "key": "user-sync-run.scope",
    "title": "A source syncs only users, or only departments",
    "expected": "The steps leave out what is not synced, and only the chosen part is read and written. Without the department plugin, users can still be synced."
  },
  {
    "key": "user-sync-run.review",
    "title": "Users of the source share a username or email with existing accounts",
    "expected": "Accounts whose name matches too are linked by themselves. The others are listed with both sides and the reason, and are ignored this time unless linked, created or always ignored. Deleted, service and system administrator accounts cannot be linked."
  },
  {
    "key": "user-sync-run.bulk-link",
    "title": "An administrator links duplicate users in bulk",
    "expected": "Only users with the same email as exactly one account that can be linked are set to link, on every page that matches the search and filter. Users who share an account or match two accounts are left for a manual choice."
  },
  {
    "key": "user-sync-run.incomplete-profile",
    "title": "A source has users without an email, with a shared email or with an invalid username",
    "expected": "They are still created. The username stays empty or the email is a placeholder, and the preview and the result say why."
  },
  {
    "key": "user-sync-run.back-and-cancel",
    "title": "An administrator goes back from the preview, then cancels",
    "expected": "The choices about departments and users are still there after going back. Leaving asks first when choices would be lost, says that nothing was changed, and the canceled sync is not in the history."
  },
  {
    "key": "user-sync-run.read-failed",
    "title": "The source cannot be read, for example because of a wrong key",
    "expected": "The page shows the reason of the source plugin and leads to the settings of the source or to Authentication. Nothing was changed, the sync is not in the history, and going back shows no message about canceling."
  },
  {
    "key": "user-sync-run.source-changed",
    "title": "Another administrator changes the directory of a source, or deletes the source, while it is being read",
    "expected": "The page says why the sync ended and offers no way to preview or confirm it. Nothing that was read is kept, nobody is created or changed, and the sync is not in the history. Going back and refreshing work, a new sync of the source starts at once, and a sync that already runs with the new directory is not affected."
  },
  {
    "key": "user-sync-run.changed-after-preview",
    "title": "An account is changed or its username is taken after the preview",
    "expected": "That user is reported as changed after the review and is not written. All others are written, and the next sync handles the user again."
  },
  {
    "key": "user-sync-run.two-administrators",
    "title": "Two administrators sync at the same time",
    "expected": "Starting a second sync of a source ends the first one that was not confirmed, and its page names who started the new one. While one source is being written, no other sync can start, and the menu names the source.",
    "permission": true
  },
  {
    "key": "user-sync-run.departments-not-written",
    "title": "The departments cannot be written after the accounts were, for example because two people would report to each other",
    "expected": "The accounts are kept and no department or membership changes. The page and the message after leaving it say that the sync partly succeeded, not that it finished. Every user whose departments are missing is listed with what happened to the account and the reason, and people who would report to each other are named. The next sync writes the departments."
  },
  {
    "key": "user-sync-run.leave-while-writing",
    "title": "An administrator leaves the page while users are written, or the server stops",
    "expected": "Writing goes on after leaving, and a message says when it is finished. After the server stopped, the sync is closed as failed; written users are kept and the next sync does not create them twice."
  },
  {
    "key": "user-sync-run.second-sync",
    "title": "An administrator syncs again without any change in the source",
    "expected": "The page says that everything is up to date and nothing is written. A user or department that left the source is only a reminder, and so is a user disabled there; nothing is changed or deleted here."
  }
]
```
