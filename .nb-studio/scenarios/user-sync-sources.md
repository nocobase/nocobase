---
function: User sync sources
---

```json
[
  {
    "key": "user-sync-sources.no-source-plugin",
    "title": "An administrator opens User sync while no enabled plugin provides a source",
    "expected": "The page says that no sync source is available and which kind of plugin to enable. It links to the plugins page and to the documentation, which opens in a new tab, and has no add button.",
    "permission": true
  },
  {
    "key": "user-sync-sources.add-standalone",
    "title": "An administrator adds a source with its own connection",
    "expected": "The form is made from the fields of the chosen source type. A wrong key or address makes the connection test show the reason of the source plugin beside its button, and correct settings show that it succeeded in the same place. After saving, the source is listed as never synced, and nobody was added or changed.",
    "permission": true
  },
  {
    "key": "user-sync-sources.add-authenticator",
    "title": "An administrator links a source to an authenticator",
    "expected": "Only authenticators of the matching type that no other source uses can be chosen, including ones that are turned off, marked as disabled. One that another source uses is listed with the name of that source and cannot be chosen. The scope starts with the defaults of the authenticator, and changing its connection leads to Authentication in a new tab.",
    "permission": true
  },
  {
    "key": "user-sync-sources.no-authenticator",
    "title": "An administrator links a source while no authenticator is available",
    "expected": "The authenticator list stays in the form and says that none is available, with advice to add one in Authentication or to choose Standalone. When other sources use all of them, the list still opens and names those sources. After one is added in another tab, it can be chosen on return without reloading the page.",
    "permission": true
  },
  {
    "key": "user-sync-sources.hr-example",
    "title": "A developer adds the HR example to an application for a demonstration",
    "expected": "Only an application that adds the example offers the source type HR system. Its demo data can be synced, with users, departments and who belongs to them. Once the application no longer adds the example, the source is still listed with a warning that its plugin is not enabled and cannot be synced; accounts, departments and history stay. Adding the example again makes the source usable without entering its settings again."
  },
  {
    "key": "user-sync-sources.secret-kept",
    "title": "An administrator edits a source without entering its password again",
    "expected": "The password is empty and said to be set; it is in no response of the server. Saving with the field left empty keeps it, and the connection test still succeeds. Extra spaces around the same server address are removed for both testing and saving."
  },
  {
    "key": "user-sync-sources.invalid-address",
    "title": "An administrator edits a saved connection with an ambiguous server address",
    "expected": "Testing and saving refuse to reuse the saved password when the address contains embedded whitespace or appended servers, or when a new server is entered in a previously empty optional field. The saved connection stays unchanged and no request reaches the proposed server."
  },
  {
    "key": "user-sync-sources.server-changed",
    "title": "An administrator changes the server address of a source",
    "expected": "Saving and testing both ask for the password again beside its field, nothing is saved, and the new server is not contacted until it is entered. Changing only the path, removing one of several servers or reordering the list keeps the password."
  },
  {
    "key": "user-sync-sources.identity-locked",
    "title": "An administrator edits a source whose data was already written",
    "expected": "Connection mode, authenticator and the setting that decides the external ID cannot be changed and say why. Server addresses, scope, linking and department settings still can."
  },
  {
    "key": "user-sync-sources.users-on-again",
    "title": "An administrator turns on syncing users for a source that only synced departments",
    "expected": "With both ways of linking off, creating accounts for new users is turned on and locked, and the source can be saved without another change. With one of the two on, creating accounts stays as it was saved. Opening the source again shows the same settings.",
    "permission": true
  },
  {
    "key": "user-sync-sources.delete",
    "title": "An administrator deletes a source",
    "expected": "A confirmation says that only settings and links are deleted. Afterwards the accounts, departments, memberships and history of earlier syncs are still there, and its authenticator can be chosen for another source. Adding the source again links the same accounts; departments with the same names are listed for review.",
    "permission": true
  },
  {
    "key": "user-sync-sources.linking-off",
    "title": "An administrator turns off both ways of linking existing users",
    "expected": "Creating accounts for new users is turned on and cannot be turned off until one of the two is on again."
  },
  {
    "key": "user-sync-sources.departments-only",
    "title": "An administrator adds a source that only syncs departments",
    "expected": "With Sync users off and Sync departments on, Save and start sync saves the source and opens its sync, which reads and reviews departments only. With both off, Save and start sync is unavailable and Save only says to turn on at least one of them.",
    "permission": true
  },
  {
    "key": "user-sync-sources.create-department",
    "title": "An administrator saves a source that creates a department for its departments",
    "expected": "Right after saving, before any sync, the department is under the chosen parent in Departments. Saving the source again, renaming the source or syncing it once or several times keeps using this department and creates no second one. The same is true when only the letter case of the department name changes in the source: the department keeps the name it has.",
    "permission": true
  },
  {
    "key": "user-sync-sources.create-department-taken",
    "title": "An administrator saves a source that creates a department whose name is taken",
    "expected": "When the parent already has a department with this name, added by hand or by another source, the form stays open and says beside the department name to enter another one. No source and no department is added, an edited source keeps its earlier settings, and the existing department is unchanged. With another name the source can be saved.",
    "permission": true
  },
  {
    "key": "user-sync-sources.create-department-deleted",
    "title": "An administrator saves a source whose created department was deleted",
    "expected": "After saving, even with only an unrelated change, a new department with the name is under the chosen parent and the next sync uses it. When another department there has the name by then, saving is refused beside the department name and nothing changes. The same is true when the source is given the name and parent it had before and the department created for them was deleted.",
    "permission": true
  },
  {
    "key": "user-sync-sources.create-department-concurrent",
    "title": "Two administrators change or delete the same source at the same time",
    "expected": "When the source is changed or deleted while another administrator is saving it, that save fails with a message to reopen the settings. It creates no department, and the change or deletion made in the meantime stays.",
    "permission": true
  },
  {
    "key": "user-sync-sources.problems",
    "title": "Something a source depends on is gone",
    "expected": "A warning beside the name of only the affected sources lists every reason: the plugin of the source is not enabled, the authenticator was removed, the attribute of the external ID was changed after data was written, the parent department was deleted, or the department plugin is not enabled. A sync cannot be started, and its action in the menu says why on hover, focus and tap. The warning is gone once it is back. An authenticator that is only turned off is no problem."
  },
  {
    "key": "user-sync-sources.authenticator-reference",
    "title": "An administrator deletes and restores an authenticator a source uses",
    "expected": "The authenticator can be deleted. The source shows a warning and cannot sync until an authenticator with the same name, type, and external ID attribute is restored.",
    "permission": true
  },
  {
    "key": "user-sync-sources.list",
    "title": "An administrator sorts and pages through many sources",
    "expected": "Add source is at the top right of the list, also while the list is empty. Sources are listed newest first until sorted by name or last sync. Those never synced come last when sorted by last sync. While a source is written, the list updates by itself without a loading sign; another page or order shows one when it is slow. Opening the list again, or returning to its tab, shows the latest sources. On a phone the list shows cards with the same details and actions.",
    "permission": true
  },
  {
    "key": "user-sync-sources.access",
    "title": "Someone without the permission to manage user sync tries to reach it",
    "expected": "User sync is not in System settings, its address shows that access is denied, and every request is refused before its content is checked."
  },
  {
    "key": "user-sync-sources.ldap-authenticator",
    "title": "An administrator adds an LDAP source that uses an LDAP authenticator",
    "expected": "The base DN and the user filter start with what the authenticator finds its users by, and both can be changed. The user filter is only shown while users are synced.",
    "permission": true
  },
  {
    "key": "user-sync-sources.ldap-standalone",
    "title": "An administrator adds an LDAP source with its own connection",
    "expected": "The form asks for the directory type, the external ID attribute, one or more servers, a CA certificate and a service account, like an LDAP authenticator. The connection test names a wrong address, certificate or password. Without a sync yet, changing the directory type also changes an external ID attribute that was its default.",
    "permission": true
  },
  {
    "key": "user-sync-sources.rotate-keys",
    "title": "An administrator rotates encryption keys and removes the previous key",
    "expected": "The saved source still opens and passes its connection test without reentering its password.",
    "permission": true
  },
  {
    "key": "user-sync-sources.unreadable",
    "title": "An administrator removes a source whose settings cannot be decrypted",
    "expected": "Only the unreadable source shows a decryption warning. After deletion the other sources and sync history remain accessible.",
    "permission": true
  },
  {
    "key": "user-sync-sources.ldap-plugin-gone",
    "title": "The LDAP plugin is turned off while an LDAP source exists",
    "expected": "The source is still listed with a warning, cannot be synced and can be deleted. With the plugin back it syncs the same people again. An application without the user sync plugin still signs in with LDAP.",
    "permission": true
  }
]
```
