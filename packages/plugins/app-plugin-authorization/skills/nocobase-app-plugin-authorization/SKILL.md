---
name: nocobase-app-plugin-authorization
description: Design, implement and verify NocoBase 3 page and action permissions, roles, record access, API key and Agent boundaries, permission editors and diagnostics. Use when access differs by user, job, credential or record.
metadata:
  short-description: Design and develop business authorization
  domain-owner: '@nocobase/app-plugin-authorization'
---

# Authorization development

Read the App's `AGENTS.md`, plugin registrations and authorization configuration. Start with a matrix of actor, entry page, operation, endpoint, allowed rows, fields, relations and who administers access. Check the actual behavior of existing operations. If only recipients or existing scopes change, use authorized administration services. New actions, resolver logic or enforcement require code. Keep application features in their App and reusable capabilities in the owning plugin.

## Implementation path

1. Define stable `pageAccess(pageId)` and `actionAccess(resourceId, action)` constants in `shared/access.ts` using `@nocobase/authorization/core`. Pages govern human browser entry. Actions govern operations for people, keys and Agents.
2. Resolve `authorizationToken` from `@nocobase/app-plugin-authorization/server` in provider boot. Register each operation once with `authz.resources.define`. Choose its surface, table bindings and human-only restrictions independently. Use [resource declarations](references/fluent-registration.md) and [client routes and editors](references/client-development.md).
3. Authenticate, run `authz.guard(check)` before validation and apply the [request policy](references/core-api.md) on every database operation. Keep administration, personal and business endpoints separate. See [runtime integration](references/runtime-api.md) and [Repository routes](references/repository-routes.md).
4. Prepare [editable grants and seeds](references/code-and-seeds.md), [optional rules](references/optional-capabilities.md) and [assignments and extensions](references/subjects-and-administration.md). Unless only the model was requested, deliver configuration for the agreed jobs. Ask about missing access decisions and recipients. Preserve unrelated administrator changes.
5. Run `pnpm nocobase authorization check` from the App root and exercise the [worked scenarios](references/business-module.md). Report configured versus merely prepared grants, actual allow and deny results, and any missing capability.

For an existing App moving to unified authorization, read `nocobase-app-upgrade` → `references/authorization-upgrade.md` before applying database changes. When taking over a page or endpoint, inspect `pnpm nocobase plugin eject authorization --list`, preserve the original gate and run `pnpm nocobase plugin eject --check`.
