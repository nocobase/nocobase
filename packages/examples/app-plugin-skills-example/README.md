# @nocobase/app-plugin-skills-example

A small, real plugin that demonstrates how Plugin Skills describe App-facing
capabilities to an App Agent.

## Public surfaces

- `AppNotice` component:
  `@nocobase/app-plugin-skills-example/client/components/app-notice`
- Server ServiceToken:
  `@nocobase/app-plugin-skills-example/server/tokens`
- Authenticated API: `GET /api/skillsExample/notice`, answering `{ data: { title, description, tone } }` and declared for the application's API document at `/api/swagger/docs` as `skillsExampleGetNotice` under the `SkillsExample` tag, with its response schema in `server/routes/schemas.ts`

The component is a direct package export, not a Client plugin contribution.
The Server definition registers the Notice Service and API Route. The Route
requires an authenticated session and intentionally has no additional business
permission because its fixed example response is non-sensitive.

The App-facing integration contract is in
`skills/nocobase-app-plugin-skills-example/SKILL.md`. Registration synchronizes
that package-owned Skill into the target App's `.agents/skills/` directory.

## Skills the plugin ships into the application's library

`ai/skills/` holds three skills agents use at work: `lead-follow-up`, `approval-review` and `form-capture`. `SkillsExampleProvider.boot()` declares them with `agents.skills.declareShipped()` when the Agents plugin is registered, and Settings › AI › Skills then lists them as **App-provided**. They are unrelated to `skills/`, which holds the Plugin Skill for developers.

To see an update, change a `SKILL.md` under `ai/skills/` and restart the application: a skill nobody edited takes the new content, an edited one shows **New version available**. The build copies `ai/` into `dist/`, since the server reads it beside its compiled code. The [Agents plugin guide](https://github.com/nocobase/nocobase/blob/v3/packages/plugins/app-plugin-agents/docs/shipped-skills.md) describes the rules and how to replace start-up code that writes skills itself.

## Verification

```bash
pnpm --filter @nocobase/app-plugin-skills-example check
pnpm nocobase plugin inspect skills-example --workspace-root . --app app-template-default --json
```
