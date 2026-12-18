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
    "key": "system-settings.menu-blocks",
    "title": "An administrator finds a setting in the System settings menu",
    "expected": "The menu shows four blocks separated by lines: accounts and security; AI, messages and automation, with MCP inside the AI submenu; data and files; then application and system. A member who may open only some pages sees only those, without a line at the top, at the bottom or two lines in a row, also with the sidebar folded to icons.",
    "permission": true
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
    "expected": "Typing part of a page's or its group's name narrows the list to the matching pages, opening the folded groups that hold them, and clearing it restores the full list."
  },
  {
    "key": "system-settings.phone-back",
    "title": "An administrator goes back from a settings page on a phone",
    "expected": "The arrow in the header leads to the list of settings pages, from the first page in the menu as from any other."
  },
  {
    "key": "system-settings.phone-leave",
    "title": "An administrator leaves System settings from its list on a phone",
    "expected": "Back at the top of the list returns to the business page the administrator left, or to the home page when System settings were opened directly."
  },
  {
    "key": "system-settings.empty",
    "title": "A member with no settings page opens System settings",
    "expected": "A message says no settings are available, and on a phone Back still leads out of System settings.",
    "permission": true
  }
]
```
