---
'@nocobase/app-client': patch
'@nocobase/app-plugin-agents': patch
'@nocobase/app-skills': patch
---

Support layered right-swipe and Back navigation on the mobile Agent conversation panel: render the panel in a full-screen right-side `Drawer`, nest historical conversations opened from the list in a second right-side `Drawer` with a Back button on single-column history headers, replace the overlay entry on mobile full-screen handoff, and collapse orphaned overlay entries on backward history traversal in `NavigationGuardProvider`.
