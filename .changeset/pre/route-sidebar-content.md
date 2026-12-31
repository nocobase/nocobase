---
'@nocobase/app-client': minor
'@nocobase/app-template-default': minor
'@nocobase/app-skills': patch
'@nocobase/app-plugin-routes-example': patch
---

Let a route sidebar draw its own content from data with `sidebar.contentLoader`. `@nocobase/app-client` adds the optional `contentLoader` to `route.sidebar`, a lazy loader shaped like `componentLoader` and validated at runtime setup, with the `AppClientRouteSidebarContentProps` and `AppClientRouteSidebarContentLoader` types. The Default template renders the loaded component in place of the menu of the route's children, only once the viewer enters the route and without remounting it across its pages, passing whether the desktop sidebar is collapsed and a callback that closes the phone drawer, showing a Retry when it fails to load, while Back, the primary action, the footer shortcuts and the sidebar footer stay; the footer shortcuts now also follow the entry a page selects with `useNavigationSelection`. The Routes example adds a document library whose sidebar shows a folder tree and labels from its data.
