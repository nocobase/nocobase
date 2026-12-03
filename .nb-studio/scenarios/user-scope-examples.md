---
function: Choosing people example
---

```json
[
  {
    "key": "user-scope-examples.open",
    "title": "A user opens the Choosing people example from the Examples home",
    "expected": "The page shows a user picker starting with leaders two levels above the person and the Support department, a Preview as selector set to Jack Lee, and the sample organization: Company led by Grace Chen, Sales led by Henry Wu, the East sales team led by Iris Park with Jack Lee and Kate Moore, and Support led by Liam Zhao with Mia Rossi."
  },
  {
    "key": "user-scope-examples.leader-levels",
    "title": "A user previews the leaders above a person at different levels",
    "expected": "Previewing leaders above the person for Jack Lee lists Iris Park at one level, Iris Park then Henry Wu at two levels, and Iris Park, Henry Wu, Grace Chen at three levels; previewing as Iris Park at one level lists Henry Wu, and previewing as the signed-in administrator lists nobody."
  },
  {
    "key": "user-scope-examples.combined",
    "title": "A user combines specific users, a role and several departments and previews them",
    "expected": "Adding specific users, a role and Department members with Multiple departments on for Support and the East sales team previews each person once, in the order of the conditions, with every department's leader before its members."
  },
  {
    "key": "user-scope-examples.missing-person",
    "title": "A user cannot preview as a sample person whose account is missing",
    "expected": "When Jack Lee's sample account does not exist, Preview as still names Jack Lee but Preview users is disabled with the message that Jack Lee has no account in this application, and no preview is shown for the signed-in user instead; choosing Me enables Preview again."
  }
]
```
