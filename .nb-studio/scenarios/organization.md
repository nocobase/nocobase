---
function: Organization departments and members
---

```json
[
  {
    "key": "organization.default-enabled",
    "title": "An administrator installs and registers Organization in a new application created from the Default template",
    "expected": "A newly created Default application does not preinstall or enable Organization; after installing and registering @nocobase/app-plugin-organization, System settings shows Organization with Departments and Members, the department tree is empty with a prompt to create the root, every existing account is listed under No department, and Users offers no Delete action.",
    "permission": true
  },
  {
    "key": "organization.single-root",
    "title": "A manager tries to create a second root or a department without a name",
    "expected": "Only one root can exist, so the second root is refused with an explanation, and a blank or overlong name keeps the dialog open with the error next to the field.",
    "permission": true
  },
  {
    "key": "organization.role-editor",
    "title": "An administrator grants Organization access in the role editor",
    "expected": "The Organization card lists View departments and members and Manage departments and members after Users, and a new role has neither until an administrator selects them.",
    "permission": true
  },
  {
    "key": "organization.revoke-access",
    "title": "An administrator removes a role's Organization access",
    "expected": "After the administrator clears View departments and members and saves, the person signs in again and the Departments and Members pages show a permission error instead of departments or people; a grant the role still holds on a settings item named organization does not bring the data back, and selecting View departments and members again does.",
    "permission": true
  },
  {
    "key": "organization.view-departments",
    "title": "A reader checks the departments in an organization",
    "expected": "The Departments page shows the selected department's parent, department manager, and member counts with and without sub-departments to a reader with organization access.",
    "permission": true
  },
  {
    "key": "organization.create-department",
    "title": "A manager creates a root and a department below it",
    "expected": "The new child appears under the single root in the department list.",
    "permission": true
  },
  {
    "key": "organization.rename-department",
    "title": "A manager renames a department",
    "expected": "The department list shows the updated name in its original location.",
    "permission": true
  },
  {
    "key": "organization.move-department",
    "title": "A manager moves a department to another parent",
    "expected": "The department appears after the new parent's existing children, and the new parent's count including sub-departments now includes the moved department's people.",
    "permission": true
  },
  {
    "key": "organization.move-department-blocked",
    "title": "A manager tries to drag a department under its own sub-department",
    "expected": "The department stays where it was and the page explains that a department cannot move under itself or its sub-departments.",
    "permission": true
  },
  {
    "key": "organization.delete-department",
    "title": "A manager removes an empty department",
    "expected": "An empty department disappears from the tree, while for a department with members or sub-departments the Delete button is disabled and the page explains why.",
    "permission": true
  },
  {
    "key": "organization.all-people",
    "title": "A reader opens the Members page",
    "expected": "All people is selected above the department tree with the total count, the table lists every person with their primary and other departments, and No department lists only people without any department.",
    "permission": true
  },
  {
    "key": "organization.department-link",
    "title": "A reader opens a link to one department on the Members page",
    "expected": "The link's department is selected in the tree and the table lists its members including sub-departments, with This department only showing just its own members."
  },
  {
    "key": "organization.find-members",
    "title": "A reader finds a member across a department and its descendants",
    "expected": "The paged results show the matching user once with their complete list of departments, even when the search spans more than 100 members and the user belongs to multiple departments.",
    "permission": true
  },
  {
    "key": "organization.add-members",
    "title": "A manager adds existing users to a department",
    "expected": "A manager with organization read and manage access, without access to users, opens Add members on a department and sees everyone with their current primary department without searching, people already in the department marked and disabled; afterwards people who had no department show it as their primary department and the others keep theirs.",
    "permission": true
  },
  {
    "key": "organization.replace-head",
    "title": "A manager makes someone else a department's manager",
    "expected": "Change departments warns that the current manager becomes a regular member; after saving, the selected person carries the Manager badge for that department and the previous manager is listed as a regular member.",
    "permission": true
  },
  {
    "key": "organization.remove-head",
    "title": "A manager clears a department's department manager",
    "expected": "After unchecking Department manager in Change departments and saving, the department shows no department manager and the former department manager remains a member.",
    "permission": true
  },
  {
    "key": "organization.change-main-department",
    "title": "A manager changes a person's primary department",
    "expected": "After choosing another Primary department in Change departments and saving, the Members page lists only that department under Primary department and the previous one under Other departments.",
    "permission": true
  },
  {
    "key": "organization.remove-member",
    "title": "A manager removes a person from their primary department",
    "expected": "After removing the primary row in Change departments, a single remaining department is chosen as primary automatically, while with several remaining Save stays unavailable until one of them is chosen as primary; after saving, the Members page lists the chosen department as the person's primary department.",
    "permission": true
  },
  {
    "key": "organization.assign-unassigned",
    "title": "A manager gives a person without a department their first department",
    "expected": "After saving Change departments, the person shows that department as their primary department and no longer appears under No department.",
    "permission": true
  },
  {
    "key": "organization.several-departments",
    "title": "A manager places one person in several departments",
    "expected": "Change departments lists what saving will change before saving; afterwards the person shows one primary department and the others under Other departments, and departments that did not change keep their membership as it was."
  },
  {
    "key": "organization.clear-departments",
    "title": "A manager removes a person from every department",
    "expected": "Change departments warns that the person will have no department; after saving they appear under No department, and a department they headed shows no department manager."
  },
  {
    "key": "organization.find-department",
    "title": "A manager finds a department by name when editing a member’s departments",
    "expected": "The matching departments show their full paths, and departments already assigned to the member are disabled."
  },
  {
    "key": "organization.keep-department",
    "title": "A manager abandons a department search without changing a member’s assignment",
    "expected": "When the manager leaves the field without choosing a replacement, the selected department’s full path reappears and matches the department saved for the member."
  },
  {
    "key": "organization.stable-preview",
    "title": "A manager previews changes to a member’s departments, primary department, and manager duties",
    "expected": "The dialog and its controls stay in place while the previous preview remains visible until the updated preview arrives."
  },
  {
    "key": "organization.membership-rules",
    "title": "A manager checks the membership rules for an account",
    "expected": "Below the account, the dialog explains that a member can join multiple departments, needs one primary department, and keeps their account when removed from a department."
  },
  {
    "key": "organization.batch-move",
    "title": "A manager moves the primary department of several checked people",
    "expected": "Change departments in bulk previews each person's new primary department; after saving, each moved person shows the target as primary and the previous primary is either gone or listed under Other departments, as chosen, while people already primary there are reported as skipped."
  },
  {
    "key": "organization.members-keyboard",
    "title": "A manager changes departments using only the keyboard",
    "expected": "Tab, Space, the arrow keys, Enter and Escape reach every tree entry, checkbox, Change departments, Add members, bulk change and dialog control, and focus returns to the row's Change departments button after saving."
  },
  {
    "key": "organization.members-narrow",
    "title": "A manager uses the Members page on a 400-pixel-wide screen",
    "expected": "The table scrolls sideways with Change departments pinned on the right, and every dialog fits the screen with its rows and buttons readable."
  },
  {
    "key": "organization.search",
    "title": "A reader searches for a department or person",
    "expected": "Search results show matching departments with their hierarchy and matching users with their department memberships, excluding deleted accounts and service accounts; picking a person shows only that person and all their departments, typing a new search replaces that person with the new results, and Clear returns to the list.",
    "permission": true
  },
  {
    "key": "organization.picked-person-saved",
    "title": "A manager changes the departments of a person picked from the search",
    "expected": "After a bulk change of the picked person's primary department, Change departments and their row's checkbox stay unavailable until their saved departments are read back, then their row shows the new departments and Change departments opens with them; if the read-back fails, Try again loads them."
  },
  {
    "key": "organization.refresh-after-save",
    "title": "A manager replaces a department manager and keeps working on the Members page",
    "expected": "Right after saving, the page says it is refreshing and no row can be checked, opened or moved in bulk; once the list loads, the previous manager shows as a regular member, people checked before the save who were not changed are still checked, and a bulk change moves exactly the checked people; if the list fails to load, Try again loads it."
  },
  {
    "key": "organization.manage-only",
    "title": "A person with organization manage access but no read access looks for the Members page",
    "expected": "Without page access the Members and Departments pages are not offered and opening their address is refused, and with page access but no read access the pages show a permission error instead of departments or people; a person with page access, read and manage access, and no access to users, changes departments and adds members on them.",
    "permission": true
  },
  {
    "key": "organization.read-only-pages",
    "title": "A person with read-only organization access opens the Departments and Members pages",
    "expected": "With access to both pages and read access, both pages show the tree, department details and every person, with no checkboxes, Change departments, Add members or buttons to create, rename, move or delete departments.",
    "permission": true
  },
  {
    "key": "organization.members-page-only",
    "title": "A person allowed to open only the Members page views members before any department exists",
    "expected": "System settings offers Members but not Departments, and the Members page shows the setup note and every person with search but no Go to Departments link, while a person who may also open Departments sees the link and it opens the Departments page.",
    "permission": true
  },
  {
    "key": "organization.deleted-account",
    "title": "A manager reviews a department after one of its members' accounts is deleted",
    "expected": "The deleted person no longer appears in the department's member list, its member counts, its department manager, or the search results, and while their assignment remains the Delete button stays disabled and explains that assignments left by deleted accounts remain."
  },
  {
    "key": "organization.department-role",
    "title": "An administrator assigns a role to a department",
    "expected": "Members of the department and of its sub-departments receive the role on their next request, a person moved out loses it without signing in again, and direct role assignments are unaffected.",
    "permission": true
  },
  {
    "key": "organization.department-scope",
    "title": "A member whose role uses My departments or My departments and sub-departments opens a business list",
    "expected": "The list and its total show their own records and records of their departments, or also of all sub-departments, never another team's records, and a member without a department sees none through these scopes.",
    "permission": true
  },
  {
    "key": "organization.users-primary-department",
    "title": "A user with My department access opens Users after a transfer",
    "expected": "Without signing in again, the user sees people who share the new primary department. Keeping the former department as a secondary membership does not keep its people in the list.",
    "permission": true
  },
  {
    "key": "organization.users-unassigned",
    "title": "A user with only My department access opens Users after leaving the last department",
    "expected": "The list is empty and the total is zero even when other people have no department.",
    "permission": true
  },
  {
    "key": "organization.profile-department",
    "title": "A user edits their profile while their Users access is limited to My department",
    "expected": "The profile cannot change the primary department or give the user access to another department's people.",
    "permission": true
  },
  {
    "key": "organization.account-removal",
    "title": "An administrator deletes an account where the application allows account deletion",
    "expected": "The deleted person leaves every department and no longer heads one, the pickers stop offering them, earlier history still shows their name, and when the deletion fails nothing about their departments changes.",
    "permission": true
  },
  {
    "key": "organization.menu-entry",
    "title": "An administrator opens Departments and Members from the application's business menu",
    "expected": "With the pages mounted under an HR menu group at /hr, the business menu lists Departments and Members, each page opens at /hr/departments or /hr/members with the business navigation still shown, and System settings no longer shows the Organization category when the application removed the settings entries.",
    "permission": true
  },
  {
    "key": "organization.entry-links",
    "title": "A manager views a department's members from Departments in each entry",
    "expected": "View members on the selected department opens Members in the same entry, the business menu or System settings, with that department selected, and it stays selected after a refresh and the browser's back and forward."
  },
  {
    "key": "organization.entry-setup-link",
    "title": "A manager starts building an empty organization from Members in each entry",
    "expected": "With no department yet, Go to Departments on the Members setup note opens Departments in the same entry, the business menu or System settings, where the manager can create the first department."
  },
  {
    "key": "organization.settings-disabled-links",
    "title": "A manager starts an empty organization from Members in an application with System settings turned off and only Members in the business menu",
    "expected": "The Members setup note shows no Go to Departments link, because the Departments page it would open is not available anywhere in this application."
  },
  {
    "key": "organization.settings-disabled-view-members",
    "title": "A manager views a department in an application with System settings turned off and only Departments in the business menu",
    "expected": "The selected department's details show no View members link, because the Members page it would open is not available anywhere in this application."
  },
  {
    "key": "organization.settings-hidden-links",
    "title": "A manager follows Go to Departments when System settings is only hidden from the navigation",
    "expected": "With only Members in the business menu and the System settings entry hidden, Go to Departments still opens the Departments page in System settings."
  },
  {
    "key": "organization.partial-pages",
    "title": "An administrator uses an application that mounts only some organization pages",
    "expected": "A page left out of the business menu has no menu entry, links to it open its System settings entry when it is kept there, and a page mounted nowhere shows no link at all while its old address opens the home page instead of a broken page."
  },
  {
    "key": "organization.entry-permissions",
    "title": "People without access, with view access and with manage access open the organization pages",
    "expected": "From the business menu, System settings and a direct link alike, a person without the page grants sees Access denied and no menu entry, a person with view access sees the pages read-only, and a person with manage access can change departments, and the API answers each of them the same way.",
    "permission": true
  },
  {
    "key": "organization.menu-role-editor",
    "title": "An administrator grants the organization pages after removing them from System settings",
    "expected": "The role editor lists Departments and Members under the business menu group, the Organization permissions stay grantable, and granting or removing Manage departments and members changes what that role's members can do on the next request.",
    "permission": true
  }
]
```
