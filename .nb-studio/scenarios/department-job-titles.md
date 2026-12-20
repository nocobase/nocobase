---
function: Department job titles
---

```json
[
  {
    "key": "department-job-titles.create",
    "title": "A department manager adds a job title and gives it to a member",
    "expected": "The new job title appears in Job titles as enabled. It can be chosen for a member in Departments & members, and the member's row then shows it. A name already in use is refused with a message naming it."
  },
  {
    "key": "department-job-titles.rename",
    "title": "A department manager renames a job title people hold",
    "expected": "Job titles lists the new name with the same holder count, and every holder's department row shows the new name."
  },
  {
    "key": "department-job-titles.disable-delete",
    "title": "A department manager retires job titles",
    "expected": "Disabling a held job title first says its holders keep it; afterwards it reads as disabled and cannot be chosen for new assignments. A job title that was never held can be deleted, while one that was held offers only disabling.",
    "permission": true
  },
  {
    "key": "department-job-titles.read-only",
    "title": "A reader without department management opens Job titles",
    "expected": "The reader sees every job title and its holders without add, edit, enable or delete actions.",
    "permission": true
  },
  {
    "key": "department-job-titles.legacy-link",
    "title": "Someone opens a link saved before Job titles moved",
    "expected": "An address under /settings/department/positions, including one naming a job title's dialog, opens the same page or dialog under /settings/department/job-titles with its query kept."
  },
  {
    "key": "department-job-titles.upgrade",
    "title": "An administrator upgrades an application that already has job titles",
    "expected": "After the upgrade, Job titles lists the same titles with the same status and holder counts, and every member keeps the job title of each department they belong to, including ended assignments shown in history."
  }
]
```
