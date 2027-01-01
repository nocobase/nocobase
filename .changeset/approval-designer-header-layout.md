---
'@nocobase/app-plugin-approvals': patch
---

Streamline the approval version header layout: remove the header icon mark, place the quiet auto-save cloud indicator beside the title via a shared `SaveStateIndicator` component that also tells a failed save from unsaved changes, render a minimalist ghost `VersionSwitcher` in the second meta row, align primary actions on the right across desktop and mobile viewports, and expose an optional `iconControl` slot on `ApplicantGuide` and `StartEntryPreview`.
