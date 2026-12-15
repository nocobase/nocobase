---
name: Build preview archives from the Default template, not local/default
description: pnpm build --tar in local/default installs the published plugins into dist, so a preview misses this checkout's server changes; build in packages/templates/app-template-default.
type: feedback
modified: 2026-12-15
---

`local/default` (from `pnpm dev:default`) links plugins through `link:` overrides, so its `pnpm build --tar` bundles the checkout's client code but `dist/` installs each plugin's server from the registry by version. A preview built that way served the new composer UI against the old `GET /api/agents/chatAgents`. The template's `workspace:*` dependencies are vendored into `dist/` instead.

**Why:** a preview of an agents plugin change showed the client change while the server field it relied on was missing, found only by reading the preview's API answer.

**How to apply:** for an Agent-build preview, run `pnpm build --tar` in `packages/templates/app-template-default` and deploy `storage/exports/dist.tar.gz` from there; check that `dist/node_modules/<plugin>/dist/server` holds the changed code before deploying.
