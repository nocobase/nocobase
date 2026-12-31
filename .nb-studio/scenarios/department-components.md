---
function: Department components and hooks on business screens
---

```json
[
  {
    "key": "department-components.filter-tree",
    "title": "A reader filters the contract list from the department tree",
    "expected": "Choosing one or several departments, with or without sub-departments, narrows the list and its counts to readable contracts in those departments. All and Clear restore the original list, including the reader's own contracts in other departments.",
    "permission": true
  },
  {
    "key": "department-components.filter-bar",
    "title": "A reader searches for departments in the list's filter bar",
    "expected": "Typing shows only departments matching the latest search, further pages load on request, and the chosen departments filter the list the same way as the tree.",
    "permission": false
  },
  {
    "key": "department-components.create",
    "title": "An employee creates a contract in one of their departments",
    "expected": "The form offers only the employee's current assignments, preselects the primary one and has no sub-department option. The new contract appears in that department; a department the employee does not belong to is refused.",
    "permission": true
  },
  {
    "key": "department-components.transfer",
    "title": "A coordinator transfers a contract from its dialog",
    "expected": "The dialog shows the contract's current department and offers only the destinations allowed for that contract. After saving, the list shows the new department; a destination outside the rule or a contract the coordinator cannot read is refused.",
    "permission": true
  },
  {
    "key": "department-components.labels",
    "title": "A reader sees department names on a page of contracts",
    "expected": "Each contract shows its authorized department name or path, a revoked department is marked as revoked, and departments the reader may not see show the same placeholder as missing ones.",
    "permission": true
  },
  {
    "key": "department-components.access",
    "title": "Accounts with different contract grants open the contract screen",
    "expected": "All records and My departments readers see their own department choices and contracts. An account without the contract grant sees an access message instead of departments, and only an account with the separate administer action can choose from every active department.",
    "permission": true
  },
  {
    "key": "department-components.large-tree",
    "title": "A reader filters by a department tree with hundreds of departments",
    "expected": "The whole visible tree loads once, departments whose parent is hidden appear at the top level with their full path naming the hidden ancestors, which are never rows of their own, and searching the tree shows matches with their path.",
    "permission": false
  },
  {
    "key": "department-components.same-name",
    "title": "A coordinator tells apart two departments with the same name",
    "expected": "Two Sales departments under different regional centers read as their full paths from the root in the options, search results, the chosen value, the chips and the saved contract labels, even when the other one is on another page, which the keyboard reaches with ArrowDown alone. The regional centers themselves are never offered, and a saved value the account may only view cannot be submitted.",
    "permission": true
  },
  {
    "key": "department-components.hooks",
    "title": "An application shows departments in its own interface built with the hooks",
    "expected": "The custom screen lists the same departments, primary assignment and contract department names as the components, and its selection filters the same contracts.",
    "permission": false
  },
  {
    "key": "department-components.keyboard-mobile",
    "title": "A reader uses the department tree with the keyboard and on a phone",
    "expected": "Arrow keys move through and fold the tree, Enter or Space selects a department, and at phone width the tree, filter bar and forms remain usable without horizontal scrolling.",
    "permission": false
  }
]
```
