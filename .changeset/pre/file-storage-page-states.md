---
'@nocobase/app-plugin-file': patch
---

The File storage settings page no longer overflows its card between 768px and 1200px: the disk, feature and setting tables size their columns to the card and stack their rows when it is too narrow, and long bucket names, paths and endpoints wrap. Phone layouts no longer draw a double border above the first row.

The page has a Refresh button. A failed refresh keeps the storages and features already loaded and says whether the session expired, access was withdrawn or the server could not answer. Each disk row has its own Check button beside the disk's name link, and Check all disks checks every disk at once; a disk whose check cannot run shows that on its own row. Both appear only to people allowed to check. Screen readers announce each check's disk and result, and a summary once Check all disks finishes. A check answered while a refresh is still loading keeps its result. A configuration with no disk shows how to add one.

A disk's details open without first showing the list's header, offer a link back to the list, and keep a check's running or failed state to the disk it was started on. An empty `?disk=` shows the list. Download links show where their own setting comes from, and an OSS disk shows its custom domain, as an S3 disk shows its endpoint. When a check cannot delete its temporary file, the step names the file left behind. The `config.yml` example is complete for each driver, including `driver` and `visibility`, its comments follow the interface language, and a Copy button copies it.

Check times never read as in the future and say "just now" for a check under a minute old. Sizes use the units of the interface language, lists of problems are joined the way that language joins them, and file counts take singular and plural forms. Tabs follow the keyboard's arrow keys and name the panel they control, and each check step's icon is announced in the interface language. Several mistranslations in the German, French, Spanish and Brazilian Portuguese file messages are corrected.

`@nocobase/app-plugin-file/client/page-kit` adds `FileStorageRefreshButton` and optional props: `check` on `FileStorageOverview` enables the row and Check all disks actions, `reloadError` on both views shows a failed refresh, and `onReload` and `reloading` on `FileStorageDiskDetail` show its Refresh button. Pages copied from earlier versions keep working unchanged.
