---
'@nocobase/app-client': minor
'@nocobase/app-plugin-agents': minor
'@nocobase/app-plugin-mail': minor
'@nocobase/app-plugin-notification-in-app': minor
'@nocobase/app-template-default': minor
'@nocobase/app-skills': patch
---

Add composable sidebar menu primitives, resolvers, and fold state hooks (`item`, `submenu`, `group`, `divider`, `hide`, `remaining`, `resolveAppMenu`, `resolveSettingsMenu`, `isPromotedSettingsPath`, `useMenuFolds`) to `@nocobase/app-client` (also exported at `@nocobase/app-client/menu`), together with `navigation.visibility: 'optional'` across main app, System settings, and Personal settings menus. Add thin `client/config/app-menu.ts` alongside `client/config/settings-menu.ts`, a `client/config/menu-icons.ts` registry so menu entries can name Lucide icons as strings, and unified `ComposedNavigation` in `@nocobase/app-template-default`, attach optional navigation metadata to built-in Mail, Team mail, Agent conversations, and Inbox pages so applications can include them by route ID, and allow promoting System settings pages into the main sidebar while keeping navigation inside the application shell without a synthetic System settings breadcrumb.
