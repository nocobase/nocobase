---
function: Connected mail accounts
---

```json
[
  {
    "key": "mail-accounts.list",
    "title": "A user reviews their connected mail accounts",
    "expected": "The account list shows accounts available to the signed-in user. A member without Mail access sees no Mail accounts entry in Personal settings.",
    "permission": true
  },
  {
    "key": "mail-accounts.connect",
    "title": "A user connects a disposable mail account",
    "expected": "The signed-in user sees the new account in Personal settings. Other users cannot see or change that connection in their personal settings.",
    "permission": true,
    "requires": ["mail"]
  },
  {
    "key": "mail-accounts.connect-refused",
    "title": "A user's mail account connection is refused",
    "expected": "The connect drawer stays open with the entered details and shows the reason once; the page behind it shows no error."
  },
  {
    "key": "mail-accounts.unsaved-changes",
    "title": "A user leaves a signature, template or label with unsaved changes",
    "expected": "Before another tab, account or page opens, the user is asked whether to keep editing or discard the changes; keeping them leaves the form as it was."
  },
  {
    "key": "mail-accounts.default-signature",
    "title": "A user saves a default signature with an image",
    "expected": "A confirmation appears, the saved signature stays open marked Default with its image, and it is the default signature when writing from that account."
  },
  {
    "key": "mail-accounts.editor-link",
    "title": "A user links text in a signature or template",
    "expected": "The selected text becomes a link to the entered address and the link button shows as active while the cursor is inside it; an address that is not a web, mail or phone address is refused."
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
  },
  {
    "key": "mail-accounts.retry-sync",
    "title": "A user retries a failed sync of their own account",
    "expected": "After retrying, the failed sync of the user's own account runs again and the account shows the new sync status and any newly received messages.",
    "requires": ["mail"]
  },
  {
    "key": "mail-accounts.cancel-sync",
    "title": "A user cancels a pending sync of their own account",
    "expected": "The pending sync shows as cancelled and no messages are fetched by it.",
    "requires": ["mail"]
  },
  {
    "key": "mail-accounts.suspend-resume",
    "title": "A user pauses a mail account's synchronization and later resumes it",
    "expected": "A paused account shows as paused and receives no new mail; after resuming it shows as active and new mail arrives again.",
    "requires": ["mail"]
  },
  {
    "key": "mail-accounts.reauthorize",
    "title": "A user reconnects a mail account that needs re-authorization",
    "expected": "The account's re-authorization notice disappears after the user authorizes it again, the account shows as active and mail syncs again.",
    "requires": ["mail"]
  }
]
```
