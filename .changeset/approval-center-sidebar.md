---
'@nocobase/app-plugin-approvals': minor
---

The approval center gets its own sidebar: Start an approval, Waiting for me, Started by me, Handled by me and Copied to me with their counts, and approval management at the foot for those who may open it. Each list shows its name with an approval filter that searches the approvals and a search by title or number in one row; Started by me adds All, In progress, Drafts and Finished tabs. A document opened from a list keeps that list selected and named in the breadcrumb, including when moving on to the next item. The center can be added to the main menu with its pending count, and extensions can reuse `ApprovalTaskBoxView`, `useTaskCounts` and the center's path helpers; `centerNavItems` is deprecated in favor of route contributions.
