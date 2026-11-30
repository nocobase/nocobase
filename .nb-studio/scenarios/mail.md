---
function: Mail
---

# Mail

```json
[
  {
    "key": "mail.personal-mailbox-private",
    "title": "A member reads and sends only from their own mail accounts",
    "expected": "A member whose roles grant the Mail workspace sees only the mail accounts they connected and their own messages, drafts and send logs; opening another member's account or message by its id answers not found. A member without the Mail workspace grant does not see Mail, and its URL shows \"Access denied\".",
    "permission": true,
    "requires": ["mail"]
  },
  {
    "key": "mail.team-view-vs-process",
    "title": "Team mail lets supervisors read members' mail and only processors change it",
    "expected": "An identity holding Team mail · View opens Team mail and reads every member's synchronized messages; opening a message does not mark it read and offers no reply, and no batch actions are offered. Holding Team mail · Process as well adds mark read, star, archive and move for members' messages. A member without Team mail · View does not see Team mail.",
    "permission": true,
    "requires": ["mail"]
  },
  {
    "key": "mail.settings-access",
    "title": "Mail settings show providers and logs to readers and retries to managers",
    "expected": "An identity holding Mail settings · View sees System settings › Messages › Mail with providers, every account's status and the sync and send logs, without retry or cancel controls for other members' work. Mail settings · Manage adds retry and cancel. A member without either does not see Mail settings, and its API answers 403.",
    "permission": true
  }
]
```
