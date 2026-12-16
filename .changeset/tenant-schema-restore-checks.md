---
'@nocobase/backup': patch
'@nocobase/app-cli': patch
'@nocobase/app-host': patch
'@nocobase/app-skills': patch
---

Check the installed backup library with `backup capabilities --json` before activating, backing up or restoring PostgreSQL applications. Rebuild older releases with the updated CLI, server and backup library. Reject mismatched tenant schemas before checking keys or changing data.
