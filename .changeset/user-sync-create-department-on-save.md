---
'@nocobase/app-plugin-user-sync': patch
---

Saving a sync source with **Create a department** on creates that department right away instead of in the first sync. When the parent already has a department with this name, saving is refused with a message beside the name, and neither the settings nor the departments change; before, the sync used the existing department, even one of another source. A department that was already created for a source is kept when the source is edited or synced again.
