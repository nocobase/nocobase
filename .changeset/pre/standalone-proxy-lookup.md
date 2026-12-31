---
'@nocobase/app-server': minor
---

Let a standalone server proxy choose the address each upstream connection uses through an optional `lookup` hook, applied to HTTP requests and WebSocket upgrades alike. With the hook, the request names the target: its host goes into the Host header, TLS SNI and certificate verification, and the entry's host stays in `X-Forwarded-Host`, so a plugin can connect to an address it has checked without giving up HTTPS. Without the hook the proxy resolves names and forwards the entry's Host header as before.
