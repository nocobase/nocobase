---
function: Roles and permission inspection
---

```json
[
  {
    "key": "roles.list",
    "title": "An administrator reviews configured roles",
    "expected": "The Roles page lists built-in and application roles with their scopes. Non-root administrators see controls to create, edit, delete, and assign custom roles only for the actions they have been granted.",
    "permission": true
  },
  {
    "key": "roles.create",
    "title": "An administrator creates a role",
    "expected": "New role beside the role search opens a dialog asking for the role name and key, like rename, duplicate and delete; a key already in use, including one kept for a built-in role such as administrator, is reported under the key field without closing the dialog, any other failure is told above the role name, and after Create role the new role is selected in the list with its permissions open. Opening /settings/roles/create opens the same dialog over the role list.",
    "permission": true
  },
  {
    "key": "roles.edit",
    "title": "An administrator changes a role's actions",
    "expected": "The Role page displays the saved actions and a user with that role can perform the newly granted action.",
    "permission": true
  },
  {
    "key": "roles.scope-stays",
    "title": "An administrator narrows View on a role and later widens it back",
    "expected": "Edit keeps the Records I Own it was saved with: each time the review before saving names only View, with its data scope before and after, and once saved a user holding only that role can edit their own records but not a colleague's. An action set to Same as view changes with View instead and is listed beside it with its own scope before and after.",
    "permission": true
  },
  {
    "key": "roles.high-risk-warning",
    "title": "An administrator reviews the impact of granting a high-risk permission",
    "expected": "In Business operations and System settings, a high-risk permission with a description shows it in the confirmation dialog and beside the selected action after confirmation. The warning disappears when the action is cleared.",
    "permission": true
  },
  {
    "key": "roles.settings-group-toggle",
    "title": "An administrator turns all of a settings module's operations on and then off again",
    "expected": "In System settings, clicking the checkbox beside Users turns on every Users operation except sensitive and high-risk ones, which still need their own confirmation, and the module then shows as fully checked; clicking it again clears every Users operation. A read-only System administrator holding every permission sees Restriction rules and every other module fully checked, not partly.",
    "permission": true
  },
  {
    "key": "roles.users-risk-warning",
    "title": "An administrator grants Delete on Users and reads that action's own risk",
    "expected": "Selecting only View users shows no warning about assigning roles. Selecting Delete asks for confirmation explaining that deleted accounts can no longer sign in, and after confirming, the red warning under Delete describes deleting users; the role-assignment warning appears only when Assign roles is selected.",
    "permission": true
  },
  {
    "key": "roles.directory-read",
    "title": "An administrator grants a role read-only access to the user directory",
    "expected": "View users is labeled Sensitive and can be selected without a high-risk confirmation. The saved role shows View users enabled with account management actions still off.",
    "permission": true
  },
  {
    "key": "roles.assign",
    "title": "An administrator assigns a role to an identified user",
    "expected": "The role's assignment list shows the intended user.",
    "permission": true
  },
  {
    "key": "roles.unassign",
    "title": "An administrator removes a role assignment after confirming it",
    "expected": "After confirming the removal, the member disappears from the role's Members list at once and loses the action that was granted solely by the removed assignment.",
    "permission": true
  },
  {
    "key": "roles.members-types",
    "title": "An administrator adds a user to the built-in Member role",
    "expected": "With departments available, Add members on the built-in Member role says the role can only be given to users and offers no Department choice; the picked user then shows as Already a member and appears in the role's Members list."
  },
  {
    "key": "roles.members-departments",
    "title": "An administrator adds a department to a custom role",
    "expected": "With departments available, Add members on a custom role offers both Users and Department with no limit note; the picked department then shows as Already a member and appears in the role's Members list."
  },
  {
    "key": "roles.members-type-refused",
    "title": "An administrator learns why a member kind was refused",
    "expected": "When the server refuses a department for the built-in Member role, for example from a page opened before the limit applied, the Add members dialog says the role cannot be given to that kind, in the interface language, instead of asking to check the input, and the department is not added."
  },
  {
    "key": "roles.members-load-more",
    "title": "An administrator adds a member beyond the first 20 people",
    "expected": "With more than 20 users, Add members lists the first 20 with Load more (20 of N) at the bottom of the list; each click appends the next people until everyone is listed and the button disappears. Typing a search or switching between Users and Department lists the first page again."
  },
  {
    "key": "roles.delete",
    "title": "An administrator deletes a disposable custom role",
    "expected": "A confirmation names the role and stays open when the area outside it is clicked. The removed role is no longer selectable for assignment.",
    "permission": true
  },
  {
    "key": "roles.inspect",
    "title": "An administrator checks why a user can or cannot perform an operation",
    "expected": "Check one shows the decision for the chosen operation, the roles that grant it, then the default access, sharing and restriction rules that take part, each linked to the rule; a rule list that fails to load shows an error with Retry instead of \"No rule applies\".",
    "permission": true
  },
  {
    "key": "roles.check-overview",
    "title": "An administrator reviews everything a member may do",
    "expected": "Permission check shows the member's roles and, in the same Page access, Business operations and System settings tabs as the role editor, every page and operation the member is allowed now, each row naming the roles it comes from, and each extension tab shows its own view filled with what the member may do there; nothing on the page can be changed."
  },
  {
    "key": "roles.check-page",
    "title": "An administrator checks why a member cannot open a page",
    "expected": "Choosing the page under Page access in Check one says whether the member can open it and, when refused, why in plain words, such as no role granting it."
  },
  {
    "key": "roles.check-scope-chain",
    "title": "An administrator sees where the records of a scoped operation come from",
    "expected": "For an operation within a data scope, the scope is listed under its registered title with the role scope, default access, sharing rules and restriction rules that shape it, and the raw table conditions stay in the folded low-level debug view."
  },
  {
    "key": "roles.check-low-level",
    "title": "An administrator reads which data tables a subject reaches in full in the low-level debug view",
    "expected": "For the system administrator every data table operation reads as unrestricted role with every record and field, a role granting a table whole reads every record and field, and an operation a data scope limits still reads conditional with its conditions."
  },
  {
    "key": "roles.check-api-key",
    "title": "An administrator checks what a system or personal API key may do",
    "expected": "For a key, Permission check hides Page access, lists the roles of the key's holder and shows a system key's own permission set under its own heading instead of as a role, and checking a high-risk operation for a Same as me key follows the roles and data rules of its holder; the records a key keeps of a scoped operation appear as an API key limit after the four scope layers.",
    "permission": true
  },
  {
    "key": "roles.check-user-load-more",
    "title": "An administrator checks a user beyond the first 20",
    "expected": "In Permission check, Members lists the first 20 users with Load more (20 of N) at the bottom of the list; loading more appends further users until everyone is listed, and picking one shows that user's permissions. With 20 users or fewer, no Load more appears."
  },
  {
    "key": "roles.check-key-load-more",
    "title": "An administrator checks a system or personal key beyond the first 20",
    "expected": "With more than 20 system keys or personal keys, the System key and Personal key pickers in Permission check list 20 in a scrollable list with Load more (20 of N) at the bottom; loading more lists further keys, a search starts again from the first page, and picking one shows that key's permissions."
  },
  {
    "key": "roles.check-consistency",
    "title": "An administrator finds pages that open empty and operations no page opens",
    "expected": "Pages and operations lists each page the member opens without being able to view what it lists, and each object whose operations are on while none of its pages opens, each with a Why? link that checks it; a consistent member shows Consistent."
  },
  {
    "key": "roles.check-health",
    "title": "An administrator reviews the health of the permission configuration",
    "expected": "Configuration health lists role grants that no longer apply with a link to the role, registered resources no tab of the role editor lists, and pages named only by their path; a clean configuration says there is nothing to fix."
  },
  {
    "key": "roles.page-vs-operation",
    "title": "A member opens an allowed page with read-only data access",
    "expected": "The member can view the page and its permitted records with write controls unavailable.",
    "permission": true
  },
  {
    "key": "roles.read-only-viewer",
    "title": "A role that may open Roles and view roles sees them read-only",
    "expected": "An identity holding access to the Roles page and Roles & permissions · View sees Roles under Roles & permissions and can open each role's grants, but no create, save, delete or assign controls are offered; /settings/roles/create shows \"Access denied\", and a change sent directly to the API is refused with 403 and leaves the role unchanged. An identity holding only Assign members can add and remove members of a role through the API without being able to read roles. A member without these grants does not see Roles at all.",
    "permission": true
  },
  {
    "key": "roles.grant-takes-effect",
    "title": "A member gains and loses a page when an administrator changes their role",
    "expected": "After the administrator gives the member a role that grants a settings item (for example Plugins · View), the member sees that page in System settings after reloading and can open it. After the role is removed again, the entry disappears and the page's URL shows \"Access denied\"; the member's other pages are unaffected.",
    "permission": true
  },
  {
    "key": "roles.root-protection",
    "title": "The root role cannot be lost or handed out by mistake",
    "expected": "Removing the last active assignment of the root role is refused with an explanation that it is the last assignment, and the administrator keeps full access. The root role cannot be assigned or removed from User management (it is refused as a protected role), and the built-in member role cannot be made unrestricted.",
    "permission": true
  },
  {
    "key": "roles.permission-check-root-only",
    "title": "Only an unrestricted administrator opens the permission check",
    "expected": "The root administrator sees the Permission check tab and can inspect what an identity may do. An identity holding every Roles & permissions action but not unrestricted access does not see the tab, its URL shows \"Access denied\", and the inspector API answers 403.",
    "permission": true
  },
  {
    "key": "roles.workbench-sections",
    "title": "An administrator edits a role's permissions apart from its members",
    "expected": "The role's tabs are Page access, Business operations, System settings, any extension tabs and Members in one tab bar, which may wrap onto a second line on phones, with no separate Permissions and Members switch above them; every tab shows only its icon and title, with no number beside it, also after a change and on phones. The save bar at the bottom says there are unsaved changes, without counting them, and that they include high-risk permissions when they do. Permission changes, including those made in extension tabs, wait for Review and save and are listed there with their high-risk count; members change at once. After changing a permission, then adding or removing a member in Members and returning to Page access, the unsaved change is still there and Members still lists the saved members. The system administrator shows every page and action on, read-only, together with the extension tabs it may open and Members.",
    "permission": true
  },
  {
    "key": "roles.editor-layout",
    "title": "An administrator scans a role's permissions on a desktop and on a phone",
    "expected": "No tab, module, group or save bar shows a count. Page access lists Menu pages and Other pages, both unfolded, each folding with its chevron; Home is checked, cannot be changed and is tagged Everyone, and each page whose objects have operations links to Adjust operations, which opens Business operations at that module with its group unfolded. Business operations lists each module beside its operations at 1440 px, with View first and its data scope right beside it. System settings shows Module, Enter page and Operations columns at 1440 px, with an Enter page switch for each module that has a page of its own and a dash for one that has none, the Enter page title on one line, and each module's actions side by side, wrapping onto the next line only when the row is full, with no action name or Sensitive or High risk tag broken across lines; at 390 px each module stacks with its switch beside its title and its actions wrapping below it. Selecting a whole module whose operations need a sensitive View says once that they stay off, with one button that turns that View on. Show permission IDs adds each ID under its title in all three tabs."
  },
  {
    "key": "roles.blocked-requirement-visible",
    "title": "An administrator turns on an operation far down the list whose View is off",
    "expected": "After scrolling System settings down to Restriction rules and confirming Update while its Read is off, Update stays off and a warning pinned at the top of the visible list says to turn on Read first, with a Turn on \"Read\" button beside it, without scrolling back up."
  },
  {
    "key": "roles.checkbox-states",
    "title": "An administrator tells checked, partly checked and locked permissions apart",
    "expected": "In System settings, a fully selected module shows a check, a partly selected module shows a dash, and boxes that cannot be changed, such as every box of the read-only System administrator, are grey with a grey check and a not-allowed cursor. In Business operations, group bars read as small muted capitals above bold module names, both left-aligned, with each group's chevron right after its title."
  },
  {
    "key": "roles.unrestricted-description",
    "title": "An administrator reads what the System administrator role can do",
    "expected": "The System administrator role says \"This role has every permission, including ones added later. Its permissions are read-only.\" (in Chinese, \"该角色拥有全部权限，新增权限自动生效，权限配置只读。\"), and its tabs do not repeat a separate read-only line."
  },
  {
    "key": "roles.page-defaults-undo",
    "title": "An administrator opens a page for a role and keeps or undoes the View it brings",
    "expected": "Checking a page under Page access, or turning on the Enter page switch of Roles under System settings, also turns on the View its objects declare and says so with an Undo link; Undo turns off only that View, the page stays checked and a warning says it opens empty with a button that turns View back on.",
    "permission": true
  },
  {
    "key": "roles.view-cascade",
    "title": "An administrator turns off View on a business object",
    "expected": "Under Business operations, turning off View also turns off the actions that need it, and a message names them with Undo; Undo turns them all back on with their record scopes.",
    "permission": true
  },
  {
    "key": "roles.settings-page-access",
    "title": "An administrator grants System settings actions without the page",
    "expected": "A settings module whose actions are on while its Enter page switch is off shows a warning under its actions with Open the page, which turns the switch on and clears the warning; a resource that works without its page shows No page needed instead of a warning; Data rules is its own row, so granting only data rules never asks to open Roles; capabilities without a settings page are listed last with actions only and a dash in Enter page, which reads No page of its own on a phone.",
    "permission": true
  },
  {
    "key": "roles.settings-flat-list",
    "title": "An administrator finds a System settings permission where the settings menu puts it",
    "expected": "System settings lists every settings page in one table, with no category bars, in the order of the System settings menu. Pages inside the AI submenu show AI in small grey text above their names; the Roles & permissions pages a role can be granted, such as Roles, Default access, Sharing rules and Restriction rules, show Roles & permissions above theirs; top-level pages such as Users and Plugins show only their names. Searching AI lists every AI page."
  },
  {
    "key": "roles.data-rule-hints",
    "title": "A role administrator sees the data rules in effect on a business object",
    "expected": "Under Business operations, a business object with data rules shows how many default access, sharing and restriction rules apply, plus a warning when default access opens every record. A role administrator who is not a system administrator sees only the rule kinds they may view; with no rule view permission, no hint shows.",
    "permission": true
  },
  {
    "key": "roles.lapsed-grant",
    "title": "An administrator removes a grant that is no longer available",
    "expected": "A stored action the application no longer declares is listed struck through under No longer available in Business operations; after Remove and saving, the role no longer holds it.",
    "permission": true
  },
  {
    "key": "roles.members-list",
    "title": "An administrator reviews a role's members on a desktop and on a phone",
    "expected": "At 1440 px the Members tab shows Add members at the top right and a table with each member's name and email (their username when they have none), a Type column only when members are of more than one kind, and the row actions; there is no banner, member count, initial avatar or other-roles column. Check permissions is a text link and Remove a quiet button that turns red on hover, and, for an administrator who can change members, a note under the list says member changes take effect at once without affecting unsaved permission changes; someone who can only view the role sees neither Remove nor that note. At 390 px each member is a compact card with its actions below it, and nothing scrolls sideways.",
    "permission": true
  },
  {
    "key": "roles.members-check-link",
    "title": "Only an unrestricted administrator is offered Permission check from Members",
    "expected": "The root administrator sees Check permissions beside each member and it opens Permission check with that user picked; an administrator who may assign the role but is not unrestricted sees no such link.",
    "permission": true
  },
  {
    "key": "roles.list-full-names",
    "title": "An administrator reads full role names in the role list",
    "expected": "At 1440 px the role list shows System administrator in full on its first line, with its key and the All permissions badge together on the line below; a protected role shows its Protected badge there too."
  },
  {
    "key": "roles.phone-list",
    "title": "An administrator finds and opens a role on a phone",
    "expected": "At phone width the role picker, Search role names and New role stay above the editor; while loading, after a failed load with Retry, and with no matching roles, the list says so, and the editor's tabs wrap onto two rows without scrolling sideways.",
    "permission": true
  },
  {
    "key": "roles.keys-refused",
    "title": "Role administration through an API key needs the role action",
    "expected": "A request to the role administration API made with an API key succeeds only for a key given that role action, whose holder also has it. A Same as me key of an administrator who may change roles succeeds, as their signed-in session does; a key without the action is refused and changes nothing.",
    "permission": true
  },
  {
    "key": "roles.validation-language",
    "title": "An administrator corrects an invalid data rule in the interface language",
    "expected": "When the browser uses another language, the rule editor explains the missing value in the interface language and keeps the unsaved rule open."
  },
  {
    "key": "roles.dialog-discard",
    "title": "An administrator closes the role dialog with something typed",
    "expected": "After a name or key is changed in New role, Rename or Duplicate, Escape, Cancel and the close button ask Discard changes? with Keep editing and Discard changes; Keep editing leaves the input as typed. An untouched dialog closes without asking."
  }
]
```
