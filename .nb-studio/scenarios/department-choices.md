---
function: Department choices in business applications
---

```json
[
  {
    "key": "department-choices.search",
    "title": "A contract reader searches the available departments",
    "expected": "Readers with All records or My departments can search the departments offered for contracts, even without access to Organization settings. Each result, chosen value and saved value reads as the department's full path from the root, so two departments with the same name stay apart, and ancestors outside the offer are named but cannot be chosen. Typing over a chosen value searches for exactly what was typed. A settings reader without the business grant cannot see contract choices.",
    "permission": true
  },
  {
    "key": "department-choices.create",
    "title": "An employee with several assignments chooses the department for a new contract",
    "expected": "The primary department is marked and used by default. Only a current assignment can be saved, even if the employee moved after loading the choices.",
    "permission": true
  },
  {
    "key": "department-choices.transfer",
    "title": "A coordinator transfers a contract to another department",
    "expected": "Only active destinations allowed by the transfer rule are offered. A forged destination or a move outside the coordinator's record permissions leaves the contract unchanged.",
    "permission": true
  },
  {
    "key": "department-choices.admin",
    "title": "An authorized administrator chooses from the full department tree",
    "expected": "The administrator can choose any active department. Ordinary employees cannot switch to this source to expand their choices.",
    "permission": true
  },
  {
    "key": "department-choices.history",
    "title": "A reader looks up department names for old contracts",
    "expected": "The list shows each authorized department name and path once, including approved historical names and names on the reader's own cross-department contracts. Missing departments and departments referenced only by unreadable contracts return no label.",
    "permission": true
  },
  {
    "key": "department-choices.filter",
    "title": "A reader filters contracts by several departments and exports the result",
    "expected": "The pages, count, sum and export cover the same readable records in the selected departments and optional sub-departments, without duplicates. An empty or unauthorized selection exposes no records. Clearing restores the original list, including the reader's own cross-department contracts.",
    "permission": true
  }
]
```
