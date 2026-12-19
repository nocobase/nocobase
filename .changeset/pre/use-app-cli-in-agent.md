---
'@nocobase/app-cli-distribution': minor
'@nocobase/app-client': minor
'@nocobase/app-plugin-agents': minor
'@nocobase/app-skills': patch
'@nocobase/app-template-default': minor
'@nocobase/create-app': minor
---

Add branded application CLI onboarding ("Use <App> in agent") for external coding agents through `@nocobase/app-plugin-agents`: support fallback distribution directories in `@nocobase/app-cli-distribution`, add a `userMenuItems` extension point in `@nocobase/app-client`, register the `agents.cli/use` permission, `GET /api/agents/cli/info` route, automatic universal CLI build hook (`afterServerBuild`) with layered `storage/runners/dist` -> `dist/runners` lookup and default `@nocobase/agent-runner` npm pin, account-menu onboarding dialog (agent prompt, manual setup, API key env vars, token regeneration, and admin empty-state guidance), single-source `nocobase.cli` branding and default bundled CLI Skill in `@nocobase/app-template-default`, conflict-free brand derivation in `@nocobase/create-app`, and updated application CLI guidance in `@nocobase/app-skills`.
