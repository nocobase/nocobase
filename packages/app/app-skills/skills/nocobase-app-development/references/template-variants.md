# Official application template variants

Use this reference only after inspecting the application. `package.json` identifies ancestry through `nocobase.templatePackage` and `nocobase.templateKind`; the direct dependencies, `client/plugins.ts`, `server/plugins.ts`, `cli/plugins.ts`, `server/config/index.ts`, and `database/` describe the current application. Those current files take precedence over the defaults recorded here, because generated applications are intended to be changed.

A template not listed here is still supported. Derive its capabilities from the same manifest, registration, configuration, and database files, then follow the common development rules in this Skill. Add a section here only when a template introduces a reusable framework convention that cannot be discovered from its source.

## Default

`@nocobase/app-template-default` is the clean application starting point. It begins with a localized homepage, registered Users and Roles and permissions settings modules, required permission initialization, no application-owned business routes or services, no example plugins, and no demo data. Its Users integration exposes Authorization Permission Sets as direct application roles. Keep the core settings contribution registered, and supply administration for capabilities actually used on every iteration; do not add settings for unused capabilities. Preserve this clean boundary when editing the template itself.
