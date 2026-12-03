---
"@nocobase/app-server": patch
---

Let a runtime module source keep its generated styles inside the element the host renders it in (`styleScope`): every rule is prefixed with `:where(<scope>)`, so a utility the source merely mentions, such as `hidden` in a comment, no longer hides elements of the application, such as its sidebar.
