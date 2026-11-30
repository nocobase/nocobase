---
name: Bind development servers to localhost on shared runner machines
description: pnpm dev binds the server and Vite to 0.0.0.0 by default; on a runner machine with a public address it was probed through Vite within minutes, so bind to 127.0.0.1
type: feedback
modified: 2026-11-29
---

Start a template application for local checks with `APP_SERVER_HOST=127.0.0.1 APP_VITE_DEV_HOST=127.0.0.1 pnpm dev`, then confirm with `ss -ltnp` that the server port and Vite's port listen on 127.0.0.1 only.

**Why:** The dev script (`packages/app/app-cli/src/tools/scripts/dev/index.mjs`) defaults both hosts to `0.0.0.0`. On a Studio runner machine, two minutes after start, a request from outside reached Vite's `__vite-browser-external` module with a crafted `import.meta.glob` option, and Vite ran the attacker's code in the dev process (it returned the platform and Node version). The process was stopped and the incident reported on the task.

**How to apply:** Never leave a development server on `0.0.0.0` on a runner machine, even briefly. Playwright and local scripts reach `127.0.0.1` the same way.
