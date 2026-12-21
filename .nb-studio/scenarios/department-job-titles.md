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
    "key": "department-job-titles.find",
    "title": "A department manager finds job titles by name or status at any window width",
    "expected": "On a wide screen and on a phone, Job titles offers a name search and an All / Enabled / Disabled filter, and each job title shows how many departments it covers. A search or filter set at one width stays shown after resizing the window; when nothing matches, Clear filters brings back the full list."
  },
  {
    "key": "department-job-titles.read-only",
    "title": "A reader without department management opens Job titles",
    "expected": "The reader sees every job title and its holders without add, edit, enable or delete actions.",
    "permission": true
  },
  {
    "key": "department-job-titles.empty-tab-switch",
    "title": "A department manager switches between Departments & members and Job titles before any department or job title exists",
    "expected": "Each tab shows a loading placeholder and then only its empty box with Add department or Add job title; the member list, Add members, Import from Excel and the job title table never appear in between."
  }
]
```
