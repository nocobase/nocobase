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
    "key": "app-build.linked-plugin",
    "title": "A developer packages an unpublished plugin linked to the local Default app",
    "expected": "The deployment includes the linked plugin's compiled server files and loads the plugin without a registry release."
  },
  {
    "key": "app-build.portable-archive",
    "title": "An operator runs the local Default app archive outside the repository",
    "expected": "The extracted app starts with its runtime overrides and patches intact and requires no paths back to the developer's checkout."
  }
]
```
