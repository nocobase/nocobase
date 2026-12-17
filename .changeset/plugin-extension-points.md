---
'@nocobase/app-cli': patch
'@nocobase/app-client': patch
---

Support `extendsTopic` on CLI plugins to contribute subcommands under another plugin's topic, and allow client routes to attach children via `parent` to layout routes that declare both `componentLoader` and `children`.
