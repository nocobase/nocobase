---
function: Departments and members
---

```json
[
  {
    "key": "department-members.browse",
    "title": "A department manager browses the members of a department",
    "expected": "Selecting a department in the tree lists its members, including sub-departments unless Include sub-departments is turned off. The toolbar names the selected department, with its full path on hover, without repeating the headcount the pager shows; Everyone offers the All / Assigned / Unassigned filter."
  },
  {
    "key": "department-members.search",
    "title": "A department manager searches the directory for a department or a person",
    "expected": "Matching departments and people replace the tree; choosing one shows that department or only that person. A search without matches shows one message saying the current member scope remains unchanged, the list keeps the selected department, and Clear search returns to the tree with the same department selected."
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
    "key": "department-members.manage-departments",
    "title": "A department manager adds, edits and deletes departments",
    "expected": "A new department appears in the tree under its parent, an edited one shows its new name and heads, and deleting a department first asks where each of its members goes; a department with sub-departments cannot be deleted."
  },
  {
    "key": "department-members.phone",
    "title": "A department manager works with members on a phone",
    "expected": "The bar names the current department without a headcount and opens the department tree in a sheet; members show as cards that open the editor, and a search without matches offers Clear search."
  },
  {
    "key": "department-members.read-only",
    "title": "A reader without department management opens Departments and members",
    "expected": "A reader sees the tree, the members and each member's departments without Add department, Add members or edit controls, and someone without department read access sees a no-access message instead.",
    "permission": true
  }
]
```
