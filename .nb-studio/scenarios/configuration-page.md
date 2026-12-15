---
function: Application configuration settings page
---

```json
[
  {
    "key": "configuration-page.review",
    "title": "An administrator finds a setting and sees where its value comes from",
    "expected": "System settings › Application configuration lists the setting in its section's panel with its value, its source (config.yml, an environment variable, an online change or the default) and, under Source and CLI, the value without the store and the equivalent CLI command; a stored value an environment variable overrides shows beside the value in use and the variable's name; secrets show only as dots."
  },
  {
    "key": "configuration-page.sections",
    "title": "An administrator opens a configuration section from the section list",
    "expected": "The section sidebar groups every top-level key under App and appearance, Business and integrations, Accounts and security, API and cluster, Extensions or Startup infrastructure, each category open with its icon and its sections under a guide line; each category folds on its own and Collapse all / Expand all folds or opens them all; badges appear only for unsaved changes, a waiting restart or search matches; the open section stays in the address, so reloading the page shows it again."
  },
  {
    "key": "configuration-page.automatic-sign-in",
    "title": "An administrator turns off automatic sign-in after registration",
    "expected": "The switch starts on when automatic sign-in is enabled. Saving shows the change from On to Off under Waiting for restart and offers Reset to default. The public configuration still omits autoSignIn.",
    "permission": true
  },
  {
    "key": "configuration-page.change-live",
    "title": "An administrator changes the log level on the page",
    "expected": "After Check and save the dialog says the change takes effect immediately; once saved the store revision goes up, the setting shows Changed online with its default, and the application logs at the new level."
  },
  {
    "key": "configuration-page.reset",
    "title": "An administrator resets a changed setting to its default",
    "expected": "After Reset to default and saving, the setting shows its config.yml or built-in value again and no longer offers Reset to default."
  },
  {
    "key": "configuration-page.conflict",
    "title": "An administrator saves after someone else changed the configuration",
    "expected": "The save is refused with the newer revision and a Refresh button, and the unsaved changes stay on the page."
  },
  {
    "key": "configuration-page.stale-draft",
    "title": "An administrator's unsaved change no longer fits the setting after a refresh",
    "expected": "The row says why the change can no longer be saved and offers only Undo invalid change, never the typed value; Check and save and Save stay disabled until it is undone, and the remaining changes can then be saved."
  },
  {
    "key": "configuration-page.restart",
    "title": "An administrator restarts instances for settings that wait for a restart",
    "expected": "The banner, the Waiting for restart filter and the restart dialog list the same settings, waiting on this or another online instance, with this instance's running value beside the value after the restart; the restart dialog says when every instance restarts, asks for automatic, rolling or all instances, and without a restart orchestrator explains how to restart by hand. A viewer without the change permission sees the pending restart notice without the restart action, and a direct restart request is refused with 403.",
    "permission": true
  },
  {
    "key": "configuration-page.permissions",
    "permission": true,
    "title": "An operator reviews application configuration",
    "expected": "Page access and Read show the values with a view-only notice. Without page access the menu and direct page are unavailable. An API key with Read can retrieve configuration but cannot change it without Manage."
  },
  {
    "key": "configuration-page.no-store",
    "title": "An administrator opens the page while the configuration store is off",
    "expected": "The page shows store: none, explains how to turn the store on, offers no editor and no way to add, edit or delete named entries, and Instance sync explains that instance status needs a store."
  },
  {
    "key": "configuration-page.instance-sync",
    "title": "An operator checks whether every instance runs the latest configuration",
    "expected": "Instance sync lists each instance with its sync state, store revision, pending restarts and load errors, and warns when instances are not notified at once or run with different deployment settings. A viewer with Read sees instance status without restart controls, while callers without Read are refused with 403.",
    "permission": true
  },
  {
    "key": "configuration-page.add-entry",
    "title": "An administrator adds a mail provider to a new application",
    "expected": "Mailboxes shows an empty Mail providers card with Add; after choosing a type and filling its fields, Check and save checks the entry first, marks a refused field in red, and once saved the provider appears on the card as Changed online and Waiting for restart while other unsaved changes stay."
  },
  {
    "key": "configuration-page.edit-entry",
    "title": "An administrator edits a system mail sender without retyping its password",
    "expected": "The edit dialog leaves the stored password blank with Leave blank to keep, and a field an environment variable overrides starts from the stored value and names the variable in use; after Check and save the sender shows the new value, the password still works and the stored value under the variable is unchanged."
  },
  {
    "key": "configuration-page.change-entry-type",
    "title": "An administrator switches a mail sender from SMTP to Resend",
    "expected": "The dialog warns that changing the type replaces the whole entry; once saved the sender shows Resend and Waiting for restart, and editing it again before the restart shows only the Resend fields and saves a new sender address without an error."
  },
  {
    "key": "configuration-page.change-file-entry-type",
    "title": "An administrator switches a config.yml mail sender whose host an environment variable sets to Resend",
    "expected": "After the instance restarts, the sender runs as Resend with the sender address saved online, and the host the environment variable sets no longer appears on it."
  },
  {
    "key": "configuration-page.remove-entry",
    "title": "An administrator deletes a mail sender added online",
    "expected": "After Delete and its check, the sender shows Removed after restart with only View, which shows the values it runs with until the restart, and it is no longer offered in the default sender or channel mailer lists; after the instance restarts the sender is gone from the card."
  },
  {
    "key": "configuration-page.restore-entry",
    "title": "An administrator restores a mail provider from config.yml after changing it online",
    "expected": "Restore default replaces Changed online with the config.yml badge, the provider shows its config.yml values again and no longer offers Restore default."
  },
  {
    "key": "configuration-page.default-disk",
    "title": "An administrator adds a storage disk and makes it the default",
    "expected": "Right after the disk is saved, the Drive section's default disk list offers it and its row on the Disks card offers Set as default; choosing it either way marks it Current default at once as an unsaved change; after Check and save the default disk shows Waiting for restart, and once the instances restart new uploads go to the new disk."
  },
  {
    "key": "configuration-page.channel-mailer",
    "title": "An administrator sends a notification channel's mail through a newly added sender",
    "expected": "Right after the sender is saved, the email channel's Mailer list offers it; saving the channel shows the new sender on the channel's row and the channel waits for a restart."
  },
  {
    "key": "configuration-page.empty-reference",
    "title": "An administrator adds an email channel before any mail sender exists",
    "expected": "The channel's Mailer list is empty and says that there are no system mail senders yet and to add one in their section first."
  },
  {
    "key": "configuration-page.secrets-keys",
    "title": "An administrator adds a provider that needs a secret before secrets keys are set",
    "expected": "The dialog warns that secrets keys are not set and refuses to save a new secret, while a type or entry without a new secret, such as IMAP / SMTP, saves normally."
  },
  {
    "key": "configuration-page.read-only-entries",
    "title": "An operator reviews job, cache, lock, queue, broker, session and database backends",
    "permission": true,
    "expected": "Each backend group shows the same card as editable groups, marked Read-only · config.yml, with View opening the masked values and the CLI command; built-in entries such as inbox and local, and every group for someone who may only view or when the store is off, offer only View, except that a running disk also offers Test connection to someone with the file storage check permission."
  },
  {
    "key": "configuration-page.search",
    "title": "An administrator searches every section for a word such as redis or smtp",
    "expected": "The section list narrows to the sections that match and the results show only the settings and entries that match, including a value saved and waiting for a restart, never a whole card just because it offers a matching type; choosing a section on the left scrolls its results fully into view below the toolbar and keeps the search and filter, which stay in the address after a reload; Open on a result, or choosing a section in the toolbar's select, shows that section's whole panel, and Back returns to the results with the search and filter as they were; the state filters work across sections the same way, still finding an entry by the title of its type."
  },
  {
    "key": "configuration-page.phone",
    "title": "An administrator changes a setting on a phone",
    "expected": "At phone width the page does not scroll sideways, the sidebar button opens the section list in a sheet whose close button is in the interface language, the toolbar offers a Section select and a state select, and a changed setting saves through the save bar; named entry dialogs and their fields stack in one column."
  },
  {
    "key": "configuration-page.client-panel",
    "title": "An administrator rebrands the application from the Interface and appearance panel",
    "expected": "The panel's live preview follows every unsaved change to the title, brand watermark, logos, color scheme, theme preset, sidebar style, System settings entry and sidebar footer, and with nothing set shows what the application shows: the first theme preset, the brand watermark unless a logo of its own is set, and the mark standing in for a missing main logo; after Check and save the application shows the new title, colors, sidebar and footer without a restart, and a viewer sees every control disabled.",
    "permission": true
  },
  {
    "key": "configuration-page.mail-callback",
    "title": "An administrator copies the OAuth redirect URL while adding a Gmail provider",
    "expected": "The Mailboxes panel shows the OAuth redirect URL with Copy above the Mail Providers card; the copied address is the one the application sends Google or Microsoft, on the public origin and base path the application is configured with even when the page was opened at another address, and choosing Gmail or Microsoft 365 in the add dialog shows how to register it."
  },
  {
    "key": "configuration-page.test-disk",
    "title": "An administrator tests a storage disk from the File storage panel",
    "expected": "Test connection on a running disk shows Read and write OK or why it failed on the disk's row; once the disk's settings change the earlier result disappears, a disk saved online and waiting for a restart has Test connection disabled with a note that it can be tested after the restart, and someone without the check permission sees no Test connection.",
    "permission": true
  },
  {
    "key": "configuration-page.notification-channels",
    "title": "An administrator reviews notification channels in Application configuration",
    "expected": "Built-in channels lists In-app messages as built in and protected and Browser push as provided by a plugin, each only to view; the Notification channels card below lists only the other channels, each with its type's icon and a summary of its sender, templates or signing without any credential, offers Add, and keeps a channel being removed there as Removed after restart until the restart."
  },
  {
    "key": "configuration-page.settings-links",
    "title": "An administrator goes from a business settings page to its configuration section",
    "expected": "Mailbox connections, File storage and Notifications show Configure Providers, Configure disks and Configure channels, which open Application configuration at that section, to someone who may open that page and read its settings; an empty Mailbox connections also offers Add a Provider to someone who may change settings; with only one of the two permissions, or without that plugin, the buttons are absent.",
    "permission": true
  },
  {
    "key": "configuration-page.icon-rail",
    "title": "An administrator folds the section sidebar to icons and switches sections",
    "expected": "The sidebar button or rail folds the section list to a column of category icons; choosing an icon opens its sections in a menu beside it, and the toolbar shows a Section select grouped by category; either opens the chosen section, and the application's own sidebar and its keyboard shortcut are unaffected."
  },
  {
    "key": "configuration-page.review-changes",
    "title": "An administrator reviews and undoes unsaved changes before saving",
    "expected": "The save bar's View changes lists every unsaved change with its old and new value, and for a setting that is or has become secret, or no longer accepts the change, only that it changes or why it can no longer be saved, never the typed value; undoing one removes it from the list and the bar's count, undoing the last closes the list so the next change does not reopen it, going to one opens its section at the setting, and Check and save then saves only what remains, confirmed by a toast."
  },
  {
    "key": "configuration-page.leave-unsaved",
    "title": "An administrator leaves the page with unsaved changes",
    "expected": "Following a link or going Back to another page with unsaved changes on the page, or going Back to the search results or another section with input in an open entry dialog, shows the page's Discard unsaved changes? dialog first; Keep editing stays at the same address with the changes and the dialog's input intact, Discard and leave goes on; reloading shows the browser's own leave prompt instead; with only page changes, switching sections, tabs or filters never asks."
  },
  {
    "key": "configuration-page.phone-instance-sync",
    "title": "An operator checks instance sync on a phone",
    "expected": "At phone width Instance sync shows the four summary cards and one card per instance with its sync state, store revision, waiting restarts, layer fingerprints and its last sync and heartbeat times, and the page does not scroll sideways."
  },
  {
    "key": "configuration-page.copy-command",
    "title": "An administrator copies the CLI command for a section or a setting",
    "expected": "The command button in a section's header, and the copy button under a setting's Source and CLI, put the shown nocobase config command on the clipboard and a toast says Command copied; when the browser refuses, a toast says the command could not be copied."
  },
  {
    "key": "configuration-page.discard-entry",
    "title": "An administrator cancels an entry they started editing",
    "expected": "Cancel, Escape or × on an entry dialog with input asks Discard unsaved changes? first; Keep editing returns to the form with the input kept, Discard closes it, and nothing is saved either way; from Check and save until the entry is stored, Cancel is disabled, × is hidden, Escape and Back do nothing, and the dialog closes only once the save finishes or shows why it failed."
  }
]
```
