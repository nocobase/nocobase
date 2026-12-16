---
'@nocobase/backup': patch
'@nocobase/app-cli': patch
'@nocobase/app-host': patch
'@nocobase/app-host-docker': patch
'@nocobase/app-skills': patch
---

Check the installed backup library with `backup capabilities --json` before activating, backing up or restoring PostgreSQL applications. Rebuild older releases with the updated CLI, server and backup library. Reject mismatched tenant schemas before checking keys or changing data.

Keep the previous configuration when a dormant application fails the check. Docker reports image preparation errors separately and leaves active backups running during the check.
