---
'@nocobase/app-plugin-approvals': minor
---

List the drafts a plugin started for someone under Drafts in Started by me, marked To submit, instead of under Returned. The Drafts tab shows how many of them wait in red before all drafts, and Returned counts returned and withdrawn requests only. `GET /approvalFlows/tasks/groups` reports them as `toSubmit`, and the `includePluginDrafts` parameter of `GET /approvalFlows/documents` is removed.
