---
'@nocobase/app-plugin-approvals': patch
---

Accept `{ "type": "applicant" }` in the `assignee` list of an approve or handle step in `flow.json`, alone or beside other conditions, as `env.json` and CC steps already do. The retired `subjectId` condition is still refused.
