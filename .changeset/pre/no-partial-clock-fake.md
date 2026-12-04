---
'@nocobase/dev-config': minor
---

Refuse partial clock fakes in test files. The new `nocobase/no-partial-clock-fake` rule, in both the Oxlint and the ESLint presets, reports `vi.spyOn(Date, 'now')`, assigning `Date.now`, and replacing the global `Date` by assignment, `vi.stubGlobal('Date', …)` or `Object.defineProperty()`. Code under test that reads the other clock keeps the real time, so such a test starts failing on its own once real time passes an expiry computed from the fake one. Fake the whole clock with `vi.useFakeTimers({ toFake: ['Date'] })` and `vi.setSystemTime()`, and call `vi.useRealTimers()` in `afterEach`.
