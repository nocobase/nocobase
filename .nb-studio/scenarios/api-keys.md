---
function: Personal and system API keys
---

```json
[
  {
    "key": "api-keys.literal-search",
    "title": "An administrator finds member and system keys by exact punctuation",
    "expected": "Searching either key list for an underscore or percent sign returns only names containing that character."
  },
  {
    "key": "api-keys.account-management",
    "title": "A key holder checks which account details an API key can read",
    "expected": "The key identifies its owner through get-session. Listing sessions and changing the profile are denied even with Same as me.",
    "permission": true
  },
  {
    "key": "api-keys.list",
    "title": "A user reviews their personal keys",
    "expected": "The personal key list shows keys belonging to the signed-in user.",
    "permission": true
  },
  {
    "key": "api-keys.create",
    "title": "A member creates a personal API key",
    "expected": "A member with personal key creation permission can issue a key for their own allowed operations without access to System settings. New personal key shows an accessible plus icon on phones and includes its label on desktop.",
    "permission": true
  },
  {
    "key": "api-keys.directory-grant",
    "title": "A key creator chooses whether to share the user directory",
    "expected": "On personal and system keys, View users is labeled Sensitive and starts unchecked. A creator with directory access can select it manually. Neither Everything I can do nor Read only selects it. The account management actions the creator holds are offered as well, labeled Sensitive, with Delete and Assign roles labeled High risk and confirmed one by one. A creator without directory access cannot grant it.",
    "permission": true
  },
  {
    "key": "api-keys.directory-read",
    "title": "An integration looks up users and their roles with a personal or system key",
    "expected": "Only a key given View users, or a Same as me key whose owner holds it, can read the directory, profiles, options, and user scope previews for the caller. The directory includes role memberships and no sign-in secrets. Account changes and scope previews for another person are denied unless the key was given that action or follows an owner who holds it.",
    "permission": true
  },
  {
    "key": "api-keys.scoped-access",
    "title": "A user calls the API with a limited key",
    "expected": "The key returns only permitted records and denies out-of-scope requests with either the default or a configured API key header. Selecting a record in one table does not change access to records with the same ID in other tables.",
    "permission": true
  },
  {
    "key": "api-keys.rotate",
    "title": "A user rotates a personal key",
    "expected": "The new key works and the previous key stops authenticating.",
    "permission": true
  },
  {
    "key": "api-keys.revoke",
    "title": "A user revokes a personal key",
    "expected": "The removed key no longer authenticates API requests.",
    "permission": true
  },
  {
    "key": "api-keys.personal-own-only",
    "title": "A member manages only their own personal API keys",
    "expected": "Personal settings › Personal API keys lists only the member's own keys; opening or revoking another member's key by its id answers not found and leaves that key working. A member whose roles do not include Personal API keys · Create is offered no create button and a direct request is refused with API_KEY_CREATION_FORBIDDEN, while listing and revoking their existing keys still work.",
    "permission": true
  },
  {
    "key": "api-keys.capped-by-owner",
    "title": "A personal API key can do only what its owner may do now",
    "expected": "A key created with Plugins · View reads the plugin list. After the owner's role loses that grant, the same key is refused with 403 and its detail shows the grant as lapsed; after the grant is restored, the key works again without being changed. A key never offers or holds an action its owner lacks.",
    "permission": true
  },
  {
    "key": "api-keys.system-keys-admin",
    "title": "An administrator manages system API keys",
    "expected": "With page access and Read, an administrator sees System keys, Review member keys and Key rules tabs. Manage adds creation, rotation, revocation and rule edits. New system key opens the creation page alongside the Personal keys button. Personal key creation alone grants no system page. An API key administers keys only when it was given Read or Manage for API keys, cannot give a key more than it holds itself, and never opens the permission selectors.",
    "permission": true
  },
  {
    "key": "api-keys.system-key-search",
    "title": "An administrator clears the system key search",
    "expected": "The System keys search box shows a magnifier; after typing a word, only matching keys are listed and a clear button appears in the box. One click on it empties the box, hides the button and lists every system key again from the first page."
  },
  {
    "key": "api-keys.system-key-owner",
    "title": "An administrator chooses the owner of a new system key",
    "expected": "New system key shows the signed-in administrator as the owner by name and email, never a user ID. Change lists 20 people in a scrollable list with Load more (20 of N) at the bottom when there are more; the chosen person's name and email then show as the owner."
  },
  {
    "key": "api-keys.system-key-quick",
    "title": "An administrator sets a system key to read only",
    "expected": "On the system key's Permissions section, Read only leaves only View for every listed object, settings module and extension tab, except sensitive ones such as View users, and Clear removes every permission, including ones no tab shows. After Save, the reopened key shows the same checked actions in every tab, its effective permissions list nothing else, and Change history lists the change.",
    "permission": true
  },
  {
    "key": "api-keys.system-key-select-all",
    "title": "An administrator gives a system key every business operation at once",
    "expected": "On New system key and in an existing key's Permissions, Business operations offers no action limited to related records, such as managing only one's own agents, while the matching action on all records stays. After selecting everything from the table header, or only the Agents and skills row, the key is created or saved without an error and its details show the selected actions. New personal key still offers the related-records actions.",
    "permission": true
  },
  {
    "key": "api-keys.system-key-narrower-action",
    "title": "An administrator who sees more projects than they may edit gives both actions to a system key",
    "expected": "After they select the whole Projects row, Edit project information shows a data scope of its own instead of Same as view: it starts at Use default rules, All Records cannot be chosen, and Selected records lists only the projects they may edit, whatever View is set to. The key is created without an error, and its details show the same scopes.",
    "permission": true
  },
  {
    "key": "api-keys.scope-stays",
    "title": "An administrator widens View on a saved system key without widening Edit",
    "expected": "Edit still shows the data scope the key was saved with and keeps it after View is widened and saved; only an action set to Same as view during the same edit changes with View.",
    "permission": true
  },
  {
    "key": "api-keys.selected-records-narrowed",
    "title": "An administrator removes a record from View on a system key limited to selected records",
    "expected": "Edit loses the removed record and never gains one it did not have, ending with none when it shares no record with View. After View is widened to All Records and saved, Edit still reads Selected records with the records it had left.",
    "permission": true
  },
  {
    "key": "api-keys.system-key-users-summary",
    "title": "An administrator lets a system key view users",
    "expected": "In the system key's System settings, selecting only View users shows Users as partly checked, and no warning about assigning roles appears until Assign roles is selected."
  },
  {
    "key": "api-keys.permission-tags-wrap",
    "title": "An owner reads a personal key's permissions on a phone",
    "expected": "On a phone, Business operations and System settings in key creation and details show each module above its wrapping actions. A neutral shield marks high-risk actions, sensitive actions have dotted underlines, and lapsed actions remain crossed out."
  },
  {
    "key": "api-keys.same-as-me-boundary",
    "title": "A member checks what a Same as me key inherits",
    "expected": "The Same as me choice is labeled High risk. Choosing it states that the key follows every API action the member's roles allow, sensitive and high-risk ones included, under all their data rules, without page access or browser device-code approval. The created key reads the user directory and takes the sensitive and high-risk actions the member holds, is refused page access and device-code approval, and its detail repeats this boundary.",
    "permission": true
  },
  {
    "key": "api-keys.page-exclusion",
    "title": "An administrator limits a key to business actions",
    "expected": "The key editor shows Business operations, System settings as a module beside its allowed actions, and any extension tabs that apply to keys. It offers no page access, locks no other action as people only, and a note below the table says that page permissions are hidden and that sensitive and high-risk operations are never selected automatically. A request that explicitly grants page access is rejected, including for a page the administrator can open.",
    "permission": true
  },
  {
    "key": "api-keys.naming-entry",
    "title": "An administrator moves from API keys settings to their own personal keys",
    "expected": "System settings shows API keys with top tabs for System keys, Review member keys and Key rules, a description covering system keys, member review, key rules and personal keys, and a Personal keys ↗ button beside New system key. Role permissions keep the module name API keys. The Personal keys button opens Personal settings with Personal API keys selected in the menu and as the page title, and New personal key as its create button."
  },
  {
    "key": "api-keys.same-as-me-off-guidance",
    "title": "A member learns why Same as me cannot be chosen",
    "expected": "With the key rule off, the New personal key page disables Same as me. Someone with page access, read and manage permissions for API keys reads the path System settings → API keys → Key rules with the rule's name and a Go to Key rules link that opens the rules tab; anyone without all three permissions is told to contact their administrator.",
    "permission": true
  },
  {
    "key": "api-keys.list-open-key",
    "title": "An administrator opens a system key with a short name",
    "expected": "Clicking anywhere in the name cell of a key named 111, including the empty space beside the name, opens that key's detail page; the link can also be opened in a new tab or reached with the keyboard."
  },
  {
    "key": "api-keys.change-history",
    "title": "An administrator reviews a system key's change history",
    "expected": "Change history lists each change with its time, actor and action on one line, including lifecycle details (expiry and initial permissions on create, edited fields, rotated prefix and idle-disable reason) plus permission delta counts, record scope and selected-record limits. A permission change or initial grant list with more than three lines starts folded with added, removed and changed entries sorted first plus a count, and Show all changes unfolds only that entry."
  },
  {
    "key": "api-keys.member-review",
    "title": "An administrator reviews members' personal keys",
    "expected": "Review member keys explains that it shows permission summaries and last use, that only managers revoke and that secrets and permissions stay hidden or fixed. The search comes first, then All, Inherits member permissions and Unused for 90 days as gray segments. Filtering by Inherits member permissions lists only keys that follow their member, each labeled Inherits member permissions; Reset clears the search and returns to All.",
    "permission": true
  },
  {
    "key": "api-keys.system-key-expiry",
    "title": "An administrator chooses how long a new system key lasts",
    "expected": "New system key shows Expires in as light gray segmented choices of 30, 90, 180 and 365 days and Never, with 365 days chosen. Clicking an option or pressing the arrow keys changes the choice, and the created key appears in System keys with the matching days left."
  },
  {
    "key": "api-keys.personal-key-expiry",
    "title": "A member picks an expiry the key rules allow",
    "expected": "With a longest lifetime set in Key rules, New personal key offers only durations up to it with the rule's default chosen, and Never is struck through and cannot be chosen by click or arrow keys for Custom permissions. After choosing Never under Same as me and switching back to Custom, the chosen duration is the one Tab reaches and arrow keys change."
  },
  {
    "key": "api-keys.key-rules-durations",
    "title": "An administrator limits personal key lifetimes in Key rules",
    "expected": "Lowering Longest personal key lifetime removes longer options from Default lifetime of a new personal key and lowers its choice when needed, and Tab still reaches the chosen default so arrow keys can change it. After Save and a reload the three duration rows keep their values. Someone who may read but not manage the rules sees the rows with a dashed outline and their current values, cannot change them by click or keyboard, and has no Save button.",
    "permission": true
  },
  {
    "key": "api-keys.create-validation",
    "title": "A user fixes a key form submitted with missing details",
    "expected": "On New personal key and New system key, Name is labeled above its input with a red asterisk. Submitting with an empty or blank name, or with Custom permissions and nothing selected, creates no key: each problem shows in red right below its own field, the first one is focused and fully visible, and nothing appears above the Create key bar. A refusal not tied to a field shows at the top of the form and is focused. Editing a field removes its message at once."
  },
  {
    "key": "api-keys.key-rules-config-override",
    "title": "An administrator lifts a config.yml key limit on Key rules and restores it",
    "expected": "With config.yml limiting personal keys to 90 days and disabling idle keys after 60, Key rules shows both rows from config.yml. After choosing No limit and Off and saving, both rows show Saved here, a new key with permissions may never expire, and each row offers Restore the config.yml value. Restoring brings back 90 days and 60 days from config.yml at once, and a new key longer than 90 days is refused again."
  },
  {
    "key": "api-keys.key-rules-deployment-locks",
    "title": "An administrator sees which key rules the deployment fixes",
    "expected": "A rule set by an API_KEYS_* environment variable names that variable and cannot be changed; a rule listed in config.locked says it is locked by the deployment and cannot be changed. With config.store.type none, the page explains that rules are changed in config.yml or the environment, every row is read-only and Save stays disabled."
  },
  {
    "key": "api-keys.key-rules-conflict",
    "title": "Two administrators save Key rules at the same time",
    "expected": "When another administrator saved first, saving says the settings changed and loads the latest rules; saving again applies the change. Leaving the page with unsaved changes asks whether to discard them."
  },
  {
    "key": "api-keys.key-rules-upgrade",
    "title": "Key rules saved before an upgrade keep applying",
    "expected": "After upgrading an application whose administrator had saved Key rules, the page shows the same values as Saved here, No limit and Off included, and new keys follow them. A value already saved in the configuration store before the upgrade is kept."
  },
  {
    "key": "api-keys.key-rules-cli",
    "title": "An operator inspects and changes key rules from the command line",
    "expected": "pnpm nocobase config list shows the four apiKeys rules with their sources, config get explains where a rule comes from, config set apiKeys.idleDisableDays=60 --target store changes what Key rules shows after a reload, and config check warns about the former apiKeys.maxScopedKeyDays name."
  },
  {
    "key": "api-keys.idle-members",
    "title": "An administrator finds member keys that have been idle for a month",
    "expected": "The results exclude keys issued or rotated within the last month, even when their last request was older.",
    "permission": true
  },
  {
    "key": "api-keys.high-risk-grant",
    "title": "An administrator gives a system key high-risk permissions for an automation",
    "expected": "The system key form explains how Select all differs from quick templates. Selecting all includes sensitive and high-risk operations. One dialog lists the newly added high-risk operations with module names across modules, and a single high-risk grant also requires confirmation. Quick templates exclude sensitive and high-risk operations. Only a key with the saved grant can perform the operation.",
    "permission": true
  },
  {
    "key": "api-keys.agent-read",
    "title": "An agent looks up the personal keys of the person it works for",
    "expected": "An agent given Create personal API keys, working for a person who holds it too, reads that person's keys, each key's details and permission catalog, and what a new key may be given. It never sees a key's secret or another person's keys. An agent that was not given that permission is refused all of these, even though its person can open them.",
    "permission": true
  },
  {
    "key": "api-keys.list-empty",
    "title": "A person opens a list of API keys that has none",
    "expected": "System keys, Review member keys and Personal API keys each say there are none yet, without a search box, filters or a zero count. A new key is offered once, in the page header, only to someone who may create one.",
    "permission": true
  },
  {
    "key": "api-keys.list-load-failed",
    "title": "A person opens a list of API keys while it cannot be loaded",
    "expected": "The page says the keys could not be loaded and offers Retry, without the empty-list text or the button for a new key. Retry keeps the message on screen until the keys appear. When the list is refused because the sign-in expired or the person lacks the permission, the message says that instead and offers no Retry.",
    "permission": true
  },
  {
    "key": "api-keys.search-failed",
    "title": "An administrator recovers from a search or filter of API keys that failed",
    "expected": "When System keys or Review member keys was already read and a search or filter then fails, the search box, the filters and the New system key button stay with what was entered, and the list area says the keys could not be loaded and offers Retry. Clearing the search or filter lists the keys again without reloading the page."
  },
  {
    "key": "api-keys.member-keys-no-match",
    "title": "An administrator filters member keys down to nothing",
    "expected": "The search box and the filter stay in place, and Clear filters under the message resets both and lists the keys again."
  },
  {
    "key": "api-keys.member-keys-last-page",
    "title": "An administrator revokes the only member key on the last page",
    "expected": "Review member keys goes back to the previous page and lists its keys with the search box, filters and page buttons, without the text that says there are no member keys."
  }
]
```
