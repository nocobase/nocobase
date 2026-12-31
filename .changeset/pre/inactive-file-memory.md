---
'@nocobase/app-host': patch
---

Count reclaimable inactive file cache when checking Linux container memory for application starts.

Export `sampleNodeMemory()` from `@nocobase/app-host/management` so node monitors can use the same reading as Host admission. It returns `totalBytes` (physical memory capped by any effective limit) and `availableBytes` (available memory before Host reserves and startup budgets).
