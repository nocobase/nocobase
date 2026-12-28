---
'@nocobase/app-plugin-approvals': patch
---

Times and dates in approval flows, items, approval pages, printouts and notification texts now follow the interface language, such as `Dec 23, 08:49 AM` in English, instead of a fixed `12-23 08:49`. A title cut short in the items list shows in full on hover. `formatTime` from `@nocobase/app-plugin-approvals/definition` takes the locale as its second argument, before `now`, and `formatShownValue` takes it as an optional last argument.
