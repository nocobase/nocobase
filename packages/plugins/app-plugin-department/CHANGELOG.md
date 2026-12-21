# @nocobase/app-plugin-department

## 3.0.0-beta.0

## 0.1.0-beta.0

### Minor Changes

- 29f5d2e: Enable the Community department directory by default in new applications, with department and member management, job titles, and a concise Edit action in the department tree.
- 662ed82: Rename positions to job titles throughout the department directory, before its first release. The tables are created as `departmentJobTitles` and `departmentAssignments.jobTitleId`, the HTTP routes are `/api/departments/job-titles` with `departmentListJobTitles`, `departmentCreateJobTitle`, `departmentUpdateJobTitle` and `departmentDeleteJobTitle`, and request and response fields, error reasons, route ids, page addresses, ejectable page keys and client and server exports use `jobTitle` names. A database created from an earlier development build of this plugin has to be recreated.

### Patch Changes

- Updated dependencies [5964de1]
- Updated dependencies [2ffe2ab]
- Updated dependencies [4e41770]
- Updated dependencies [5178479]
- Updated dependencies [482bff9]
- Updated dependencies [98d78bc]
- Updated dependencies [ccb5801]
- Updated dependencies [27f5398]
- Updated dependencies [59fc924]
- Updated dependencies [e95ecfd]
- Updated dependencies [f45dcee]
- Updated dependencies [33b859f]
  - @nocobase/audit@3.0.0-beta.2
  - @nocobase/app-plugin-authorization@3.0.0-beta.2
  - @nocobase/app-client@4.0.0-beta.26
  - @nocobase/app-server@5.0.0-beta.25
  - @nocobase/app-plugin-users@3.0.0-beta.2
  - @nocobase/app-plugin-authentication@3.0.0-beta.2

## 0.0.1

### Patch Changes

- Introduce the Community department directory, member management, and job titles in the open-source workspace.
