---
'@nocobase/app-cli': patch
'@nocobase/app-client': patch
'@nocobase/app-skills': patch
---

CLI plugins can add commands to another plugin's topic with `extendsTopic`. The CLI reports mismatched manifest and entry declarations and skips extensions with a warning when their target plugin is missing, keeping help and other commands available. Client plugins can use `parent` to add children to layout routes that declare both `componentLoader` and `children`.
