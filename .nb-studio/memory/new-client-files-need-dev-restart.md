---
name: New plugin client files need a dev server restart for their Tailwind classes
description: The Default template's running dev server does not generate utilities first used in a newly added plugin client file, such as sm:hidden; restart pnpm dev before checking the layout.
type: feedback
modified: 2026-12-14
---

While `pnpm dev` ran, a new file under `packages/plugins/app-plugin-config/client/pages/config/` used `sm:hidden`; the browser kept the element visible at 1440px because the class was never generated. Edits to existing files hot-reload as usual.

**Why:** `packages/templates/app-template-default/tailwind.config.mjs` resolves the plugin source directories once when the dev server starts, and the running server did not pick up utilities that only the new file used.

**How to apply:** After adding a client file that introduces new utility classes, restart the dev server (stop it by its PID or port, never by name) before taking layout screenshots or judging responsive behavior.
