---
function: Connected mail accounts
---

```json
[
  {
    "key": "mail-accounts.list",
    "title": "A user reviews their connected mail accounts",
    "expected": "The account list shows accounts available to the signed-in user.",
    "permission": true
  },
  {
    "key": "mail-accounts.connect",
    "title": "A user connects a disposable mail account",
    "expected": "The signed-in user sees the new account in Personal settings even without access to the Mail page. Other users cannot see or change that connection in their personal settings.",
    "permission": true,
    "requires": ["mail"]
  },
  {
    "key": "mail-accounts.edit",
    "title": "A user changes a mail account's settings",
    "expected": "The reopened settings show the saved display and sync settings for the account.",
    "permission": true
  },
  {
    "key": "mail-accounts.preview-folders",
    "title": "A user reviews folders before changing synchronization",
    "expected": "The folder picker lists the folders available on the connected test account.",
    "permission": true,
    "requires": ["mail"]
  },
  {
    "key": "mail-accounts.authorize",
    "title": "A user authorizes a mail provider connection",
    "expected": "The authorized account appears in the user's available mail accounts.",
    "permission": true,
    "requires": ["mail"]
  },
  {
    "key": "mail-accounts.edit-identity",
    "title": "A user changes a sending identity",
    "expected": "The compose identity picker shows the saved sending name for the account.",
    "permission": true
  },
  {
    "key": "mail-accounts.sync",
    "title": "A user synchronizes a connected account",
    "expected": "A test message delivered to that account becomes visible in the matching folder.",
    "permission": true,
    "requires": ["mail"]
  },
  {
    "key": "mail-accounts.disconnect",
    "title": "A user removes a disposable mail account",
    "expected": "The disconnected account is no longer available from the mailbox picker.",
    "permission": true
  },
  {
    "key": "mail.personal-mailbox-private",
    "title": "A member reads and sends only from their own mail accounts",
    "expected": "With workspace access, the member sees only their own messages, drafts and delivery logs. Another member’s messages are unavailable by ID. The Mail page alone grants no access to messages.",
    "permission": true,
    "requires": ["mail"]
  }
]
```
