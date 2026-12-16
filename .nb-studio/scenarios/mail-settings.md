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
    "expected": "At 1440 px wide, System settings › Mailbox connections lists each configured Provider in one row with its type, instance name, account counts and a View button. At 390 px wide, each row splits into two lines so nothing scrolls sideways, and the account tables become one card per account."
  },
  {
    "key": "mail-settings.provider-attention",
    "title": "An administrator spots Providers that need attention",
    "expected": "A Provider with certificate verification off, accounts that need reauthorization, or that is disabled while it still has accounts is marked Needs attention with the reason below its name; a disabled Provider is still listed, and a Gmail Provider without a push topic shows a grey note only."
  },
  {
    "key": "mail-settings.provider-config",
    "title": "An administrator views a Provider's configuration",
    "expected": "The Provider configuration dialog shows its instance name, type, status, source, connected accounts, servers or client ID, capabilities and, for Gmail and Microsoft 365, the OAuth redirect URL with a Copy button; secrets show only Set or Not set, and nothing can be edited.",
    "permission": true
  },
  {
    "key": "mail-settings.provider-guide",
    "title": "An administrator learns how to add a Provider",
    "expected": "How to add or change Providers opens a dialog with one tab per registered Provider type plus Runtime configuration; each tab gives steps, a config.yml excerpt, environment variables where needed and a prompt for a development agent, each with a Copy button that reads Copied for a moment."
  },
  {
    "key": "mail-settings.empty-providers",
    "title": "An administrator opens Mailbox connections before any Provider is configured",
    "expected": "The Providers tab says there is no mail Provider yet, explains that Providers are added under mail.providers in config.yml, and offers How to add a Provider and the OAuth redirect URL to copy."
  },
  {
    "key": "mail-settings.filter-accounts",
    "title": "An administrator finds members' accounts by status, Provider or name",
    "expected": "The Accounts tab shows a count for each status, including Removal failed in red, and narrows the list by status, a searchable Provider list and a member or address search; Clear filters restores the full list, which pages with a total and rows per page only when it exceeds one page."
  },
  {
    "key": "mail-settings.account-sync-logs",
    "title": "An administrator opens one account's sync logs",
    "expected": "Sync logs on an account row opens the Sync logs tab with that member chosen and an Account chip; removing the chip or choosing another member shows the other runs, and the As of time stays the same while paging."
  },
  {
    "key": "mail-settings.attention-banner",
    "title": "An administrator sees what needs attention when opening the page",
    "expected": "A banner above the tabs counts accounts needing reauthorization and failed syncs and sends in the last 24 hours, with buttons that open the matching filtered tab; the tab labels show the same counts."
  },
  {
    "key": "mail-settings.runtime-readonly",
    "title": "An administrator checks the mail runtime configuration",
    "expected": "The Runtime configuration tab groups the settings into synchronization and logs, OAuth and redirects, and push and job queue, shows each value with its source naming the MAIL_* variable when one is set, shows the push secret only as Set or Not set, and offers How to change instead of editing.",
    "permission": true
  },
  {
    "key": "mail-settings.partial-failure",
    "title": "An administrator keeps working when one part of the page fails to load",
    "expected": "When one list fails to load, only its tab shows the error with Retry while the other tabs keep their data; Refresh reloads every tab."
  }
]
```
