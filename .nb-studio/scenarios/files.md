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
    "expected": "File Storage lists the configured disks with the files stored on each, including files left on a disk that is no longer the default, and the use of the selected disk.",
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
    "key": "files.check-on-open",
    "title": "An administrator sees the health of new storage on opening File storage",
    "expected": "Every completely configured storage without an earlier result turns from Checking to its result without a press; an incomplete one is not checked, and Refresh repeats none of them, not even one whose check could not run. Without File storage · Check, storage stays Not checked.",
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
    "expected": "Refresh is the last icon button in the page header, with a \"Refresh\" tooltip on hover and keyboard focus, to the right of Check all disks and Add storage, which are offered only on the Storage tab; while the refresh runs its icon spins and further presses do nothing. When it fails, the storages and features loaded before stay on the page with a message saying the refresh failed and the last loaded data is shown, and Refresh can be pressed again."
  },
  {
    "key": "files.storage-copy-config",
    "title": "An administrator copies the configuration example of a storage that cannot be edited on the page",
    "expected": "How to change is offered only in the details of a storage that cannot be edited here, such as one opened by the application's code. It opens a complete config.yml entry with its driver and visibility, and Copy confirms that the example was copied."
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
  },
  {
    "key": "files.storage-add-local",
    "title": "An administrator adds a local disk",
    "expected": "Add storage shows that files are kept in storage/uploads followed by the typed name and asks for no path; after saving, the disk is listed at once with status OK, and nothing has to be restarted."
  },
  {
    "key": "files.storage-add-object",
    "title": "An administrator adds an object storage disk",
    "expected": "The form asks for the fields of the chosen type, with rarely needed ones under Advanced settings; after saving, the disk is listed with its bucket and region and status OK, and neither the page nor its responses show the secret key."
  },
  {
    "key": "files.storage-add-plugin-type",
    "title": "An administrator adds a disk of a storage type provided by a plugin",
    "expected": "The type is offered beside the built-in ones with its own fields, and the added disk is listed with the plugin's name for the type and status OK."
  },
  {
    "key": "files.storage-test-connection",
    "title": "An administrator tests a connection before saving a disk",
    "expected": "The dialog lists the result of writing, reading, linking and deleting a temporary file, and nothing is saved."
  },
  {
    "key": "files.storage-save-refused",
    "title": "An administrator saves a disk whose storage refuses the connection",
    "expected": "The dialog stays open with the failed step and its reason and keeps what was typed; the disk is not added, or keeps the settings it had."
  },
  {
    "key": "files.storage-edit",
    "title": "An administrator changes disk settings without changing the service address",
    "expected": "The type and the fields fixed at creation cannot be changed, a saved key reads as set, and after saving with the key left empty the disk still passes its check."
  },
  {
    "key": "files.storage-address",
    "title": "An administrator changes an S3 endpoint or OSS custom domain",
    "expected": "Adding, replacing, or clearing the address requires both access key fields before testing or saving. After the administrator re-enters them and saves, the disk shows the new settings and a successful check."
  },
  {
    "key": "files.storage-address-revert",
    "title": "An administrator reverts an unsaved storage address change",
    "expected": "Restoring the original address or discarding the edit and reopening the disk lets the administrator test the original connection with the saved keys."
  },
  {
    "key": "files.storage-visibility",
    "title": "An administrator changes a disk between private and public",
    "expected": "Choosing the other visibility at once asks for confirmation, saying that files already stored keep their permissions and what happens to old private files or old public links; Cancel keeps the visibility, and after confirming and saving the disk is listed with the new one. On the default disk the visibility is disabled and says that another storage must become the default first."
  },
  {
    "key": "files.storage-builtin-limit",
    "title": "An administrator raises the file size limit of the built-in local disk",
    "expected": "The disk carries a Built-in badge. Its Edit dialog opens with Advanced settings expanded, only the maximum size per file can be changed, and after saving the list shows the new limit and uploads up to it are accepted without a restart."
  },
  {
    "key": "files.storage-s3-credentials",
    "title": "An administrator switches an S3 disk between access keys and the server's IAM role",
    "expected": "With the IAM role chosen the form asks for no keys, and after saving the disk no longer has the keys it had; with access keys chosen again, both must be entered before it can be saved."
  },
  {
    "key": "files.storage-default",
    "title": "An administrator chooses another default disk",
    "expected": "The chosen private disk carries the Default badge and new uploads that follow the default are stored on it, while files uploaded before still open. A public disk, or one whose last check failed, cannot be chosen: the entry in its menu is disabled and says why on hover or keyboard focus, and so do the disk's details."
  },
  {
    "key": "files.storage-restore",
    "title": "An administrator restores the deployment settings of a disk changed on the page",
    "expected": "The disk shows the values of config.yml again. When that changes its visibility, the confirmation warns about the files already stored; the default disk cannot be restored to public, and the disabled entry says why. Restore deployment settings is offered only for a disk whose deployment settings were changed on the page."
  },
  {
    "key": "files.storage-delete",
    "title": "An administrator deletes a disk nothing uses",
    "expected": "The disk disappears from the list. A disk that is built in or comes from the deployment offers no Delete. For the default disk, one named by a setting or one that still holds files, Delete is disabled and says why on hover or keyboard focus, and so do the disk's details."
  },
  {
    "key": "files.storage-conflict",
    "title": "Two administrators change file storage at the same time",
    "expected": "The one who saves second is told that someone else changed the settings, keeps what they typed, and can save after checking the latest settings."
  },
  {
    "key": "files.storage-configure-grant",
    "title": "Changing file storage needs its own permission",
    "expected": "A member without File storage · Configure sees the disks but no Add storage and no way to edit, restore, delete or choose the default; with it, all of them are offered.",
    "permission": true
  }
]
```
