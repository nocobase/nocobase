---
function: Application deployment builds
---

```json
[
  {
    "key": "app-build.local-workspace",
    "title": "A developer deploys a local Default app after editing a workspace plugin",
    "expected": "The deployed app shows the updated client and returns the updated server response from the same checkout."
  },
  {
    "key": "app-build.nested-workspace",
    "title": "A developer deploys a dev-local application with its own packages/* plugin",
    "expected": "The production build succeeds and the deployed application opens the local plugin page alongside the framework features from the enclosing repository."
  },
  {
    "key": "app-build.linked-plugin",
    "title": "A developer packages an unpublished plugin linked to the local Default app",
    "expected": "The deployment includes the linked plugin's compiled server files and loads the plugin without a registry release."
  },
  {
    "key": "app-build.portable-archive",
    "title": "An operator runs the local Default app archive outside the repository",
    "expected": "The extracted app starts with its runtime overrides and patches intact and requires no paths back to the developer's checkout."
  },
  {
    "key": "app-build.reject-unsafe-archive",
    "title": "An operator installs a release containing an unsafe path or unsupported entry type after a valid manifest",
    "expected": "The installer rejects the archive before upload or extraction and the active release stays unchanged."
  },
  {
    "key": "app-build.compressible-prefix",
    "title": "An operator installs a valid release with a highly compressible first file",
    "expected": "The same release installs with or without pigz when the full archive stays within the 1,000-fold expansion limit."
  },
  {
    "key": "app-build.reject-excessive-expansion",
    "title": "An operator installs a release whose trailing padding expands the archive beyond 1,000 times its compressed size",
    "expected": "The installer rejects the entire release before upload and the active release stays unchanged."
  },
  {
    "key": "app-build.cancel-stalled-extraction",
    "title": "An operator cancels a deployment while the extraction worker is unresponsive",
    "expected": "Cancellation stops all archive writes before the host releases the staging directory for cleanup."
  },
  {
    "key": "app-build.remote-manifest",
    "title": "An operator checks a release with conflicting manifests before remote installation",
    "expected": "Remote installation stops before uploading the archive to the target server."
  },
  {
    "key": "app-build.libc",
    "title": "An operator installs a Linux release built for a different C library",
    "expected": "The installer identifies the incompatible build before the active release changes."
  },
  {
    "key": "app-build.external-override",
    "title": "An operator upgrades an application that selects an external database through the environment",
    "expected": "The upgrade requires confirmation of an external backup even when the configuration file names SQLite."
  },
  {
    "key": "app-build.sqlite-override",
    "title": "An operator restores an upgrade backup with competing SQLite file settings",
    "expected": "The restored records appear in the same file the application opened, with DB_DATABASE taking precedence over database, then DB_FILENAME and finally filename. Other files stay untouched."
  }
]
```
