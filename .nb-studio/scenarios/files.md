---
function: File upload and storage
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
    "key": "files.oversized-upload",
    "title": "A user uploads a file larger than the storage allows",
    "expected": "The upload is refused with a message naming the size limit, and no attachment is added to the record."
  },
  {
    "key": "files.batch-over-limit",
    "title": "A user uploads more files at once than the storage allows",
    "expected": "The whole batch is refused with a message naming the file limit, and none of its files is added to the record."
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
    "key": "files.storage-new-app",
    "title": "An administrator opens File storage in a new application",
    "expected": "Only the local storage is listed, marked as the default and complete, with no incomplete-storage warning."
  },
  {
    "key": "files.storage-missing-bucket",
    "title": "An administrator diagnoses an object storage default that has no bucket",
    "expected": "The application still starts; File storage shows that storage as the default with a missing bucket, and checking it reports the incomplete configuration without contacting the storage."
  },
  {
    "key": "files.check-disk",
    "title": "An administrator tests a configured storage disk",
    "expected": "The storage page shows the check result for the selected disk.",
    "permission": true
  },
  {
    "key": "files.check-all-disks",
    "title": "An administrator checks every storage disk at once",
    "expected": "Each storage row shows its own check result; a disk whose check fails or cannot run shows that on its own row, and the other rows still show their results. Without File storage · Check, neither Check all disks nor the row Check buttons are offered.",
    "permission": true
  },
  {
    "key": "files.storage-refresh-failed",
    "title": "An administrator refreshes File storage while the server cannot answer",
    "expected": "The storages and features loaded before stay on the page, with a message saying the refresh failed and the last loaded data is shown."
  },
  {
    "key": "files.storage-copy-config",
    "title": "An administrator copies the configuration example of a storage",
    "expected": "The storage's details show a complete config.yml entry with its driver and visibility, and Copy confirms that the example was copied."
  },
  {
    "key": "file-storage.view-vs-check",
    "title": "File storage opens read-only unless the role may check a storage",
    "expected": "An identity holding File storage access sees System settings › System › File storage and its storages, but without File storage · Check the check action is not offered and a direct check is refused. Holding Check as well runs a storage check and shows its result. A member without File storage access does not see the page, and its API answers 403.",
    "permission": true
  }
]
```
