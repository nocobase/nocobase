---
'@nocobase/app-client': minor
'@nocobase/app-plugin-config': minor
'@nocobase/app-skills': minor
'@nocobase/app-template-default': minor
---

Replace the fixed category-grouped settings sidebar and three-way `settingsMenuStyle` switcher with composable `item`, `submenu`, `group`, and `divider` primitives in `client/config/settings-menu.ts` (deprecating `defineSettingsCategories()`). By default, single-page settings entries flatten directly to top-level items while multi-page suites such as AI render as default-collapsed submenus that expand automatically when active or matched by search; legacy `client.layout.settingsMenuStyle` values in existing `config.yml` files are silently accepted without error.
