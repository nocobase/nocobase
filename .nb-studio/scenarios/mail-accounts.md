---
function: "Connected mail accounts"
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
    "expected": "The new account appears with the address and connection state reported by the provider.",
    "permission": true,
    "requires": [
      "mail"
    ]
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
    "requires": [
      "mail"
    ]
  },
  {
    "key": "mail-accounts.authorize",
    "title": "A user authorizes a mail provider connection",
    "expected": "The authorized account appears in the user's available mail accounts.",
    "permission": true,
    "requires": [
      "mail"
    ]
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
    "requires": [
      "mail"
    ]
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
    "expected": "A member whose roles grant the Mail workspace sees only the mail accounts they connected and their own messages, drafts and send logs; opening another member's account or message by its id answers not found. A member without the Mail workspace grant does not see Mail, and its URL shows \"Access denied\".",
    "permission": true,
    "requires": [
      "mail"
    ]
  }
]
```
