# Runtime integration

Register the client and server plugins after Authentication in their respective composition roots. Inspect `server/config/authorization.ts`, registered rule plugins, database setup and migrations. Resolve the existing `authorizationToken` in a provider or route factory. Reuse the application instance.

## Match the entry point to its caller

| Entry                      | Enforce                                                                                                                                                   |
| -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Public protocol or webhook | Explicit public contract, signature or one-time capability, no ambient identity                                                                           |
| Self-service `/api/me/*`   | `auth.required()` and ownership from the authenticated user ID. Add session and action checks for sensitive or policy-controlled changes.                 |
| Settings                   | Dedicated resource on `surface: 'settings'`, dedicated schemas and guarded handlers. Accept scoped credentials and mark harmful actions with `risk`.      |
| Business API               | Authenticate and guard the action. Apply [record policies](core-api.md) and return the smallest permitted projection.                                     |
| Generated CRUD             | Map each exposed operation through [Repository authorization](repository-routes.md). Keep system tables private.                                          |
| Portal                     | Verify enabled state, container access, action and rows. See [extension surfaces](subjects-and-administration.md).                                        |
| Job or queue               | Separate trusted system maintenance from delegated work. Resolve the current actor and memberships at execution and apply `authz.for(identity)` policies. |

## Credentials and Agents

Opt eligible routes into scoped credentials with `auth.required({ scopedKeys: true })`. Mark harmful actions `risk: 'sensitive'` or `risk: 'high'`: a key or Agent takes either when it was ticked for it. A Same as me key takes both as its owner does; an Agent that follows its person never takes a `high` one. Only page access (`page:*`) uses `humanOnly`. Keep `requireSignInSession()` from `@nocobase/app-plugin-api-keys/server` for browser protocol steps and a person's own account settings. CLI browser sign-in uses a person's session. An external tool presenting a key is a key caller.

Personal keys inherit their holder's ceilings. A system key uses a service identity. For record picking, register `authz.credentials.objectSources.add` and scope lookup, search and count with `await authz.for(identity).policy(viewOrders)` for the supplied issuer identity. Return minimal labels and IDs. `keyScope.objects(id)` limits the selected records. On multiple tables declare `objectSlot` explicitly unless a unique collection matches the resource ID. An ambiguous binding with a picked-record limit must fail closed.

In-app Agents select from eligible server actions. Keep settings off by default and explicitly select sensitive reads only when required. The effective grant intersects the current caller, any invoking key and the Agent allowlist. Recompute row access for each conversation identity. Never cache a previous caller's policy or grant pages to a machine.

## Management HTTP API

Inspect the running App's authenticated `/api/swagger` document. `GET /api/authorization/permissions` returns the caller's snapshot. Opening Roles uses `pageAccess('settings.roles')`. The `/api/authorization/permissionSets` operations require a signed-in session and the corresponding `authorization.roles` action (`view`, `create`, `edit`, `delete` or `assign`).

Read the set before editing. `PATCH /api/authorization/permissionSets/:key` replaces the supplied fields, including the **entire** grants list if sent. Pass its opaque revision as `expectedRevision`. On `409 PERMISSION_SET_CONFLICT` preserve the draft and offer reload and reconciliation. Never retry a stale full replacement automatically. See [assignment services](core-api.md#permission-sets).
