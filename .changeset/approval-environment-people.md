---
'@nocobase/app-plugin-approvals': minor
---

Let each environment replace the default people of any approval: who can start it, who approves or handles a step and who is copied. Change them on the version page with **Change people**, go back with **Restore default**, and swap one person for another in every step with **Replace people**, or use `approvals versions env set` through `start.initiators`, `nodes.<key>.assignee` and `nodes.<key>.to`; an empty list goes back to `flow.json`. Add `approvals versions copy` to the Community edition, and **Adjust people** to its version page, so the people of a version that documents already use can be changed on a copy. Packages that name a missing department are now imported as a candidate with the problem reported. The environment's `scopes` and the `envScope` condition are retired: older versions keep the people they had, and `PATCH …/versions/{no}/env` no longer accepts `scopes`.
