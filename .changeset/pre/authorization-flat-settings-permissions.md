---
'@nocobase/app-plugin-authorization': minor
'@nocobase/app-template-default': patch
'@nocobase/app-skills': patch
'@nocobase/app-plugin-agents': patch
---

List System settings permissions in one flat table that follows the settings menu's order, showing the submenu or module above a page as a short path such as `AI › Providers`, searchable by it, and following an application's `systemSettingsMenu` through the new `settingsMenu` field of the page catalog. A submenu a plugin declares at the root with `kind: 'submenu'` is listed with its pages, and an agent's custom actions list System settings in the same order and under the same paths, placed by the new `useSettingsMenuSlots` hook from the settings menu and each action's new `pages` field in `GET /api/agents/actions`, so a member who may not grant a settings page still sees its actions under that page. Operations in every permission editor now wrap by their own width instead of a fixed four-column grid, risk and status tags no longer break inside, the Enter page column keeps its title on one line, and the role list gives the role name its own line.
