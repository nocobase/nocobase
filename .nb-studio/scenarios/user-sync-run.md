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
    "expected": "Review departments lists them with the existing department and who syncs it, before Review users. Each is ignored this time by default, also when the same department of the source led to renaming another one before; only a rename that could not be written is chosen again. Rename existing suggests a free name and refuses one that is empty, too long, contains a slash or is taken. A department that another source syncs cannot be renamed. Rename in bulk and Always ignore all apply to the whole list."
  },
  {
    "key": "user-sync-run.department-ignored",
    "title": "An administrator ignores a department of the source",
    "expected": "The department and everything below it are not written, and the preview says so. Its users are still synced and keep the departments they have. A department that was synced before keeps its name and position."
  },
  {
    "key": "user-sync-run.department-tree",
    "title": "An administrator looks at the departments in the preview",
    "expected": "They are shown the way they are after the sync, with what is created, renamed or moved and the earlier name or position. An existing department that gets another name has a line of its own with its number of members. Unchanged departments are hidden until they are asked for. All departments are in one tree without pages, also when there are thousands."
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
    "expected": "All departments of the source go below it. The department created when the source was saved is used by the first sync and found again later, also after it was renamed or moved. Changing the parent moves the departments of the source together."
  },
  {
    "key": "user-sync-run.department-to-create-taken",
    "title": "The department created for a source was deleted and another one has its name when the source is synced",
    "expected": "The sync stops with a message to rename that department or to change the name in the settings of the source, while the source is read or, when the name was taken later, on confirming. No account, department or membership is written, and the sync is not in the history. Once the name is free, syncing creates the department again and puts the departments of the source below it with their members. A preview that was already open can be confirmed as it is, also when the department was deleted only after it was shown, and nothing is written twice."
  },
  {
    "key": "user-sync-run.departments-not-written",
    "title": "Departments cannot be written after the accounts were, for example because reporting lines would form a circle",
    "expected": "Accounts are written and kept, and no department or membership changes. The page and the message after leaving it say that the sync partly succeeded, not that it finished. The page lists every user whose departments are missing, with whether the account was created, linked or updated and the reason, and names the people in the circle. The next sync writes the departments once the cause is resolved."
  },
  {
    "key": "user-sync-run.scope",
    "title": "A source syncs only users, or only departments",
    "expected": "The steps leave out what is not synced, and only the chosen part is read and written. Without the department plugin, users can still be synced."
  },
  {
    "key": "user-sync-run.review",
    "title": "Users of the source share a username or email with existing accounts",
    "expected": "Accounts whose name matches too are linked by themselves. The others are listed with both sides and the reason, and are ignored this time unless linked, created or always ignored. Deleted, service and system administrator accounts cannot be linked. Refreshing this page or the preview keeps the search, the filter and the page of the users, but not the choices."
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
    "key": "user-sync-run.placeholder-conflict",
    "title": "An administrator repeats a sync while another account uses the email supplied for a placeholder",
    "expected": "Each sync reports that the email is already in use and keeps the placeholder, even when email updates are off. Both accounts keep their original links and email addresses."
  },
  {
    "key": "user-sync-run.back-and-cancel",
    "title": "An administrator goes back from the preview, then cancels",
    "expected": "The choices about departments and users are still there after going back. Leaving asks first when choices would be lost, says that nothing was changed, and the canceled sync is not in the history."
  },
  {
    "key": "user-sync-run.permissions-refreshed",
    "title": "The permissions of an administrator change, or the connection is restored, while they review a sync",
    "expected": "The page goes on with the same sync: the choices about departments and users are still there, the preview can be confirmed, and the changes are written. No message says that a new sync was started."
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
    "key": "user-sync-run.leave-while-writing",
    "title": "An administrator leaves the page while users are written, or the server stops",
    "expected": "Writing goes on after leaving, and a message says when it is finished. After the server stopped, the sync is closed as failed; written users are kept and the next sync does not create them twice."
  },
  {
    "key": "user-sync-run.second-sync",
    "title": "An administrator syncs again without any change in the source",
    "expected": "The page says that everything is up to date, or that there is nothing to write and how many reminders there are, and nothing is written. What is always ignored is only counted and does not change that. A user or department that left the source is only a reminder, and so is a user disabled there; nothing is changed or deleted here."
  },
  {
    "key": "user-sync-run.ldap-structure",
    "title": "An administrator syncs an LDAP directory with nested units",
    "expected": "Organizational units become departments with the same nesting, and each user belongs to the unit their entry is in. A container that is no organizational unit is left out, and users directly in it have no department. Directories with more than a page of users are read completely."
  },
  {
    "key": "user-sync-run.ldap-sign-in",
    "title": "A person signs in with LDAP before or after being synced from the same authenticator",
    "expected": "Both lead to one user with one linked account, the same name and the same permission sets. Somebody who signs in for the first time between the preview and the confirmation is reported as changed and is handled by the next sync.",
    "permission": true
  },
  {
    "key": "user-sync-run.ldap-two-directories",
    "title": "Two LDAP directories contain the same person",
    "expected": "The first directory to sync the person decides the name, email and primary department, however often the two take turns, and the departments of the other one are additional. The other takes over only after a complete sync showed that the person is gone from the first."
  },
  {
    "key": "user-sync-run.ldap-incomplete",
    "title": "An LDAP directory cannot be read completely",
    "expected": "A wrong base DN, a missing permission, a size limit of the server or a lost connection stops the sync with its reason, and nothing is written. A part held by another server is listed, the rest can be synced, and nobody is reported as missing."
  }
]
```
