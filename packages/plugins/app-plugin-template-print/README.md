# @nocobase/app-plugin-template-print

Server plugins can inspect a DOCX template and render it to a Buffer with authorized business data. The Default application enables the server plugin. It provides no HTTP routes, UI, database tables or PDF converter. DOCX output works without LibreOffice.

Rendering depends on **carbone** under the [Carbone Community License](https://github.com/carboneio/carbone/blob/master/LICENSE.md). Keep this notice and license link in distributed applications. Do not expose a general document generation service to third parties.

## Use from a business plugin

Declare `@nocobase/app-plugin-template-print` as a peer dependency and use a development dependency for local tests. See the [usage guide](skills/nocobase-app-plugin-template-print/references/rendering.md) for the public exports, marker syntax, error locations and custom formatters. The [invoice example](../../examples/app-plugin-template-print-example/README.md) owns its template, record permissions, download and optional conversion.

Run `pnpm --filter @nocobase/app-plugin-template-print check` to validate the service. Run `pnpm nocobase skills sync --json` in an application to refresh its [Template Print Skill](skills/nocobase-app-plugin-template-print/SKILL.md).
