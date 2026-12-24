---
'@nocobase/app-plugin-approvals': minor
---

Rebuild the approval center as a list beside the selected document. The sidebar folds the approvals of each list under it and shows overdue, returned and unread numbers; returned and withdrawn requests move from Waiting for me to Started by me → Returned. Approvers can move through the list with J and K and continue with the next task after a decision. The list's scrollbar floats over its right edge without taking width from the rows. Approvals print from a dedicated layout, and copies stay unread until their reader marks them. Tasks that wait longer than `approvals.overdueAfterHours` (72 by default) are marked overdue.

`sidebarMenus` can still turn the center's sidebar off but no longer rearranges its entries. Extensions add lists and footer links with `centerNavItems`, supply their numbers with `TaskBoxProvider.groups`, and replace the print view with `documentPrint`.
