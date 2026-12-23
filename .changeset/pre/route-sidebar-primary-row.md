---
'@nocobase/app-client': minor
'@nocobase/app-template-default': patch
'@nocobase/app-skills': patch
---

Show Back and the primary action of a route's own sidebar on one row, and let that primary action run something in place, such as opening a composer, with `sidebar.primaryAction.useAction`. An application that edited its sidebar controls takes the template's `client/layouts/components/route-sidebar-controls.tsx` and `client/layouts/app-layout.tsx` to show such actions.
