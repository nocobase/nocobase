---
'@nocobase/app-template-default': patch
---

Give the template's live configuration test an `app.publicOrigin`, so its stored Mail push webhook address passes the same-origin rule, and check that an address on another origin is refused.
