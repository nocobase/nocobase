---
'@nocobase/app-server': patch
---

Answer every `/api` request, errors included, with `X-Content-Type-Options: nosniff` unless the route sets the header itself.
