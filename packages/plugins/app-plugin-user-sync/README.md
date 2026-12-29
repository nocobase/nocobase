# @nocobase/app-plugin-user-sync

Sync users and departments from external sources

## Generated capabilities

- `database`
- `server.service-providers`
- `server.routes`
- `server.locales`
- `client.routes`
- `client.components`
- `client.service-providers`
- `client.locales`
- `skills`

Implement only the public behavior this plugin owns. Keep declarations, exports, dependencies, tests, README, and Plugin Skills aligned when capabilities change. Every concrete Server Route must own and test its authentication and authorization boundary.

## Adding UI components

Run shadcn from this plugin's directory. `components.json`, the generation stylesheet and tooling are included for every plugin with client code.

```bash
pnpm exec shadcn add @nocobase/permission-editor --dry-run
pnpm exec shadcn add @nocobase/permission-editor
```

Keep the generated `#components/*` imports: `package.json#imports` resolves development sources, and `publishConfig.imports` binds every published condition to `dist/client`. No TypeScript paths or host Vite alias is required. Review added client value dependencies and declare them as peers, keep exported types explicit for declarations, and run this plugin's checks before rendering it in the consuming application.

## Verification

```bash
pnpm --filter @nocobase/app-plugin-user-sync lint
pnpm --filter @nocobase/app-plugin-user-sync typecheck
pnpm --filter @nocobase/app-plugin-user-sync test
pnpm --filter @nocobase/app-plugin-user-sync build
```
