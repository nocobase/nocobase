---
function: Mail settings and operations
---

```json
[
  {
    "key": "mail-settings.connected-server",
    "title": "An administrator changes server settings for a provider with connected mailboxes",
    "expected": "The administrator sees a message to disconnect the accounts first. The IMAP and SMTP addresses, ports, encryption, and certificate verification settings stay unchanged.",
    "permission": true,
    "requires": ["mail"]
  },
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
    "title": "Mail settings show providers and logs to readers, retries to managers and changes to those who may configure",
    "expected": "With the settings page and Read, a member sees providers and logs without message content. Only a manager can retry or cancel jobs, and only someone with the Mailbox configuration permission can change Providers and runtime settings; an API key does either only when it was given that action. Page access alone reveals no account data.",
    "permission": true
  },
  {
    "key": "mail-settings.legacy-key",
    "title": "An administrator imports mail permissions from a legacy API key",
    "expected": "The imported key retains the selected Team mailboxes actions and read access to Mail settings. If the import includes managing mail jobs, the key keeps that permission, labeled Sensitive.",
    "permission": true
  },
  {
    "key": "mail-settings.providers-layout",
    "title": "An administrator reviews mail Providers on a phone and on a desktop",
    "expected": "At 1440 px wide, System settings › Mailboxes lists the Providers in a table with name, type, status, connected accounts and a row menu, narrowed by search, type and status. At 390 px wide each Provider is a card and nothing scrolls sideways."
  },
  {
    "key": "mail-settings.provider-attention",
    "title": "An administrator spots Providers that need attention",
    "expected": "A Provider with certificate verification off, with accounts that need reauthorization, or disabled while it still has accounts shows the reason under its status; a disabled Provider is still listed."
  },
  {
    "key": "mail-settings.provider-config",
    "title": "An administrator changes a Provider written in config.yml",
    "expected": "Its row offers Edit and Disable like any other, without Delete. A change is saved over the file and applies at once; saving the original value again, or clearing an optional field, returns to the one in config.yml. Fields the deployment locks or an environment variable sets cannot be typed in. Without the Mailbox configuration permission the row offers only View, with secrets shown as Set or Not set.",
    "permission": true
  },
  {
    "key": "mail-settings.provider-edit",
    "title": "An administrator edits, disables and deletes a Provider",
    "expected": "The name can be anything, such as Company mail, and can be changed later without affecting connected accounts; two Providers cannot share one. Members see it after the type when they connect a mailbox. Edit never shows the client secret, and leaving it empty keeps it. Disabling a Provider with accounts asks first and stops their synchronization and sending. A Provider with accounts cannot be deleted; one without is removed after a confirmation. A person without the Mailbox configuration permission, including one who may retry and cancel jobs, sees only View.",
    "permission": true
  },
  {
    "key": "mail-settings.provider-stale",
    "title": "An administrator deletes a provider from an outdated settings page",
    "expected": "The page reports a configuration conflict and the provider remains listed after refresh."
  },
  {
    "key": "mail-settings.provider-lock",
    "title": "An administrator tries to delete a saved Provider after deployment locks a setting",
    "expected": "The Provider stays listed without a Delete action. A deletion submitted from a stale page reports that the configuration path cannot be changed."
  },
  {
    "key": "mail-settings.provider-key",
    "title": "An administrator copies a Provider's configuration key",
    "expected": "The Provider's details show its configuration key beside its name, type and status, and Copy puts that key on the clipboard."
  },
  {
    "key": "mail-settings.provider-guide",
    "title": "An administrator looks up how to change a setting from config.yml",
    "expected": "How to change opens a dialog with one tab per registered Provider type plus Runtime configuration; each tab gives steps, a config.yml excerpt, environment variables where needed and a prompt for a development agent, each with a Copy button."
  },
  {
    "key": "mail-settings.empty-providers",
    "title": "An administrator adds the first mail Provider",
    "expected": "Before any Provider exists the page says there is none yet, without a search box or column headers. Add Provider in the page header opens a dialog for IMAP / SMTP, Gmail or Microsoft 365; after Save the Provider is listed and members can choose it in Mailboxes › Mail settings without a restart. A name in use and missing fields are refused below their field."
  },
  {
    "key": "mail-settings.provider-preset",
    "title": "An administrator adds a common mail service from a preset",
    "expected": "For IMAP / SMTP, Add Provider offers Gmail (IMAP), Yahoo Mail, iCloud Mail, Zoho Mail, Fastmail, Tencent Exmail, Alibaba Mail, QQ Mail and Custom. A preset fills in the servers, ports and encryption, which stay editable, and the note below it gives only that service's requirements. With Custom chosen, the note asks for the mail service's own servers and says that Outlook.com and Hotmail take the Microsoft 365 (OAuth) type. The saved Provider has the preset's key, such as qq-mail, or a numbered one when it is taken. Unless it was renamed or its key is numbered, its name follows the display language."
  },
  {
    "key": "mail-settings.filter-accounts",
    "title": "An administrator finds members' accounts by status, Provider or name",
    "expected": "The Accounts tab shows a count for each status, including Removal failed in red, and hides the status row while no member has an account to count; a chosen status stays at 0 when a search empties it, so it can be cleared. It narrows the list by status, a searchable Provider list and a member or address search; Clear filters restores the full list, which pages with a total and rows per page only when it exceeds one page."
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
    "title": "An administrator changes how mail is synchronized",
    "expected": "The Runtime configuration tab shows synchronization and logs, instant new mail, and connecting Gmail and Microsoft 365, each setting with one sentence on what it does, and Edit changes each group at once. The OAuth redirect URL can only be copied. A value set by a MAIL_* variable is locked and says so. The job queue and the credential store are not shown."
  },
  {
    "key": "mail-settings.push",
    "title": "An administrator turns on instant new mail",
    "expected": "Turning it on asks for an https address, filled in when the application is reached over https. With a Gmail Provider the dialog shows the complete address to enter in Google Cloud until it is saved; later only a new one can be generated. Turning it off returns to checking at the interval and keeps the address, so turning it on again needs no new one; notifications that still arrive are refused."
  },
  {
    "key": "mail-settings.push-foreign-origin",
    "title": "An administrator tries to point the instant new mail webhook at another site",
    "expected": "Saving is refused with a message that the webhook URL must use the application's address, and the previous webhook URL stays in effect."
  },
  {
    "key": "mail-settings.partial-failure",
    "title": "An administrator keeps working when one part of the page fails to load",
    "expected": "When one list fails to load, only its tab shows the error with Retry while the other tabs keep their data. Refresh, the icon button after Add Provider with a \"Refresh\" tooltip on hover and keyboard focus, reloads every tab; its icon spins and further presses do nothing until the page the current tab shows has loaded again, and it can be pressed again after that page loads or fails."
  },
  {
    "key": "mail-settings.logs-no-match",
    "title": "An administrator opens a mail log with nothing in its time range",
    "expected": "The log says nothing matches and suggests a longer time range, and its filters stay in place; it never says that no mail was ever sent or synchronized. Clear filters returns to the default range."
  }
]
```
