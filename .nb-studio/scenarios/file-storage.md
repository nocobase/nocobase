---
function: File storage
---

# File storage

```json
[
  {
    "key": "file-storage.view-vs-check",
    "title": "File storage opens read-only unless the role may check a storage",
    "expected": "An identity holding File storage access sees System settings › System › File storage and its storages, but without File storage · Check the check action is not offered and a direct check is refused. Holding Check as well runs a storage check and shows its result. A member without File storage access does not see the page, and its API answers 403.",
    "permission": true
  }
]
```
