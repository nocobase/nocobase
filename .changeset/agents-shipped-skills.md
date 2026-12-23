---
"@nocobase/app-plugin-agents": minor
"@nocobase/app-plugin-skills-example": patch
---

Let an application ship skills with its code: `skills.declareShipped()` adds them to the library, updates the ones nobody changed when the application is upgraded, and leaves changed, renamed and deleted ones alone. The Skills page marks them as app-provided and offers the newer version of a changed skill to compare, take or dismiss. The skills example plugin ships three skills this way.
