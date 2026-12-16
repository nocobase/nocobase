---
function: Application configuration settings page
---

```json
[
  {
    "key": "configuration-page.no-entry",
    "title": "An administrator looks for Application configuration in the menus",
    "expected": "Neither the settings sidebar nor the System settings home lists Application configuration, and Mailbox connections, File storage and Notifications show no button leading to it; opening /settings/config directly still shows the page."
  },
  {
    "key": "configuration-page.appearance",
    "title": "An administrator changes the application's name and layout in System settings",
    "expected": "System settings opens on Interface and appearance, the first entry under Application & appearance at the top of the menu; the preview follows every unsaved change and stays beside the form while scrolling on a wide screen, Save stores them together without a restart, and after reloading the page the browser title and the sidebar show the new values; leaving with unsaved changes asks first."
  },
  {
    "key": "configuration-page.default-language",
    "title": "An administrator changes the default language",
    "expected": "Default language, in the first row of Interface and appearance, offers only the languages the application has; after saving, people who never chose a language see the new one on their next page load without a restart, while someone who chose a language keeps it."
  },
  {
    "key": "configuration-page.appearance-permissions",
    "permission": true,
    "title": "A role is granted Interface and appearance",
    "expected": "Roles and permissions lists Interface and appearance under Application & appearance with its page, View and Change; a person without it sees no such entry and the API refuses them, with View alone every control is disabled, and with Change they can save the name, theme, layout and default language."
  },
  {
    "key": "configuration-page.review",
    "title": "An administrator opens /settings/config and sees where a value comes from",
    "expected": "The page lists the setting in its section's panel with its value, its source (config.yml, an environment variable, an online change or the default) and, under Source and CLI, the value without the store and the equivalent CLI command; a stored value an environment variable overrides shows beside the value in use and the variable's name; secrets show only as dots. No control on the page changes a setting or restarts an instance."
  },
  {
    "key": "configuration-page.sections",
    "title": "An administrator opens a configuration section from the section list",
    "expected": "The section sidebar groups every top-level key under App and appearance, Business and integrations, Accounts and security, API and cluster, Extensions or Startup infrastructure, each category open with its icon and its sections under a guide line; each category folds on its own and Collapse all / Expand all folds or opens them all; badges appear only for a waiting restart or search matches; the open section stays in the address, so reloading the page shows it again."
  },
  {
    "key": "configuration-page.permissions",
    "permission": true,
    "title": "Someone with no granted permission opens /settings/config directly",
    "expected": "The page shows the settings with secrets masked to any signed-in person; a signed-out visitor is asked to sign in. Roles and permissions, and the permissions of an API key, list no Application configuration page or operation, and a role that held it before the upgrade shows no lapsed grant for it and still saves."
  },
  {
    "key": "configuration-page.no-store",
    "title": "An administrator opens the page while the configuration store is off",
    "expected": "The page shows store: none, explains how to turn the store on, and Instance sync explains that instance status needs a store."
  },
  {
    "key": "configuration-page.instance-sync",
    "title": "An operator checks whether every instance runs the latest configuration",
    "expected": "Instance sync lists each instance with its sync state, store revision, pending restarts and load errors, and warns when instances are not notified at once or run with different deployment settings."
  },
  {
    "key": "configuration-page.read-only-entries",
    "title": "An operator reviews mail, storage, notification and backend entries",
    "permission": true,
    "expected": "Every entry group shows a card marked read-only, with View opening the masked values and the CLI command; a running disk also offers Test connection to someone with the file storage check permission."
  },
  {
    "key": "configuration-page.search",
    "title": "An administrator searches every section for a word such as redis or smtp",
    "expected": "The section list narrows to the sections that match and the results show only the settings and entries that match, including a value saved and waiting for a restart, never a whole card just because it offers a matching type; choosing a section on the left scrolls its results fully into view below the toolbar and keeps the search and filter, which stay in the address after a reload; Open on a result, or choosing a section in the toolbar's select, shows that section's whole panel, and Back returns to the results with the search and filter as they were; the state filters work across sections the same way, still finding an entry by the title of its type."
  },
  {
    "key": "configuration-page.phone",
    "title": "An administrator reads the configuration on a phone",
    "expected": "At phone width the page does not scroll sideways, the sidebar button opens the section list in a sheet whose close button is in the interface language, and the toolbar offers a Section select and a state select."
  },
  {
    "key": "configuration-page.client-panel",
    "title": "An administrator reviews the Interface and appearance panel",
    "expected": "The live preview shows the title, brand watermark, logos, color scheme, theme preset, sidebar style, System settings entry and sidebar footer in use, and every control is disabled."
  },
  {
    "key": "configuration-page.mail-callback",
    "title": "An administrator copies the OAuth redirect URL",
    "expected": "The Mailboxes panel shows the OAuth redirect URL with Copy above the Mail Providers card; the copied address is the one the application sends Google or Microsoft, on the public origin and base path the application is configured with even when the page was opened at another address."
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
    "expected": "Built-in channels lists In-app messages as built in and protected and Browser push as provided by a plugin, each only to view; the Notification channels card below lists only the other channels, each with its type's icon and a summary of its sender, templates or signing without any credential."
  },
  {
    "key": "configuration-page.icon-rail",
    "title": "An administrator folds the section sidebar to icons and switches sections",
    "expected": "The sidebar button or rail folds the section list to a column of category icons; choosing an icon opens its sections in a menu beside it, and the toolbar shows a Section select grouped by category; either opens the chosen section, and the application's own sidebar and its keyboard shortcut are unaffected."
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
  }
]
```
