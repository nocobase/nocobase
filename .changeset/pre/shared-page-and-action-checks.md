---
'@nocobase/authorization': minor
'@nocobase/db': patch
'@nocobase/repository-input': patch
'@nocobase/app-client': minor
'@nocobase/app-plugin-authorization': minor
'@nocobase/app-plugin-api-keys': patch
'@nocobase/app-template-default': patch
'@nocobase/app-skills': patch
---

Allow routes to accept alternative permissions, reserve page access for people, and share page and action checks between client and server. Apply an API key's selected record IDs only to their own collection. Keep database server sources out of browser type checks that use the shared authorization helpers.
