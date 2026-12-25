---
name: Consult NocoBase 3 frontend UI specification in KB
description: Before implementing or reviewing frontend UI changes, read KB doc nocobase3-frontend-spec (--project 390957186940928); follow it where practical and note any intentional deviations
type: reference
modified: 2026-12-25
---

The latest frontend development and acceptance specification for NocoBase 3 (Core and Pro) is maintained in the `NocoBase 3` project knowledge base (`slug`: `nocobase3-frontend-spec`, project ID `390957186940928`).

**Why:** Keeping the single source of truth in the project knowledge base avoids drift across repositories and ensures both implementation and review agents check visual, component, table, form, overlay, and copy standards before delivery rather than only during post-hoc QA.

**How to apply:**

- Before implementing or reviewing any frontend UI, component, form, table, dialog, drawer, or copy change, read the specification with:
  `nb-studio kb read nocobase3-frontend-spec --project 390957186940928`
- Treat it as a practical guideline rather than a rigid blocker: follow its standards as closely as practical; when a specific business scenario justifies deviating, do not force-fit—explicitly note the deviation and rationale in the delivery report or review comment so the owner can decide.
- If this knowledge-base specification disagrees with older in-repo `references/frontend/` notes, treat the knowledge-base document as the latest acceptance baseline and mention the drift in handover.
