---
'@nocobase/app-client': minor
'@nocobase/app-template-default': patch
'@nocobase/app-plugin-approvals': patch
'@nocobase/app-skills': patch
---

A route group without a path of its own no longer matches its parent's address on its own, so a heading group in a page's sidebar no longer leaves the page blank. Routes can declare `defaultChild` to open one of their pages in place of their own address, replacing it so Back skips it; start-up rejects a target that is not a descendant page with a static path. Opening the approval center at `/approvals` now shows Waiting for me at `/approvals/pending` instead of an empty page.
