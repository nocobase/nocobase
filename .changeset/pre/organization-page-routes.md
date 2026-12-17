---
'@nocobase/app-plugin-organization': minor
'@nocobase/app-skills': patch
---

Let applications open the Organization Departments and Members pages from their business menu under a path prefix such as `/hr`, keep or remove the System settings entries, and mount only some pages. Both entries share the same page permissions, links between the pages follow the entry the viewer is in, and `defineOrganizationPageRoutes()` and `useOrganizationPageLink()` let extensions mount their own organization pages the same way, including pages without a menu entry and links that fill path parameters. The Departments page now links to the selected department's members.
