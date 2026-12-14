---
function: Mail settings and operations
---

```json
[
  {
    "key": "mail-settings.create-label",
    "title": "A user creates a mail label",
    "expected": "The new label appears among the available mailbox labels.",
    "permission": true
  },
  {
    "key": "mail-settings.edit-label",
    "title": "A user edits a mail label",
    "expected": "The mailbox displays the renamed label after refresh.",
    "permission": true
  },
  {
    "key": "mail-settings.delete-label",
    "title": "A user deletes a disposable mail label",
    "expected": "The label is absent from the mailbox while labeled messages remain available.",
    "permission": true
  },
  {
    "key": "mail-settings.create-template",
    "title": "A user saves a reusable mail template",
    "expected": "The new template can be selected in the composer.",
    "permission": true
  },
  {
    "key": "mail-settings.edit-template",
    "title": "A user changes a reusable mail template",
    "expected": "The composer inserts the revised content from the template.",
    "permission": true
  },
  {
    "key": "mail-settings.delete-template",
    "title": "A user removes a disposable mail template",
    "expected": "The deleted template is no longer selectable in the composer.",
    "permission": true
  },
  {
    "key": "mail-settings.create-signature",
    "title": "A user saves a mail signature",
    "expected": "The new signature is available when composing with the selected account.",
    "permission": true
  },
  {
    "key": "mail-settings.edit-signature",
    "title": "A user changes a mail signature",
    "expected": "The composer shows the revised signature when selected.",
    "permission": true
  },
  {
    "key": "mail-settings.delete-signature",
    "title": "A user removes a disposable signature",
    "expected": "The deleted signature is no longer available for the account.",
    "permission": true
  },
  {
    "key": "mail-settings.review-operations",
    "title": "A mail administrator opens mail settings",
    "expected": "The mail settings page shows account, synchronization, and submission state allowed to the administrator.",
    "permission": true
  },
  {
    "key": "mail-settings.retry-sync",
    "title": "An authorized operator retries failed mail synchronization",
    "expected": "The selected account shows another synchronization attempt.",
    "permission": true,
    "requires": ["mail"]
  },
  {
    "key": "mail-settings.cancel-sync",
    "title": "An authorized operator cancels pending synchronization",
    "expected": "The selected synchronization run is recorded as canceled.",
    "permission": true,
    "requires": ["mail"]
  },
  {
    "key": "mail-settings.retry-send",
    "title": "An authorized operator retries a failed mail submission",
    "expected": "The selected submission shows a new attempt to send the same message.",
    "permission": true,
    "requires": ["mail"]
  },
  {
    "key": "mail-settings.cancel-send",
    "title": "An authorized operator stops a pending mail submission",
    "expected": "The submission is recorded as canceled and the test recipient receives no message from it.",
    "permission": true,
    "requires": ["mail"]
  },
  {
    "key": "mail.settings-access",
    "title": "Mail settings show providers and logs to readers and retries to managers",
    "expected": "With the settings page and Read, a member sees providers and logs without message content. Only a signed-in manager can retry or cancel jobs. Page access alone reveals no account data.",
    "permission": true
  },
  {
    "key": "mail-settings.legacy-key",
    "title": "An administrator imports mail permissions from a legacy API key",
    "expected": "The imported key retains the selected Team mail actions and read access to Mail settings. The administrator sees that managing mail jobs requires a signed-in person if the import includes that permission.",
    "permission": true
  },
  {
    "key": "mail-settings.providers-layout",
    "title": "An administrator reviews mail Providers on a phone and on a desktop",
    "expected": "At 390 px wide, the Providers tab of System settings › Mailbox connections shows one card per Provider, and each card's name, type, capabilities, account count and source are readable without scrolling sideways. At 1440 px wide, the same Providers appear as a table with Name, Type, Capabilities, Accounts and Source columns."
  }
]
```
