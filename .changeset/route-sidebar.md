---
'@nocobase/app-client': minor
'@nocobase/app-template-default': minor
'@nocobase/app-skills': patch
'@nocobase/app-plugin-routes-example': patch
---

Give a business module its own left sidebar by declaring `sidebar` on its root route in `defineAppRoutes()`. `@nocobase/app-client` adds the `sidebar` route property (`true` or `{ primaryAction, footerItems, backLabel }`, with `routeId` qualified like header actions and validated at runtime setup; rejected on settings routes and inside another sidebar), the `SidebarMenusConfig` type, `useNavigationSelection` for a detail page to name the menu entry to highlight, and `useRouteSidebarActive` for a page to know whether the shell shows its module's sidebar. Inside such a route the Default template swaps the main menu for the route's permission-filtered subtree with Back, the primary action and the footer shortcuts, keeps the route as a single entry in the main menu, remembers the page Back returns to across route sidebars and settings, and adds `sidebarMenus` to `client/config/app-menu.ts` to arrange a route sidebar with the `appMenu` primitives or turn it off. The Routes example adds a request desk that shows the route sidebar in use.
