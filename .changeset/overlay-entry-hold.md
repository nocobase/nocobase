---
'@nocobase/app-client': minor
---

Add `useOverlayEntryHold`, so an overlay that pushes its own history entry can keep it while it stays open. A phone's Back from another URL opened over the overlay, such as a record pushed as a query parameter over a sheet, now stops on the overlay instead of skipping it as an entry left behind.
