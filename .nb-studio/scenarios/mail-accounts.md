---
function: Connected mail accounts
---

```json
[
  {
    "key": "mail-accounts.server-changed",
    "title": "A member connects a mailbox while the administrator changes its server",
    "expected": "The member is asked to connect again, and the mailbox does not appear in the account list.",
    "requires": ["mail"]
  },
  {
    "key": "mail-accounts.list",
    "title": "A user reviews their connected mail accounts",
    "expected": "The account list shows accounts available to the signed-in user, with Refresh as the icon button after Connect account and a \"Refresh\" tooltip on hover and keyboard focus; while it reloads the accounts its icon spins and further presses do nothing. If refreshing the account list fails, the error is shown and Refresh works again. A member without Mail access sees no Mail settings link in the Mail sidebar, and Personal settings never lists My mailboxes.",
    "permission": true
  },
  {
    "key": "mail-accounts.activity",
    "title": "A user reviews the sends and synchronizations of their mail accounts",
    "expected": "Mail settings › Activity shows Sends and Synchronizations as two views of one card whose Refresh icon button, with a \"Refresh\" tooltip, reloads only the view shown; while it reloads, the icon spins and further presses do nothing, and after a failure the view shows the error and Refresh works again."
  },
  {
    "key": "mail-accounts.connect",
    "title": "A user connects a disposable mail account",
    "expected": "The signed-in user sees the new account in Mail settings and in the Mail sidebar's account picker. Other users cannot see or change that connection in their Mail settings.",
    "permission": true,
    "requires": ["mail"]
  },
  {
    "key": "mail-accounts.connect-refused",
    "title": "A user's mail account connection is refused",
    "expected": "The connect drawer stays open with the entered details and shows the reason once; the page behind it shows no error."
  },
  {
    "key": "mail-accounts.connect-internal-host",
    "title": "A user tries to connect an IMAP/SMTP account whose server is an internal or loopback address",
    "expected": "The connection is refused with one message saying the server address is not allowed, and no account is added."
  },
  {
    "key": "mail-accounts.connect-password-hint",
    "title": "A user looks up which password an IMAP/SMTP mail service expects",
    "expected": "Account type lists preset services by their name in the display language, and the text below Password asks for an app password for Gmail, iCloud, Yahoo or Fastmail, for an authorization code or client-specific password for QQ Mail, Tencent Exmail or Alibaba Mail, and for either one for other services."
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
    "key": "mail-accounts.authorize-foreign-link",
    "title": "A user follows a mailbox authorization link that another user started",
    "expected": "No mailbox is connected to either user, and the browser returns to Mail settings with an authorization failure notice.",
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
    "key": "mail-accounts.no-mailbox-access",
    "title": "A member whose role may not use mailboxes tries to connect or synchronize a mailbox",
    "expected": "The member cannot open mailboxes, and connecting, authorizing or synchronizing an account is refused without adding or syncing anything.",
    "permission": true
  },
  {
    "key": "mail-accounts.legacy-address",
    "title": "A user opens the former My mailboxes address from an old link or OAuth return",
    "expected": "/me/mail with either mailAuthorization=success&mailAccountId=… or an older link's status=success&accountId=… opens Mail settings at /mailboxes/accounts with the other query parameters and the hash kept, without a full page reload, and shows that the account was connected.",
    "permission": true
  },
  {
    "key": "mail-accounts.reauthorization-mark",
    "title": "A user whose mail account must be reconnected opens Mail",
    "expected": "Mail settings in the Mail sidebar's footer carries a red count, the reconnect notice above the list opens Mail settings without reloading the page, and the count disappears once the account is reconnected.",
    "permission": true
  },
  {
    "key": "mail-accounts.sidebar-follows-changes",
    "title": "A user changes accounts or labels in Mail settings",
    "expected": "After connecting, reconnecting or removing an account, or creating, renaming or deleting a label, the Mail sidebar beside the page shows the change at once."
  },
  {
    "key": "mail-accounts.template-use-now",
    "title": "A user writes a message from a saved template on Mail settings",
    "expected": "Use now on the template opens the composer with the template's subject and body and the default signature, without leaving Mail settings."
  },
  {
    "key": "mail-accounts.load-failed",
    "title": "A user opens Mail settings while accounts, templates or labels cannot be loaded",
    "expected": "The part that failed says its data could not be loaded and offers Retry; it shows no count of 0, no empty-list text, no way to add an entry and, for accounts, no guide to connecting the first mailbox. Retry keeps the message until the list loads, and then the entries and their count appear."
  },
  {
    "key": "mail-accounts.connect-discard",
    "title": "A user closes the connect form after typing mailbox credentials",
    "expected": "A question asks whether to discard the input. Keep editing preserves it, and the form stays open while the server checks the credentials."
  }
]
```
