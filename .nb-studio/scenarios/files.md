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
    "key": "files.storage-disk-back",
    "title": "An administrator returns from a storage's details to the storage list",
    "expected": "The details show no back link above their title. On a desktop the File storage level of the page header's breadcrumb, and on a phone the back arrow in the page header, returns to the storage list. An address naming a storage that is not configured says so and offers Back to file storage."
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
    "expected": "Check storage in the disk's row menu, or Check disk in the header of its details, updates the disk's status; the details list the result of writing, reading and deleting a temporary file, with the reason of a failed step.",
    "permission": true
  },
  {
    "key": "files.check-all-disks",
    "title": "An administrator checks every storage disk at once",
    "expected": "Each storage row shows its own check result; a disk whose check fails or cannot run shows that on its own row, and the other rows still show their results. Without File storage · Check, neither Check all disks in the page header nor Check storage in the row menus is offered.",
    "permission": true
  },
  {
    "key": "files.storage-refresh-failed",
    "title": "An administrator refreshes File storage while the server cannot answer",
    "expected": "Refresh is the last icon button in the page header, with a \"Refresh\" tooltip on hover and keyboard focus, to the right of Check all disks, which is offered only on the Storage tab; while the refresh runs its icon spins and further presses do nothing. When it fails, the storages and features loaded before stay on the page with a message saying the refresh failed and the last loaded data is shown, and Refresh can be pressed again."
  },
  {
    "key": "files.storage-copy-config",
    "title": "An administrator copies the configuration example of a storage",
    "expected": "How to change in the storage's details opens a complete config.yml entry with its driver and visibility, and Copy confirms that the example was copied."
  },
  {
    "key": "file-storage.view-vs-check",
    "title": "File storage opens read-only unless the role may check a storage",
    "expected": "A member with page access and Read sees disks but no check control. A read-only key cannot run checks. A key with Check alone can run a disk check without opening the page or listing storage.",
    "permission": true
  },
  {
    "key": "files.storage-load-failed",
    "title": "An administrator opens File storage while the disks cannot be loaded",
    "expected": "The page says the storage could not be loaded and offers Retry, without a zero count or the text for no disks. Retry keeps the message until the disks appear."
  }
]
```
