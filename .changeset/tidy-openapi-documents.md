---
"@nocobase/app-cli": minor
"@nocobase/app-server": minor
"@nocobase/app-skills": patch
"@nocobase/app-template-default": patch
---

Check and export an application's OpenAPI document from the CLI using temporary SQLite databases and local queue, job and realtime backends. The Default template's check now validates application routes with the same rules used in the source repository.

When updating an existing Default application, syncing `nocobase openapi check` into `pnpm check` can surface issues in existing routes. If `tags` is missing, add the plugin name in PascalCase to the `tags` array in `describeRoute()`. Add a short `summary` and a stable `operationId` in `describeRoute()` where either is missing. Give each operation its own ID if two routes reuse one. For a business GET available to Agents, declare `runToken` in the route's security, accept scoped credentials, and map the CLI action to the route's permission. For a GET that stays closed to Agents, add a reason in `x-agent-read-opt-out` on that endpoint. Rerun `pnpm check` after the fixes.
