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
    "expected": "The section list groups every top-level key under App and appearance, Business and integrations, Accounts and security, API and cluster, Extensions or Startup infrastructure, with its title, key, state dot and number of settings; Startup infrastructure stays folded until opened; the open section stays in the address, so reloading the page shows it again."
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
    "expected": "The banner, the Waiting for restart filter and the restart dialog list the same settings, waiting on this or another online instance, with this instance's running value beside the value after the restart; the restart dialog says when every instance restarts, asks for automatic, rolling or all instances, and without a restart orchestrator explains how to restart by hand."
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
    "expected": "Instance sync lists each instance with its sync state, store revision, pending restarts and load errors, and warns when instances are not notified at once or run with different deployment settings."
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
    "expected": "Right after the disk is saved, the Drive section's default disk list offers it; choosing it and saving shows it as the default disk, marked Current default on the Disks card."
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
    "expected": "Each backend group shows the same card as editable groups, marked Read-only · config.yml, with View opening the masked values and the CLI command; built-in entries such as inbox and local, and every group for someone who may only view or when the store is off, show only View."
  },
  {
    "key": "configuration-page.search",
    "title": "An administrator searches every section for a word such as redis or smtp",
    "expected": "The section list narrows to the sections that match and the results show only the settings and entries that match, including a value saved and waiting for a restart, never a whole card just because it offers a matching type; each section has an Open button that leads to its panel, and the state filters work across sections the same way, still finding an entry by the title of its type."
  },
  {
    "key": "configuration-page.phone",
    "title": "An administrator changes configuration on a phone",
    "expected": "At phone width the section list becomes a Section select above the panel, and named entry dialogs and their fields stack in one column."
  }
]
```
