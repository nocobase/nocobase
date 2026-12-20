---
"@nocobase/app-plugin-department": minor
---

Rename positions to job titles throughout the department directory, before its first release. The tables are created as `departmentJobTitles` and `departmentAssignments.jobTitleId`, the HTTP routes are `/api/departments/job-titles` with `departmentListJobTitles`, `departmentCreateJobTitle`, `departmentUpdateJobTitle` and `departmentDeleteJobTitle`, and request and response fields, error reasons, route ids, page addresses, ejectable page keys and client and server exports use `jobTitle` names. A database created from an earlier development build of this plugin has to be recreated.
