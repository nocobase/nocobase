---
function: App Host request routing
---

```json
[
  {
    "key": "app-host-routing.upgrade",
    "title": "A visitor connects to a WebSocket behind an HTTPS proxy",
    "expected": "Same-origin connections open normally and a different origin cannot connect by changing the request path."
  },
  {
    "key": "app-host-routing.container-unavailable",
    "title": "A visitor requests an application whose container is unreachable",
    "expected": "HTTP and WebSocket requests receive a 502 without the container address or connection error.",
    "requires": ["docker"]
  },
  {
    "key": "app-host-routing.errors",
    "title": "A visitor encounters an application or upstream failure",
    "expected": "The gateway shows a generic error without server directories, upstream addresses or exception details."
  },
  {
    "key": "app-host-routing.origin",
    "title": "A visitor follows a callback behind multiple proxies",
    "expected": "The callback keeps the public host and first HTTP or HTTPS scheme even when the request path resembles a different host."
  },
  {
    "key": "app-host-routing.unavailable",
    "title": "An anonymous visitor opens the address of a stopped or unknown application",
    "expected": "The host returns HTTP 404 with only a Not found error and no list of internal routes.",
    "permission": true
  },
  {
    "key": "app-host-routing.managed",
    "title": "An anonymous visitor requests the application list on a managed host",
    "expected": "The public server returns HTTP 404 without disclosing application definitions or management routes.",
    "permission": true
  },
  {
    "key": "app-host-routing.standalone",
    "title": "An operator lists applications on a standalone host",
    "expected": "GET /__apps returns the registered application definitions and active applications."
  }
]
```
