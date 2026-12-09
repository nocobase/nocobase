---
function: OpenAPI inspection
---

```json
[
  {
    "key": "openapi.fix-run-action",
    "title": "A developer fixes a read endpoint with a missing business action",
    "expected": "The OpenAPI check explains how to declare the business action and tie it to the application's permissions, using an orders example."
  },
  {
    "key": "openapi.inspect-startup-logs",
    "title": "A developer inspects temporary application startup when troubleshooting OpenAPI",
    "expected": "The default check shows the result and any startup errors, while verbose mode also shows application startup warnings on stderr."
  },
  {
    "key": "openapi.compare-export",
    "title": "A developer compares the exported OpenAPI document with the running application",
    "expected": "The exported JSON matches the running document, including its session cookie name, when both use the same configuration, backend port, base path, and schema."
  }
]
```
