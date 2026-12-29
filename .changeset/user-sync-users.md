---
'@nocobase/app-plugin-user-sync': minor
---

Sync the users of a source. An administrator starts a sync from the list of sources, reviews users who may already have an account, previews every change and confirms before anything is written. Each user is written on its own, so one that fails does not stop the others. The History tab keeps every confirmed sync with what happened to each user, and users who are always ignored can be restored in the settings of the source. A source whose external ID attribute was changed after data was written shows a problem and cannot sync until it is restored.
