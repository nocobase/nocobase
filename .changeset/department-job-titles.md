---
"@nocobase/app-plugin-department": minor
---

Rename positions to job titles throughout the department directory. The `departmentPositions` table becomes `departmentJobTitles` and `departmentAssignments.positionId` becomes `jobTitleId` through a new migration that keeps every ID and assignment. The HTTP routes move to `/api/departments/job-titles` with `departmentListJobTitles`, `departmentCreateJobTitle`, `departmentUpdateJobTitle` and `departmentDeleteJobTitle`; request and response fields, error reasons, route ids, ejectable page keys and client and server exports use `jobTitle` names. The earlier names are no longer served: update API callers and take over the `jobTitles` pages again as the README describes. Saved links to `…/department/positions` open the Job titles page.
