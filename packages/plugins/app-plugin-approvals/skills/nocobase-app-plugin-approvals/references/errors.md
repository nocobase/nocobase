# Diagnose approval errors

For a refused remote command, read `error.code` and follow `error.suggestions`. Check `error.details.fieldViolations` for invalid fields. For validation problems, inspect the code, file and location in `result.data.problems`. Reproduce failed test steps with synthetic inputs.

| Code                        | Meaning and action                                                                                                                                                                                    |
| --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `FIELD_NOT_WRITABLE`        | A submission, resubmission or decision sent a field that is read-only or hidden in that column. Remove it from the input or update candidate permissions if the request explicitly calls for editing. |
| `PERMISSION_DENIED`         | The represented person or the session lacks the required approval action. Use permitted actions and hand off the rest.                                                                                |
| `UI_COMPILE` or `UI_IMPORT` | A Pro step page fails to compile or references an unavailable dependency. Fix the source or use the generated form. Application package or configuration changes belong to the developer.             |
