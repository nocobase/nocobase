---
'@nocobase/app-server': minor
---

Let a part of an application prepare before the running configuration changes. `config.beforeChange(listener)` calls the listener before an update is saved to the store or a reload is applied, and waits for it. When the listener throws, nothing is saved, the running configuration stays as it is, and the caller gets `CONFIG_CHANGE_REFUSED`. The listener may return a function, which is told what became of that change: `committed`, `rolledBack`, or `unknown` when the store failed in a way that leaves it open. The method is optional on `AppConfigAccessor`, and without a listener nothing changes.
