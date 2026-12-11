---
'@nocobase/app-host': patch
'@nocobase/app-host-docker': patch
---

Keep the App's container and its published configuration when a restart, restore or deployment fails: a Docker container that comes back unhealthy is stopped and kept so the previous configuration can start it again, and a published configuration file and its backups survive a failed restore. Configuration publishes and reloads over the Host's IPC channel are acknowledged at once instead of timing out after 30 seconds, counted revisions are always newer than a deployment id used as a revision, a restart an App asks for runs once per runtime and never restarts the runtime that replaced it, and rollback logs no longer carry configuration error details.
