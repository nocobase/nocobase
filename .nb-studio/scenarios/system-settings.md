---
function: System settings navigation
---

```json
[
  {
    "key": "system-settings.desktop-home",
    "title": "An administrator opens System settings on a desktop",
    "expected": "User management appears, with the settings menu beside it; a member who may not open it gets the first settings page they may open instead.",
    "permission": true
  },
  {
    "key": "system-settings.menu-order",
    "title": "An administrator finds a setting in the System settings menu",
    "expected": "The menu lists accounts and security, AI (with MCP inside the AI submenu), messages and automation, data and files, then application and system in one flat list without dividers. A member who may open only some pages sees only those in the same order, also with the sidebar folded to icons.",
    "permission": true
  },
  {
    "key": "system-settings.breadcrumb",
    "title": "An administrator goes back to a settings module from a page inside it",
    "expected": "On every tab of a settings module, such as Roles & permissions, Departments, API keys or Approvals, the page header reads System settings › module name without naming the tab or the role selected beside its list. Opening a system key, an approval, a flow or the LDAP page adds its name as the third and last level, and clicking the module name returns to the tab it was opened from. On the LDAP page, Authentication stays highlighted in the settings menu."
  },
  {
    "key": "system-settings.desktop-search",
    "title": "An administrator finds a setting by name on a desktop",
    "expected": "The search box fills the row under the sidebar header, across the sidebar's width, with a light gray fill and no border, its icon and text lined up with the menu's icons and names; the fill deepens slightly on hover, and focusing the box shows a clear background, border and focus ring, in light and dark mode. Typing part of a page's or its group's name narrows the menu to the matching pages; pressing Escape or Clear search restores the full menu."
  },
  {
    "key": "system-settings.desktop-leave",
    "title": "An administrator leaves System settings from the sidebar on a desktop",
    "expected": "The sidebar header shows a back arrow with the full title System settings, lined up with the icon in the sidebar footer; clicking it returns to the page the administrator left for System settings, whether a main-menu page or one in another sidebar such as Approvals, also after moving between settings pages or reloading, or to the home page when System settings were opened directly. Hovering over it shows no background, and a tooltip with the full title only when the title is cut off. With the sidebar folded to icons, only the back arrow stays in the header, with a Back tooltip on hover and keyboard focus, and the search box is hidden."
  },
  {
    "key": "system-settings.phone-home",
    "title": "An administrator opens System settings on a phone",
    "expected": "The page lists the settings pages the viewer may open, grouped like the settings menu, and tapping one opens that page.",
    "permission": true
  },
  {
    "key": "system-settings.phone-search",
    "title": "An administrator finds a setting by name on a phone",
    "expected": "The back arrow beside the page title and the icon and text of the full-width search box under it line up with the icons and names of the list. The search box has a light gray fill and no border, shows a clear background, border and focus ring when focused, and has no line between it and the list. Typing part of a page's or its group's name narrows the list to the matching pages, opening the folded groups that hold them, and clearing it restores the full list."
  },
  {
    "key": "system-settings.phone-back",
    "title": "An administrator goes back from a settings page on a phone",
    "expected": "The arrow in the header leads to the list of settings pages, from the first page in the menu as from any other."
  },
  {
    "key": "system-settings.phone-leave",
    "title": "An administrator leaves System settings from its list on a phone",
    "expected": "The back arrow to the left of the System settings title, above the full-width search box, returns to the page the administrator left for System settings, whether a main-menu page or one in another sidebar, also after a reload, or to the home page when System settings were opened directly."
  },
  {
    "key": "system-settings.empty",
    "title": "A member with no settings page opens System settings",
    "expected": "A message says no settings are available, and on a phone the back arrow beside the page title still leads out of System settings.",
    "permission": true
  }
]
```
