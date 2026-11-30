---
function: "File upload and storage"
---

```json
[
  {
    "key": "files.upload",
    "title": "A user uploads a file to a permitted record",
    "expected": "The record displays the new attachment and its file name.",
    "permission": true
  },
  {
    "key": "files.download",
    "title": "A user downloads an attachment from a record",
    "expected": "The downloaded bytes match the uploaded test file.",
    "permission": true
  },
  {
    "key": "files.remove",
    "title": "A user removes an attachment from a record",
    "expected": "The file is no longer listed on that record after refresh.",
    "permission": true
  },
  {
    "key": "files.storage",
    "title": "An administrator checks file storage usage",
    "expected": "File Storage lists the configured disks and the use of the selected disk.",
    "permission": true
  },
  {
    "key": "files.check-disk",
    "title": "An administrator tests a configured storage disk",
    "expected": "The storage page shows the check result for the selected disk.",
    "permission": true
  }
]
```
