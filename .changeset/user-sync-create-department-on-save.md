---
'@nocobase/app-plugin-user-sync': patch
---

Saving a sync source with **Create a department** on creates that department right away instead of in the first sync. When the parent already has a department with this name, saving is refused with a message beside the name, and neither the settings nor the departments change; before, the sync used the existing department, even one of another source. A department that was already created for a source is kept when the source is edited or synced again, also when only the letter case of its name changes in the settings. When the department was deleted, saving the source or confirming its next sync creates it again. If another department has the name by then, the save is refused, and the sync stops before any account is written; before, accounts were written without their departments. When somebody else changes or deletes the source while it is being saved, no department is created and the save is refused.

When a setting of the source form is refused, its message is scrolled into view together with the field, also for the last one above the footer.
