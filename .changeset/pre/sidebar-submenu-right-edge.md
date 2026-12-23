---
'@nocobase/app-template-default': patch
---

Indent sidebar submenus on the left only, so the rows, counts and expand arrows of every menu level line up with the top-level ones and third-level names keep room beside their count. The same applies to the phone's navigation, the settings menus and the popover a collapsed sidebar opens; names of nested submenus are no longer centered, and the count and arrow of a page with a submenu are vertically centered in their row. An application that overrides the submenu's right margin or padding in its own `client/styles.css` can remove those rules.
