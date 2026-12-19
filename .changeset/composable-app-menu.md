---
'@nocobase/app-client': minor
'@nocobase/app-plugin-agents': minor
'@nocobase/app-plugin-mail': minor
'@nocobase/app-plugin-notification-in-app': minor
'@nocobase/app-template-default': minor
'@nocobase/app-skills': patch
---

Add composable main application sidebar navigation (`client/config/app-menu.ts`) sharing JSON-friendly menu primitives (`item`, `submenu`, `group`, `divider`, `hide`, `remaining`) and `ComposedNavigation` with System and Personal settings. Add `navigation.visibility: 'optional'` across `@nocobase/app-client` and all three menu surfaces, attach optional navigation metadata to built-in Mail, Team mail, Agent conversations, and Inbox pages so applications can include them by route ID, and allow promoting System settings pages into the main sidebar while keeping navigation inside the application shell without a synthetic System settings breadcrumb.
