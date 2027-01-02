---
'@nocobase/app-plugin-approvals': patch
---

Lead back through the page header alone in the approval center. On a phone or in a narrow window, an approval or draft opened from a list is named in the header's breadcrumb, whose list level, or the back arrow on a phone, returns to that list as it was left; an extension's `ApprovalTaskBoxView` gets the same from the name it registered, or from `breadcrumbLabel`. The four lists no longer show a back arrow on a phone, an approval's own page names the approval in its breadcrumb, and the back buttons that repeated the header on approvals, drafts and the start pages are gone. An approval that cannot be opened keeps its button back to the list.
