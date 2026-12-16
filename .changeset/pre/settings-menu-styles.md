---
'@nocobase/app-template-default': minor
'@nocobase/app-client': patch
'@nocobase/app-skills': patch
---

The system settings menu, the personal settings menu and the personal settings dialog now share one menu, styled by the new `client.layout.settingsMenuStyle`: `collapsible` (the default; category headings fold their entries, with the arrow at the heading's end and no entry count), `grouped` (static headings, always open) or `submenu` (each category an entry with its icon over an indented list, opening in a popover when the sidebar shows icons only). Category headings are no longer dimmed, the menus keep the sidebar's standard row height, and in the icon-only sidebar a line separates the categories' entries. The settings search box and the way back stay in view above the scrolling menu, and the personal settings identity is a standard sidebar row set off by a separator, also in the dialog, where it shows the person's email.

The new `client.layout.sidebarVariant` chooses the sidebar's container: `sidebar` (the default), `floating` or `inset`, where the header and the page become a rounded card beside the sidebar. Phones keep the navigation drawer.

`@nocobase/app-client` gives every built-in settings category an icon, and a category a plugin adds without one a generic icon. It now declares `lucide-react` as a peer dependency.
