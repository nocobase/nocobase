---
function: App Host request routing
---

```json
[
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
