---
'@nocobase/app-plugin-agents': patch
---

When the application server cannot reach a model service being added, say so and what to check instead of marking the API key as wrong. Listing models and checking a connection now answer an optional `reason`, `auth` or `network`, with a failure.
