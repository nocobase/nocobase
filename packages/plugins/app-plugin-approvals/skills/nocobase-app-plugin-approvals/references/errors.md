# Diagnose approval errors

Read `error.code` for a refused command and `error.details.fieldViolations` for invalid fields and each problem's `code`, `file` and location in `result.data.problems` for a check. In test results, use the failed step, expected and actual details to reproduce the request with synthetic inputs.

| Code                        | Meaning and action                                                                                                                                                                                      |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `DRAFT_CHANGED`             | The version revision is stale. Read the editor again, reconcile concurrent changes, and resubmit with its revision.                                                                                     |
| `VERSION_ACTIVE` (409)      | Edit a candidate or request `flows/publish` for live changes.                                                                                                                                           |
| `VERSION_FROZEN`            | The version has been used for submissions and cannot be changed. In Pro, copy it and edit the returned candidate. In Community, change the approval in the application repository and deliver it again. |
| `FIELD_NOT_WRITABLE`        | A submission, resubmission or decision sent a field that is read-only or hidden in that column. Remove it from the input or update candidate permissions if the request explicitly calls for editing.   |
| `CODE_NOT_ALLOWED`          | Ask for `flows/code` or omit code files.                                                                                                                                                                |
| `PERMISSION_DENIED`         | The represented person or the session lacks the required approval action. Use permitted actions and hand off the rest.                                                                                  |
| `ENV_MISSING`               | A required start or node assignee is missing. Resolve the user or role and configure the candidate's people.                                                                                            |
| `DRAFT_HAS_ERRORS`          | Pro simulation cannot use the selected version. Resolve errors in `result.data.problems` from `versions edit` first. Run `check` only if diagnostics are missing or truncated, or personnel changed.    |
| `UI_COMPILE` or `UI_IMPORT` | A Pro step page fails to compile or references an unavailable dependency. Fix the source or use the generated form. Application package or configuration changes belong to the developer.               |
