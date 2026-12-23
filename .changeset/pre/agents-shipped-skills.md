---
'@nocobase/app-plugin-agents': minor
---

Let an application ship skills with its code: `skills.declareShipped()` adds them to the library, updates the ones nobody changed when the application is upgraded, and leaves changed, renamed and deleted ones alone. An older release starting beside a newer one changes nothing. The Skills page marks them as app-provided and offers the newer version of a changed skill to compare, take or dismiss.
