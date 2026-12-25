---
function: Application setup and operations
---

```json
[
  {
    "key": "application-tools.cli-action-choice",
    "title": "A caller finds commands they have permission to run",
    "expected": "The CLI offers the command only when the caller holds the primary action, every required action, and at least one listed alternative if any are specified. Otherwise, the manifest identifies the missing permission or alternatives.",
    "permission": true
  },
  {
    "key": "application-tools.agent-direct-action",
    "title": "An agent calls a business operation directly",
    "expected": "The operation succeeds with every required action and either listed alternative. An agent missing any required action, an agent with neither alternative, or a read-only consultation attempting a write receives a permission error.",
    "permission": true
  },
  {
    "key": "application-tools.cli-validation",
    "title": "A caller identifies the invalid field in a rejected command",
    "expected": "The application CLI, including commands with an operation key, and the built-in agent shell show the field path and description in the terminal. With --json, field errors appear in error.details.fieldViolations and suggestions contain only next steps."
  },
  {
    "key": "application-tools.configure",
    "title": "An app operator initializes and validates a new application configuration",
    "expected": "The configuration check confirms the selected database and application settings."
  },
  {
    "key": "application-tools.install",
    "title": "An app operator provisions a fresh application from a template",
    "expected": "The created application reaches its sign-in page after installation and startup.",
    "permission": true
  },
  {
    "key": "application-tools.build-start",
    "title": "An app operator starts a production build",
    "expected": "The deployed entry URL serves the application and an authorized user can sign in.",
    "permission": true
  },
  {
    "key": "application-tools.runtime-typecheck",
    "title": "An app developer checks a script with a plugin that uses TypeScript 6 in a production build",
    "expected": "The plugin accepts a valid script that uses built-in JavaScript globals such as Number and Promise."
  },
  {
    "key": "application-tools.upgrade",
    "title": "An app operator upgrades a previously generated application",
    "expected": "The upgraded application opens with its existing data and retained user customizations.",
    "permission": true
  },
  {
    "key": "application-tools.reject-deprecated-plugin",
    "title": "An operator avoids registering a retired plugin by mistake",
    "expected": "First registration and retries leave dependency declarations unchanged and suggest a replacement and the override flag. A later Skills sync adds no Skills from the rejected installation. Legacy approval and task center both point to @nocobase/app-plugin-approvals, and legacy organization and organization-pro both point to @nocobase/app-plugin-department."
  },
  {
    "key": "application-tools.allow-deprecated-plugin",
    "title": "An operator explicitly enables a retired plugin",
    "expected": "Registration with --allow-deprecated succeeds with a deprecation warning."
  },
  {
    "key": "application-tools.retain-deprecated-plugin",
    "title": "An operator maintains an existing legacy registration",
    "expected": "The plugin stays registered across repeat registration, upgrade and restart without an override."
  },
  {
    "key": "application-tools.register-plugin",
    "title": "An app operator registers a plugin",
    "expected": "The application reports the plugin registration and exposes the plugin's enabled feature after restart.",
    "permission": true
  },
  {
    "key": "application-tools.remove-plugin",
    "title": "开发者从应用目录外移除指定应用中不再使用的插件",
    "expected": "命令报告已移除该插件，指定应用的依赖和注册列表中不再包含它，其他插件保持注册。"
  },
  {
    "key": "application-tools.eject-auth-page",
    "title": "An app developer replaces an authentication or access settings page",
    "expected": "The original settings address displays the application's customized fields while loading the plugin's settings data.",
    "permission": true
  },
  {
    "key": "application-tools.validate-ejected-auth-form",
    "title": "An app developer enforces an application rule in a copied access form",
    "expected": "An invalid submission displays the application's validation message and leaves the saved data unchanged.",
    "permission": true
  },
  {
    "key": "application-tools.eject-auth-api",
    "title": "An app developer replaces an authentication or access endpoint",
    "expected": "The existing operation returns the application's edited response to an authorized caller.",
    "permission": true
  },
  {
    "key": "application-tools.api-document",
    "title": "An app developer opens the authenticated API documentation",
    "expected": "The document lists callable operations with their request and response schemas.",
    "permission": true
  },
  {
    "key": "application-tools.agent-read-access-check",
    "title": "An app developer verifies agent access for business reads",
    "expected": "The API check names each application-owned GET route missing both run token access and an opt-out on the endpoint itself, including hidden routes and routes under a prefix with a shared opt-out."
  },
  {
    "key": "application-tools.check-api-document",
    "title": "An app developer checks API declarations after changing routes",
    "expected": "The command reports incomplete and conflicting declarations with fixes and exits successfully after the fixes are applied."
  },
  {
    "key": "application-tools.export-api-document",
    "title": "An app developer exports the API document without starting a server",
    "expected": "The chosen output file contains the application's OpenAPI operations and schemas while the configured PostgreSQL and Redis services are unavailable."
  },
  {
    "key": "openapi.fix-run-action",
    "title": "An app developer identifies how to authorize agent runs for a read endpoint",
    "expected": "For a GET that accepts a run token and lacks a business action, the OpenAPI check uses an orders example to show how to declare the action, map it to the route's permission in the CLI action gate, and configure the agent with the action."
  },
  {
    "key": "openapi.check-without-startup-warnings",
    "title": "An app developer reads the OpenAPI check result",
    "expected": "The default command shows the check result without temporary application startup warnings."
  },
  {
    "key": "openapi.inspect-startup-logs",
    "title": "An app developer investigates temporary startup during an OpenAPI check",
    "expected": "An OpenAPI check run with verbose logging shows temporary application startup warnings on stderr."
  },
  {
    "key": "openapi.compare-export",
    "title": "A developer compares the exported OpenAPI document with the running application",
    "expected": "The exported JSON matches the running document, including its session cookie name, when both use the same configuration, backend port, base path, and schema."
  },
  {
    "key": "application-tools.lint-plugin-pages",
    "title": "An app developer checks a local plugin or portal for hand-written business UI",
    "expected": "Application and plugin lint identify hand-written record lists, colored status labels (including camel-case status fields) and forms with explicit submit controls or submission captions in English or Chinese. The findings name the components and examples to use. List filters with a new-record action, instant toggles with a delete action and translated hint panels pass these checks."
  },
  {
    "key": "application-tools.lint-empty-packages",
    "title": "An app developer verifies that lint found business pages in a workspace with local packages",
    "expected": "The application warns when there are packages but no business pages to check."
  },
  {
    "key": "application-tools.database-migrate",
    "title": "An app operator applies pending database migrations",
    "expected": "The application reports the migrations as applied and can read previously stored data."
  },
  {
    "key": "application-tools.internal-package",
    "title": "A developer creates a shared package in a Default application",
    "expected": "The generated package passes lint with the application\u2019s installed Oxlint tooling."
  },
  {
    "key": "application-tools.wal-error",
    "title": "An operator diagnoses a PostgreSQL backup failure during WAL lookup",
    "expected": "The backup reports the original database error when the WAL query aborts the transaction."
  }
]
```
