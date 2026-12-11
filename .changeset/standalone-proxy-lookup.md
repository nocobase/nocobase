---
'@nocobase/app-server': minor
---

Let a standalone server proxy choose the address each upstream connection uses through an optional `lookup` hook, applied to HTTP requests and WebSocket upgrades alike. The target's host name still goes into the Host header, TLS SNI and certificate verification, so a plugin can connect to an address it has checked without giving up HTTPS. Without the hook the proxy resolves names as before.
