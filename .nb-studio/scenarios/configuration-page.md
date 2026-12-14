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
    "expected": "The edit dialog leaves the stored password blank with Leave blank to keep; saving keeps the password, changing the type warns that the whole entry is replaced, and a new sender is offered at once in the default sender and channel mailer lists."
  },
  {
    "key": "configuration-page.remove-entry",
    "title": "An administrator deletes a stored entry or restores one from config.yml",
    "expected": "Delete removes an entry added online and Restore default removes the online changes of an entry from config.yml; a running entry shows Removed after restart until the instances restart."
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
    "expected": "The section list narrows to the sections that match and the results show each section's matching settings and entries with an Open button that leads to that section's panel; the state filters work across sections the same way."
  },
  {
    "key": "configuration-page.phone",
    "title": "An administrator changes configuration on a phone",
    "expected": "At phone width the section list becomes a Section select above the panel, and named entry dialogs and their fields stack in one column."
  }
]
```
