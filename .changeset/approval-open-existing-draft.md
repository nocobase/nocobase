---
'@nocobase/app-plugin-approvals': patch
---

Lead from a locked approval version to the draft that already exists instead of offering another copy. The notice at the top of the page opens the latest draft or imported version, and the version history when there are several; **Copy as new version** is also in the Community version page's More actions menu. `PeopleNotices` takes the optional `drafts`, `onOpenVersion` and `onOpenHistory`, and `otherDraftVersions` is exported from `client/designer`.
