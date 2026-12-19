---
'@nocobase/app-server': patch
'@nocobase/app-skills': patch
---

When `app.publicOrigin` is set, the configured browser tab icon is written into the page as a full URL on it, like the shared-link image, so a proxy that rewrites the page's root-relative URLs cannot point the icon at another file.
