---
function: Departments and members
---

```json
[
  {
    "key": "department-members.browse",
    "title": "A department manager browses the members of a department",
    "expected": "Selecting a department in the tree lists its members, including sub-departments unless Include sub-departments is turned off. The toolbar names the selected department, with its full path on hover, without repeating the headcount the pager shows. Each name stays on one line with its Head or Disabled badge."
  },
  {
    "key": "department-members.assignment-filter",
    "title": "A department manager lists the people without a department",
    "expected": "Under Everyone, choosing Unassigned lists only people without any department and the toolbar names the scope Unassigned instead of Everyone; Assigned and All are named the same way."
  },
  {
    "key": "department-members.search",
    "title": "A department manager searches the directory for a department or a person",
    "expected": "Matching departments and people replace the tree; choosing one shows that department or only that person. A search without matches shows one message saying the current member scope remains unchanged, while the list and the toolbar keep the selected department or Unassigned filter; Clear search returns to the tree with the same scope still named."
  },
  {
    "key": "department-members.add-members",
    "title": "A department manager adds people to the selected department",
    "expected": "Add members opens with the selected department chosen, shown by its path, and a note that it was pre-selected and can be changed. People already in the department cannot be picked; after adding, each new member appears in the list with the chosen job title and head mark."
  },
  {
    "key": "department-members.edit-member",
    "title": "A department manager changes a member's departments",
    "expected": "The editor lists every department of the person with job title, primary and head marks, and saving updates the list. Removing every department warns that the person will become unassigned after saving; a person who was unassigned already sees only a neutral note that they are not in any department yet."
  },
  {
    "key": "department-members.add-department",
    "title": "A department manager adds a department",
    "expected": "The new department appears in the tree under the chosen parent, and a name already used under that parent is refused with a message."
  },
  {
    "key": "department-members.edit-department",
    "title": "A department manager renames a department and changes its heads",
    "expected": "The tree shows the new name in the same place, and the chosen heads carry the Head badge in the department's list, including someone from outside the department, who now appears as its member."
  },
  {
    "key": "department-members.delete-department",
    "title": "A department manager deletes a department",
    "expected": "After choosing where each member goes, the department disappears from the tree and its members appear in their new departments or as unassigned; a department with sub-departments offers no Delete."
  },
  {
    "key": "department-members.phone-switch",
    "title": "A department manager switches departments on a phone",
    "expected": "The bar names the current department without a headcount; choosing another department in the sheet closes it, renames the bar and lists that department's members as cards."
  },
  {
    "key": "department-members.phone-search",
    "title": "A department manager searches the directory on a phone",
    "expected": "A search without matches shows one message with Clear search while the bar keeps naming the current department or Unassigned filter; clearing brings back the same members and filter."
  },
  {
    "key": "department-members.read-only",
    "title": "A reader without department management opens Departments and members",
    "expected": "A reader sees the tree, the members and each member's departments without Add department, Add members or edit controls, and someone without department read access sees a no-access message instead.",
    "permission": true
  },
  {
    "key": "department-members.leave-unsaved",
    "title": "A department manager presses browser Back with unsaved department or member changes",
    "expected": "With changes in Add department, Department details, Add members or the member editor, Back asks \"Discard unsaved changes?\" once. Cancel keeps the drawer, its values and its address; Discard returns to the list. Without changes, or right after a save, Back does not ask."
  }
]
```
