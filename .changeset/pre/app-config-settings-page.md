---
'@nocobase/app-plugin-config': patch
'@nocobase/app-template-default': patch
---

Add System settings › Application configuration (`/settings/config`), registered in the Default template. It lists every runtime setting with where its value comes from, in groups with search and state filters; settings loaded at startup are folded away. People with «Application configuration · Change» edit the settings the server marks as changeable, review each change with a dry run that says when it takes effect, save them together, and reset stored values to their defaults. Secrets are entered blank and never shown. A setting waiting for a restart shows its running value beside the one after the restart, and the page asks the deployment to restart instances, explaining how to restart by hand when it cannot. A save based on an outdated revision says so and keeps the unsaved changes. The Instance sync tab shows each instance's store revision, pending restarts and load errors, and warns when instances are not notified of changes or run with different deployment settings. Without a configuration store, or for people who may only view it, the page is read-only.
