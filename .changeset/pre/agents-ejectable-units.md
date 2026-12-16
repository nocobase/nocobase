---
'@nocobase/app-plugin-agents': minor
---

Let applications eject and customize the Agents pages and API endpoints, and ship their source in the plugin package.

Update any application overrides or exclusions that use `runtimes-connect`, `skills-new`, or `skills-detail` to use `runtimesConnect`, `skillsNew`, or `skillsDetail`, respectively.

Tests that mounted the Agents route factories can import the production `routes` array from `@nocobase/app-plugin-agents/testing` and call each contribution’s `createRouter(app)` in mounting order.
