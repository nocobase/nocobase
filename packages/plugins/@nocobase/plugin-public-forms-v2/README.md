# Public forms

Use `@nocobase/plugin-public-forms-v2` to collect submissions from visitors without a NocoBase account. The form uses the client-v2 designer in both the classic and v2 interfaces. Submissions go directly to the selected collection.

## Enable the plugin

In Plugin Manager, enable **Public forms** (`public-forms-v2`). From the command line, run `yarn pm enable @nocobase/plugin-public-forms-v2`. Roles with access to **Settings → Public forms** can manage all forms in this plugin. The list shows 50 forms per page by default. The available sizes are 5, 10, 20, 50, 100 and 200.

## Existing installations

- **Public forms (deprecated)** (`public-forms`) remains available to installations where it is already enabled. Keep it enabled to maintain existing forms and serve their `/public-forms/:name` links. The two plugins have separate settings, permissions and storage. Enabling V2 leaves these forms in place. To move a form, recreate it in V2, publish it and distribute its new link.
- The earlier standalone `secure-forms` plugin used a different package name. Its visitor links redirect to `/public-forms-v2/:name` and require matching form keys. For compatible installations using PostgreSQL without a table prefix, back up the database, disable `secure-forms`, and run the [one-time migration](./src/server/migrations/20261231232800-public-forms-v2.postgres.sql) before enabling V2 for the first time. The script stops if the target tables already exist. Skip it for new installations and for `public-forms`.

## Set up a form

Select a collection and open **Configure**. Use **Fields** and **Actions** to add controls and a submit button. Open the toolbar of a block, field or button to adjust its settings. Review what visitors will see, publish the form, enable it and copy its link.

The default success message and **Fill in another one** button follow the visitor's preferred supported language. A custom success message is shown as written.

The form and the success message omit **Save as template**. Fields in **Display only** mode cannot open record details. Attachment fields appear disabled in **Fields**. Existing attachment fields still work. Once removed, they cannot be added back from this menu.

New relation fields default to **Dropdown select** whenever visitors can choose existing records. **Quick create** is unavailable. You can switch a tree relation to a cascader. Existing fields keep their configured components. Has-one and has-many dropdowns offer only unlinked records. Each selected record belongs to the submission once it is saved. Confirm this behavior when publishing.

Use a sub-form, a list of sub-forms or a sub-table to create related records. Relations that only allow new records use these components directly. The default limit is 20 rows and the maximum is 100. There is one level, without files, linkage rules or default values inside.

The plugin adds options and file limits for visitors ("Public form settings" of a field), publishing with a summary of what becomes public and what has changed, password and rate limits, and sharing. Settings that cannot be public safely, such as JavaScript, event flows, quick create or variables of the current user, are listed when you publish and have to be fixed first.

The server applies published fixed values to supported read-only fields. Editable defaults and linkage rules run in the browser. Use collection defaults or a workflow to enforce values on the server. Bind workflows in the submit button settings.

## How it works

Visitors see the same client-v2 field components, running in a scope of their own: the collections they know contain published fields only, and their requests are mapped to the endpoints below.

Visitors can use the dedicated endpoints `publicFormsV2Access:locale|open|unlock|options|upload|submit`. Their session is useless anywhere else. The server handles every request by the published version of the form and ignores everything that is not part of it. Relations that are selected accept keys of existing records inside the configured scope only. Sub-forms and sub-tables only create records: keys and foreign keys in a submission are ignored, so they cannot change or link existing records, and everything is written in one transaction. Records chosen for a has-one or has-many relation are locked and checked again: one that has been linked in the meantime is left alone and nothing is written. Files are identified by content and can be submitted once, by the session that uploaded them. A form closes itself when a published field no longer matches the collection.

## Configuration

`PUBLIC_FORMS_V2_TRUSTED_PROXIES` lists the proxies whose `X-Forwarded-For` header is believed, for example `10.0.0.0/8,192.168.1.10`. Loopback is always trusted. Behind a proxy that is not listed, all visitors share one limit. Limits per IP address are skipped when no address can be determined; the settings say so.

Limits are counted in memory by default, separately for every process. Use a shared cache such as Redis to share them.
