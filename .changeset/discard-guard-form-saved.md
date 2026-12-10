---
'@nocobase/app-template-default': patch
'@nocobase/app-skills': patch
---

The "Discard changes?" guard of route dialogs, drawers and child pages takes a plain form that dispatches `nocobase:form-saved` after a successful save as saved until the next change, so leaving the Integrations page after saving a connection no longer asks.
