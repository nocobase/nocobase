---
function: Syncing users
---

```json
[
  {
    "key": "user-sync-run.first-sync",
    "title": "An administrator syncs a source for the first time and nobody matches an existing account",
    "expected": "The page reads the source, skips the review and lists every user who will be created. Nothing is written until it is confirmed; afterwards the page shows how many were created, the new accounts are in Users, and Done leads to the history with this sync on top.",
    "permission": true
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
    "expected": "The choices are still there after going back. Leaving asks first when choices would be lost, says that nothing was changed, and the canceled sync is not in the history."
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
    "key": "user-sync-run.source-changed-back",
    "title": "Another administrator changes the authenticator, external ID or connection of a source while a sync waits for review or confirmation, then changes it back",
    "expected": "The waiting sync stays invalid: the page says that the source changed and offers no way to go on, nobody is created or changed, and nothing that was read is kept. A new sync of the source starts at once and can be confirmed. Only renaming the source does not end the sync."
  },
  {
    "key": "user-sync-run.source-changed-by-command",
    "title": "An operator changes the authenticator or connection of a source with a config command while a sync waits for confirmation, then changes it back",
    "expected": "The waiting sync stays invalid, also when both commands ran before the application noticed: the page says that the source changed, nobody is created or changed, and nothing that was read is kept. Renaming the source or its authenticator, or changing how the authenticator updates accounts, with a command does not end the sync."
  },
  {
    "key": "user-sync-run.secret-changed-in-file",
    "title": "An operator changes the password or key a source connects with in the configuration file and restarts the application while a sync waits for confirmation",
    "expected": "After the restart the waiting sync is invalid: the page says that the source changed, nobody is created or changed, and nothing that was read is kept. Changing only how the authenticator updates accounts does not end the sync."
  },
  {
    "key": "user-sync-run.source-change-not-saved",
    "title": "Changing the connection of a source fails to save while a sync waits for confirmation, and another setting is saved afterwards",
    "expected": "The waiting sync is still valid: it can be confirmed, and the users shown in its preview are written."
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
    "expected": "The page says that everything is up to date and nothing is written. A user who left the source or was disabled there is only a reminder; the account is not changed."
  }
]
```
