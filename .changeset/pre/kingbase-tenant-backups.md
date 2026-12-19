---
'@nocobase/backup': patch
'@nocobase/app-server': patch
'@nocobase/app-cli': patch
'@nocobase/app-host': patch
'@nocobase/app-skills': patch
---

Back up and restore only the configured KingbaseES schema, defaulting to public. Install matching sys_dump, sys_restore and ksql clients on the runtime node. The backup capabilities JSON now includes result.kingbase. Rebuild older applications with the updated CLI, server and backup library before deploying, backing up or restoring them on a new Host.
