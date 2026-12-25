---
'@nocobase/app-plugin-table-views': patch
---

Keep the Table settings button in place when switching between lists: settings already read are reused for the whole application, and while a list's settings are read for the first time the button shows disabled instead of disappearing. A change still being saved is kept when the list is opened again before the save finishes. Restore defaults waits for a change that is still being saved, so that change no longer comes back afterwards.
