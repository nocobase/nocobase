---
'@nocobase/app-plugin-approvals': minor
---

Keep the application's main menu in the approval center: its lists are now tabs under one page header, which also offers Start an approval and, for those who may open it, Approval administration. Started by me separates To revise from In progress and shows how many requests are waiting for changes or saved as drafts, and Copied to me lists read and unread copies together. A page registered under the center with `navigation` becomes a tab; the center no longer declares a route sidebar, so `sidebarMenus` entries for it no longer apply.
