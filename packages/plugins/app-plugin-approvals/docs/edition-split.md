# Community edition boundaries

The application registers `@nocobase/app-plugin-approvals` on the client and server and its CLI contribution for local commands. The community package owns the [kernel](spec/kernel.md). Extensions consume its public exports and register their contributions per application. The kernel can run with an empty extension registry.

| Area           | Community contract                                                                                                                                             |
| -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Assignments    | Named people, roles and the applicant, with optional automatic approval for the applicant. Empty assignment uses `fail`.                                       |
| Tasks          | Approve, reject, handle, return, comment and mark copies read.                                                                                                 |
| Administration | Document managers can terminate requests and invoke registered actions that allow the admin role.                                                              |
| Personal lists | Waiting for me, Handled by me, Started by me and Copied to me.                                                                                                 |
| Notifications  | Application templates for new tasks, copies and approval outcomes.                                                                                             |
| Hooks          | Main-database operations in the current transaction.                                                                                                           |
| Definitions    | Import from source, inspect read-only versions, assign people, enable (**Use this version**), close submissions, and delete eligible versions or unused flows. |
| CLI            | `options`, `data:options`, `people`, `versions:list`, `versions:env:set`, `check`, `build`, `verify`, `test` and `info`.                                       |
| Agent          | Local Skill files only. Registration does not install online skills or grant remote commands.                                                                  |

Package authors import hooks from `/hooks` and types from `/definition`. Server integrations use public tokens and registration functions. Online validation uses the application's registry. Offline checks use the extensions in `cli/plugins.ts`. An unsupported option reports `FEATURE_UNAVAILABLE` at its file and JSON pointer. Remove the option entirely, even when its value is false.

Task transfer requires an extension. Community exposes no transfer action or endpoint and rejects an explicit `actions.transfer`. A stored transfer remains readable with both parties and the event time. A historical event never grants a new action. The client must work without contacting extension-only endpoints.
