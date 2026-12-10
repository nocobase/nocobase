---
function: Organization departments and members
---

```json
[
  {
    "key": "organization.view-departments",
    "title": "A reader checks the departments in an organization",
    "expected": "The department list shows each department's parent, head, and direct member count to a reader with organization access.",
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
    "expected": "The department appears after the new parent's existing children.",
    "permission": true
  },
  {
    "key": "organization.delete-department",
    "title": "A manager removes an empty department",
    "expected": "An empty department disappears from the list, while a department with members or children remains.",
    "permission": true
  },
  {
    "key": "organization.find-members",
    "title": "A reader finds a member across a department and its descendants",
    "expected": "The paged results show the matching user once with their complete list of departments.",
    "permission": true
  },
  {
    "key": "organization.add-members",
    "title": "A manager adds existing users to a department",
    "expected": "The member list keeps existing members and shows newly added members only for person accounts that have not been deleted.",
    "permission": true
  },
  {
    "key": "organization.replace-head",
    "title": "A manager replaces a department head",
    "expected": "The selected member is the department's sole head and the previous head remains a regular member.",
    "permission": true
  },
  {
    "key": "organization.remove-head",
    "title": "A manager clears a department's head",
    "expected": "The department shows a vacant head position and the former head remains a member.",
    "permission": true
  },
  {
    "key": "organization.change-main-department",
    "title": "A manager changes a person's primary department",
    "expected": "Only the newly selected department is shown as the person's primary department.",
    "permission": true
  },
  {
    "key": "organization.remove-member",
    "title": "A manager removes a person from their primary department",
    "expected": "The person's earliest remaining assignment becomes their primary department.",
    "permission": true
  },
  {
    "key": "organization.search",
    "title": "A reader searches for a department or person",
    "expected": "Search results show matching departments with their hierarchy and matching users with their department memberships, excluding deleted accounts and service accounts.",
    "permission": true
  },
  {
    "key": "organization.remove-deleted-account",
    "title": "An administrator deletes a person’s account",
    "expected": "The deleted person no longer holds any department memberships or head positions.",
    "permission": true
  }
]
```
