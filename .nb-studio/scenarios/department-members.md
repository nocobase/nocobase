---
function: Departments and members
---

```json
[
  {
    "key": "department-members.literal-search",
    "title": "A manager finds members by name or username",
    "expected": "The member list and directory match regardless of letter case and treat underscores and percent signs literally."
  },
  {
    "key": "department-members.browse",
    "title": "A department manager browses the members of a department",
    "expected": "Selecting a department in the tree lists its members, including sub-departments unless Include sub-departments is turned off. The toolbar names the selected department, with its full path on hover, without repeating the headcount the pager shows. Each name stays on one line; its Head or Disabled badge is beside it, or below it where the two do not fit."
  },
  {
    "key": "department-members.sort",
    "title": "A department manager sorts members by name on more than one page",
    "expected": "Name sorts ascending and descending over all matching people, not only the shown page. Changing pages, refreshing the page, changing the filter, and opening and closing a member keep the sort. Default order, offered in the Name menu while it is sorted, removes the sort; without one, members are listed by primary department and then name. On a phone the Sort menu offers the same choices, Default order included."
  },
  {
    "key": "department-members.several-departments",
    "title": "A department manager reads the row of a member with several departments",
    "expected": "Each department has its job title on the same line, also when a long department path wraps at a window width of 1280 pixels. The row menu is in sight at that width without scrolling the table sideways, in the Compact and the Spacious theme. Every department besides the primary one carries an Additional badge, and a disabled job title reads (Disabled) after its name, both also when the list shows a single department. A member without a department reads No department with a dash as the job title."
  },
  {
    "key": "department-members.assignment-filter",
    "title": "A department manager lists the people without a department",
    "expected": "Under Everyone, choosing Unassigned lists only people without any department and the toolbar names the scope Unassigned instead of Everyone; Assigned and All are named the same way."
  },
  {
    "key": "department-members.search",
    "title": "A department manager searches the directory for a department or a person",
    "expected": "Matching departments and people take the tree's place while the words stay in the box and in the address. Choosing one marks it among the results and lists that department or only that person, whose name is not repeated above the list. Emptying the box returns to the tree and the department or filter shown before the person, and browser Back returns to the person. A search without matches shows one message saying the current member scope remains unchanged, while the list and the toolbar keep the selected department or Unassigned filter; Clear search returns to the tree with the same scope still named."
  },
  {
    "key": "department-members.locate-person",
    "title": "A department manager opens a link to one of several people with the same name",
    "expected": "The search box holds the name, only the person the link names is marked among the results, even when more people match than are shown, and the list shows only that person, whose row is tinted for a moment. Refreshing the page shows the same again."
  },
  {
    "key": "department-members.search-input-method",
    "title": "A department manager searches with a Chinese input method",
    "expected": "Composing is not interrupted and searches for nothing until the characters are chosen; then the people whose names contain them are listed and the box keeps the focus."
  },
  {
    "key": "department-members.add-members",
    "title": "A department manager adds people to the selected department",
    "expected": "Add members opens with the selected department chosen, shown by its path, and a note that it was pre-selected and can be changed. People already in the department cannot be picked; after adding, each new member appears in the list with the chosen job title and head mark."
  },
  {
    "key": "department-members.add-same-name",
    "title": "A department manager adds two people with the same name",
    "expected": "Whichever is chosen first, the username stands beside each name among the chosen people, in the People field and in the row where the job title and head are set, on a wide screen and on a phone. After adding, the person whose username was marked as head is the head."
  },
  {
    "key": "department-members.edit-member",
    "title": "A department manager changes a member's departments",
    "expected": "The editor lists every department of the person by its path, with job title, primary and head marks, and saving updates the list. Two departments of the same name are told apart by their paths, which each control's accessible name also contains; a path starts at the first department the manager may see. Removing every department warns that the person will become unassigned after saving; a person who was unassigned already sees only a neutral note that they are not in any department yet."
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
    "expected": "The bar names the current department without a headcount; choosing another department in the sheet closes it, renames the bar and lists that department's members as cards. A card marks an additional department with Additional and a disabled job title with (Disabled) after its name, apart from the Disabled badge of a disabled account beside the person's name."
  },
  {
    "key": "department-members.tablet-switch",
    "title": "A department manager switches departments on a tablet or in a split window",
    "expected": "At any window width from 768 to 1023 pixels, the department tree opens in a sheet from the bar that names the current department. Choosing a department closes the sheet, and the bar, the directory search, Add members and the first rows of that department's member table are in sight without scrolling. From 1024 pixels the tree and the members stand side by side."
  },
  {
    "key": "department-members.phone-search",
    "title": "A department manager searches the directory on a phone",
    "expected": "The results show in a box above the members, choosing a person marks them there and lists only their card below, which is tinted for a moment while all of it is in sight above any message at the bottom of the screen, however many results there are, and emptying the search box brings back the members of the department the bar names. A search without matches shows one message with Clear search while the bar and the members below keep the current department or Unassigned filter; clearing brings back the same members and filter."
  },
  {
    "key": "department-members.read-only",
    "title": "A reader without department management opens Departments and members",
    "expected": "A reader sees the tree, the members and each member's departments without Add department, Add members or edit controls; a member's row menu offers only View. Someone without department read access sees a no-access message instead.",
    "permission": true
  },
  {
    "key": "department-members.leave-unsaved",
    "title": "A department manager presses browser Back with unsaved department or member changes",
    "expected": "With changes in Add department, Department details, Add members or the member editor, Back asks \"Discard unsaved changes?\" once. Cancel keeps the drawer, its values and its address; Discard returns to the list. Without changes, or right after a save, Back does not ask."
  },
  {
    "key": "department-members.empty",
    "title": "A department manager opens Departments & members before any department exists",
    "expected": "The page says there are no departments yet and what to do first, on the page background without a frame, tree or member list. Add department appears once, centered under the text, followed only by the actions another plugin offers for an empty organization, and the page header has no button. After the first department is added, the tree and the member list show with their usual buttons. A reader sees no button and is told whom to ask.",
    "permission": true
  },
  {
    "key": "department-members.load-failed",
    "title": "A department manager opens Departments & members while the departments cannot be loaded",
    "expected": "The tree says it could not be loaded and offers Retry, and Add department is not offered until it has loaded. Once it has, a refresh that fails keeps Add department."
  },
  {
    "key": "department-members.search-no-match",
    "title": "A person searches the department tree for something that is not there",
    "expected": "The tree gives way to a message that no department or person matches; the member list keeps showing the selected department. Clear filters empties the search and brings the tree back."
  }
]
```
