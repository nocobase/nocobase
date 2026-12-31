---
function: Create a tenant application
---

```json
[
  {
    "key": "create-app.tenant",
    "title": "A developer creates a tenant application",
    "expected": "The generated Enterprise project lists sub-app and tenant as its capabilities and includes the tenant license plugin."
  },
  {
    "key": "create-app.tenant-portals",
    "title": "A developer creates a tenant application with multiple portals",
    "expected": "The generated project lists sub-app, tenant, and multi-portal together and declares portal entitlement version 2."
  },
  {
    "key": "create-app.tenant-unavailable",
    "title": "A developer requests a tenant application from an older Enterprise release",
    "expected": "The CLI identifies the missing preset and asks for a version with tenant support without creating a project."
  }
]
```
