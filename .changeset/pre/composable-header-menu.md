---
'@nocobase/app-client': minor
'@nocobase/app-template-default': minor
'@nocobase/app-skills': patch
---

Compose the header's right-hand buttons and the account menu from plain JSON configuration. `@nocobase/app-client` adds `visibility: 'default' | 'optional'` to header actions and user menu items, `routeId` to user menu items (validated at runtime setup, dropped when the page is excluded), the `headerAction`, `userMenuItem`, `userMenuGroup` and `hideItems` primitives, and the `resolveHeaderActionsMenu` and `resolveUserMenu` resolvers (also exported at `@nocobase/app-client/menu`). The Default template adds `client/config/header-menu.ts` (`headerActionsMenu`, `userMenu`, both `undefined` by default so nothing changes) and `client/user-menu.ts` for application-owned account menu entries, names its built-in entries (`systemSettings`; `personalSettings`, `language`, `theme`, `signOut`), draws header dividers only between shown buttons and never inside the phone's More popover, hides account menu groups and dividers left empty by entries that render nothing, and mounts an entry's overlay only while the composed menu holds it.
