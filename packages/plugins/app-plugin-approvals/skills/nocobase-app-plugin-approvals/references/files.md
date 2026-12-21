# The files of an approval

Each approval version is a directory of text files. `approvals check` validates every file against its schema and the rules below and reports each problem with its file, line and JSON path; trust it over this summary.

```
approval.json        name, icon, category, document title, optional refKey, summary fields
model.json           form fields, types, validation and display hints
flow.json            the steps: nodes, branches, who handles them, what they may do
permissions.json     field × column → hide / read / edit / req
locales/<lang>.json  texts: node.<key>, field.<name>, option.<name>.<value>, help.<name>…
hooks/<moment>.ts, lib/*.ts   optional structured event declarations and implementations
```

Keep Markdown notes at the package root or under `docs/` and supporting assets under `assets/`. Directory checks read text files only. A root image such as `diagram.png` is also ignored when supplied directly. Additional definition files and extension directories require a registered handler. If one is missing, `FEATURE_UNAVAILABLE` identifies the file at line 1, column 1 with an empty JSON Pointer.

> Note: `notifications.json`, custom step pages (`steps/<key>.tsx`), `components/ui/*.tsx`, and commercial `flow.json` options such as `onEmpty: "admin"` require the commercial extension (see its companion Skill).

To try the purchase example, copy the first JSON block under each of `approval.json`, `model.json`, `flow.json` and `permissions.json` into `approvals/purchase/`. Add the locale and environment files below. Replace the example role keys (`staff`, `managers`, `finance`) with keys from `pnpm nocobase approvals options --json` before delivery. Online checks warn about unknown roles.

## approval.json

```json
{
  "name": "approval.name",
  "icon": "receipt",
  "category": "Finance",
  "refKey": "purchases:{{orderNo}}",
  "title": "{{applicant.nickname}}: {{reason}}",
  "summary": ["amount", "reason"]
}
```

`name` is required. `name` and `category` are a locale key or literal text. `icon` is a lucide icon name. `refKey` optionally links a document to a business record. `summary` lists the form fields a document card shows, at most three; `approvals check` warns about more (`SUMMARY_TOO_MANY`), and the schema refuses more than six.

For `title`, `localizedTitles` and `refKey`, each `{{field}}` must be visible at `start`, `resubmit` and every approval, handling and CC node. The example grants this access to `reason` and `orderNo` in `permissions.json`. If a field must stay private, omit it from the template. Only titles accept `{{applicant.nickname}}`, the sole supported applicant placeholder.

Use `"startFormOrder": ["reason", "amount"]` to show those top-level fields first on the generated start and resubmit forms. Other visible fields follow in model order. Field access still comes from the current column of `permissions.json`.

## model.json

The model is an object with an ordered `fields` array. Each field declares `name` and its storage `type`. Use `interface` for the field type and `ui` for presentation. Keep titles, help and option labels in `field.<path>`, `help.<path>` and `option.<path>.<value>`. The package checker validates fields offline and generates the `Values` type for hooks.

```json
{
  "fields": [
    { "name": "reason", "type": "string" },
    { "name": "amount", "type": "decimal" },
    { "name": "orderNo", "type": "string" }
  ]
}
```

### Defaults and validation

Set `nullable: false` when the value must exist even on a saved draft. A required top-level field needs either a valid `defaultValue` or `edit` or `req` access at start. Use a `req` cell in `permissions.json` when the value is required only at a particular step. A server-filled `readOnly` field must allow an empty value.

| Requested value            | Field definition                                                                   | Value on the document                                                                      |
| -------------------------- | ---------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| Today's date               | `"type": "date", "defaultValue": "{{today}}"`                                      | Calendar date in the actor's time zone                                                     |
| Current time               | `"type": "time", "defaultValue": "{{now}}"`                                        | Local time. Use `datetime` for local date and time, or `datetimeTz` for a UTC ISO instant. |
| Current person             | `"type": "belongsTo", "target": "users", "defaultValue": "{{actor.id}}"`           | The acting person's reference. A to-many people field gets a list.                         |
| Amount in a fixed currency | `"type": "decimal", "interface": "money", "scale": 2, "ui": { "currency": "USD" }` | A decimal string such as `"1234.50"`. Flow conditions and hooks receive a number.          |
| Percentage                 | `"type": "decimal", "interface": "percent"`                                        | A number from 0 to 1. Use `0.25` for 25%.                                                  |

For date, time and timezone-free `datetime` defaults, both form prefill and server-side initialization use the IANA time zone from the browser's `X-Timezone` header. A missing or invalid zone falls back to UTC. Both `datetimeTz` and `timestamp` preserve the instant in UTC.

In `validation`, use `minimum` and `maximum` for numbers, `minLength`, `maxLength` and `pattern` for text, and `minItems` and `maxItems` for multi-select or to-many fields. Use `type: "enum"` for single choice and `type: "json"` with `interface: "multiSelect"` for multiple choices. Both declare stable option values in `values`. A fixed default must satisfy the field's type and constraints.

### Related records and subtables

Use `hasOne` with `fields` for a new single record and `belongsTo` with `target` and one `targetKey` to select an existing business record. A business subtable can contain keyless new rows. Their snapshot columns accept input under the declared field rules, except for the target key and any parent key supplied by the filter. Imported fields record `source.collection` and `source.column`, plus `source.target` for relations. List the projected columns in `snapshot` with their names and storage types. The engine reads selected records on the main data source using the acting person's read permissions and the field filter.

A business relation can also define editable `fields`. Give each editable column a name distinct from the target key and snapshot columns. Set `from` to a declared snapshot column to initialize the editable value on new selections. The stored row contains the key, canonical snapshot and editable values as separate properties. In a write hook, use the saved key and original snapshot value in a conditional update before writing the editable value.

Group relation filters under `$and` or `$or`, with up to two nested group levels below the root. Each condition names one column and one operator. A missing referenced value makes that condition unable to match. Other branches of `$or` can still match, and `$in` can use the remaining resolved values. A filtered to-many selector can bring in all visible matches. When a referenced value changes, the server rechecks retained keys against the new filter and the actor's read access, even if the edit omits the relation field. A matching key keeps its saved snapshot. An unavailable row blocks the save and the error identifies its field path. See the [purchase receiving recipe](purchase.md).

### Attachments on approval forms

Use `target: "files"` with a to-one storage type for one attachment or a to-many storage type for an array of attachments. The default form renders a file picker for editable fields.

```json
{
  "fields": [
    { "name": "receipt", "type": "belongsTo", "target": "files" },
    { "name": "photos", "type": "hasMany", "target": "files" }
  ]
}
```

Add the corresponding rows to `permissions.json`. This example requires a receipt on initial submission, allows optional photos, and lets the applicant update either after a return. Replace `mgr` with the actual approval node key. Put the labels in each locale file, for example `"field.receipt": "Receipt"` and `"field.photos": "Supporting photos"`.

```json
{
  "fields": {
    "receipt": { "start": "req", "resubmit": "edit", "mgr": "read" },
    "photos": { "start": "edit", "resubmit": "edit", "mgr": "read" }
  }
}
```

Use `edit` for optional uploads and `req` to require at least one file at that step. A `read` field lists files without a picker. Use `hide` or omit the cell to hide the field in that column.

The application must register the file storage plugin (`@nocobase/app-plugin-file`) and configure a working default Drive disk (`drive.default`). If storage is unavailable, ask the application administrator to configure it.

The person filling out the form selects files from their device. The form uploads them on selection and shows their names when the upload finishes. Saving the document draft or submitting the form binds the uploads to the document. The application writes the file references (`fileId`, `filename`, `mimeType` and `size`) automatically. In the document detail, authorized readers can download the original files and preview supported images.

## flow.json

```json
{
  "start": {
    "initiators": [{ "type": "role", "params": { "roles": ["staff"] } }]
  },
  "settings": { "withdraw": "beforeFirstAction" },
  "nodes": [
    {
      "key": "mgr",
      "type": "approve",
      "name": "node.mgr",
      "assignee": { "type": "role", "params": { "roles": ["managers"] } }
    },
    {
      "key": "big",
      "type": "branch",
      "name": "node.big",
      "branches": [
        {
          "key": "over50k",
          "name": "br.big.over50k",
          "when": "values.amount > 50000",
          "nodes": [
            { "key": "cfo", "type": "approve", "assignee": { "type": "env" } }
          ]
        },
        { "key": "other", "else": true, "nodes": [] }
      ]
    },
    {
      "key": "fin",
      "type": "handle",
      "assignee": { "type": "role", "params": { "roles": ["finance"] } }
    },
    { "key": "cc", "type": "cc", "to": [{ "type": "applicant" }] }
  ]
}
```

- **Nodes** run in order. `key`: `^[a-z][a-z0-9_-]*$`, at most 64, unique in the whole tree, not `start`, `resubmit` or `end`; it is stable (it names the permissions column), so do not rename it. `name` is a locale key (`node.<key>`) or literal text.
- **`approve`** needs `assignee`. In Community, `mode` is `any` (one of them, the default) or `all` (all of them). Use `all` with `sequential: true` for sequential review (legacy `mode: "seq"`). Pro adds `vote` with at most one of `passCount` and `passPercentage`. **`handle`** needs `assignee`; `mode` `any` or `all`. **`branch`** needs at least 2 `branches`. **`cc`** needs `to`; it may go anywhere, also between steps or in a branch, and copies go out when the flow reaches it.
- Every initiator, assignee and CC recipient uses `type` and optional `params`. Use `{"type":"role","params":{"roles":["finance"]}}` for one or more roles (default scope `app`), `{"type":"users","params":{"userIds":["12"]}}` for fixed local IDs, or another installed users condition. Put environment-specific usernames in `env.json` and reference them with `{"type":"env"}`. The Pro plugin adds `{"type":"envScope"}` for `scopes.start` and `scopes.<key>` on start and work nodes.
- Keep `mode` on the node. Use only registered selection types.
- **Branches**: each has a `key` unique in its branch node, a `name`, and `when` (an expression) or `else: true`; exactly one `else`, last. A node itself never has `when`.
- **Expressions** (`when`): literals, form fields (`values.amount`), applicant fields (`applicant.<field>`), upstream results (`steps.<nodeKey>.outcome`: `approved`, `done`, or the selected branch key), `== != > >= < <=`, `and or not` (or `&& || !`), `in [..]`, arithmetic and parentheses. No function calls. An expression that fails (an empty field compared) counts as false.
- **`start.allUsers`**: new approvals set this to `true` to allow every active person to start. Set it to `false` to apply `start.initiators`. Existing definitions that omit it keep their restrictions.
- `start.initiators` takes one or more users conditions or environment placeholders. Anyone matching one may start it. `start.draft` defaults to true.
- A CC node's `to` accepts users conditions, `env` and `applicant`.
- **`settings`**: `withdraw` `beforeFirstAction` (default) / `beforeEnd` / `never`; `onApplicant` `normal` (default) / `autoApprove` when the applicant handles a step. When a step resolves to no active assignees, Community fails fast with `NO_ASSIGNEE`. Community accepts `onEmpty: "fail"`. Pro adds `dedupe` and the `admin` and `autoApprove` empty policies.
- **`actions.extensions`** enables [registered actions](actions.md) per approval or handling node. Use the keys and supported node types from `approvals options`.
- **`actions`** on `approve` / `handle`: `approveNeedsComment` (false), `rejectNeedsComment` (true), `reject` (true, approve only), `doneNeedsComment` (false, handle only), `return` (Community supports `false` and all targets, including `["applicant"]`, `["previous"]` and `["visited"]`), and, with Pro only, `transfer` (true), `delegate` and `addSigner` (`false`, `"next"` or `"back"`).

## permissions.json

```json
{
  "fields": {
    "orderNo": {
      "start": "req",
      "resubmit": "edit",
      "mgr": "read",
      "cfo": "read",
      "fin": "read",
      "cc": "read"
    },
    "reason": {
      "start": "req",
      "resubmit": "edit",
      "mgr": "read",
      "cfo": "read",
      "fin": "read",
      "cc": "read"
    },
    "amount": {
      "start": "req",
      "resubmit": "edit",
      "mgr": "read",
      "cfo": "read",
      "fin": "edit",
      "cc": "read"
    }
  }
}
```

Each top-level field of the model maps columns to `hide`, `read`, `edit` or `req` (must be filled); a cell left out is `hide`. The columns are `start` (the start form), `resubmit` (after a return) and the key of every `approve`, `handle` and `cc` node; a `cc` column takes only `hide` and `read`. Every `approve` and `handle` node needs its column: when you add or rename a node, add its column.

## locales/&lt;lang&gt;.json

Write flat text keys in each supported language's file. Start with the application's `i18n.defaultLocale` (`en-US` by default). A name key used in `flow.json` must exist in the default language.

- `field.<name>` is the field label, for example `field.leaveType`.
- `option.<name>.<value>` labels an enum value, for example `option.leaveType.annual`.
- `help.<name>` is the guidance below an editable field, for example `help.leaveType`.
- `approval.name`, `node.<key>` and `br.<branch node>.<branch>` label the approval and its flow.

For the purchase example, save this as `locales/en-US.json` when English is the default locale.

```json
{
  "approval.name": "Purchase",
  "field.reason": "Reason",
  "field.amount": "Amount",
  "field.orderNo": "Order number",
  "node.mgr": "Manager",
  "node.big": "Purchase amount",
  "br.big.over50k": "Over 50,000",
  "node.cfo": "CFO",
  "node.fin": "Finance",
  "node.cc": "Copy"
}
```

## Check the purchase example

Save the CFO assignment as `env.json` for the default environment. For the Pro staging check, also save it as `env.staging.json`. Replace `cfo.test` with a test username from the target application.

```json
{
  "nodes": {
    "cfo": { "users": ["cfo.test"] }
  }
}
```

From the application root, run `pnpm nocobase approvals check approvals/purchase --offline --json`. With Approvals Pro installed and registered, run `pnpm nocobase approvals check approvals/purchase --env staging --json` to check the staging assignment without importing a version.

## hooks/<moment>.ts

Define each event in its own `hooks/<moment>.ts` file with a default export from `defineHook<Values, Moment>`. Use the same moment type in the filename and declaration, for example `hooks/beforeStart.ts`, `hooks/node.fin.beforeAct.ts`, or `hooks/afterEnd.ts`. Use the node key from flow.json in each node handler filename. A CC node supports afterEnter and afterLeave. Keep shared functions in `lib/*.ts`.

Hooks run inside the approval operation's transaction. `beforeStart` and `beforeAct` can reject an operation or return computed values for fields that the user cannot edit at that moment. Post hooks can write through business repositories. The file is compiled with the `lib/*.ts` it imports, type-checked against `Values` and `NodeKey` from `../approval-env`, and reported by `approvals check`. Writing `hooks/*.ts` or `lib/*.ts` requires `flows/manage`. Remove legacy `rules.ts` before enabling the version.

For work that should run once when the whole approval ends in rejection, use `hooks/afterEnd.ts` with `when: { outcome: ['rejected'] }`. A task return allows the flow to continue. For an action on the finance step, use `node.fin.afterAct` with `when: { action: ['return'] }`.

```ts
// hooks/afterEnd.ts
import { defineHook } from '@nocobase/app-plugin-approvals/hooks';
import type { Values } from '../approval-env';

export default defineHook<Values, 'afterEnd'>({
  id: 'mark-order',
  title: 'hook.order.title',
  description: 'hook.order.description',
  kind: 'write',
  when: { outcome: ['approved'] },
  async run(ctx) {
    if (ctx.document.refKey) {
      await ctx.db.repository('orders').updateMany({
        filter: { id: ctx.document.refKey },
        values: { status: 'approved' },
      });
    }
  },
});
```

Give each event a stable package-wide ID and a localized business summary. Read runtime inputs from `ctx`. Sequence business operations with `await` inside the one handler. The engine waits for it within the approval transaction. Before hooks can reject or return computed values for fields the user cannot edit. Post hooks can use allowlisted business writes. On afterLeave and afterEnd, filter by outcome. On beforeAct and afterAct, filter by action.

A handler runs at its declared moment whenever its conditions match. Users can review event source under Flow design → Events. Source changes use the version API and require `flows/manage`. Check with `approvals check` after changing the package.

## The version's people

In development, both editions allow assigning people on unfrozen versions. Run `approvals versions env set <key> <no> --file <f>` with `{ "revision": <version revision>, "start": { "users": [<user id>] }, "nodes": { "<node key>": { "users": [<user id>, …] } } }`. `users` lists ids from `approvals people`; `null` clears a field; fields not given stay. A required field left empty shows as missing people in `approvals check` and the designer, and the person fills it in before enabling the version.

### Business data

Use `approvals data options --json` to discover connections, tables and scalar fields. Hooks run as privileged application code. The holder of `flows/manage`, or an Agent acting for them, can write hooks with system-level database privileges that read and write any table except the approval tables themselves, so grant `flows/manage` only to system administrators. Use literal names where possible so the review before enabling a version can compare operations with the current version. A star represents a dynamic target. Verify actual writes in the audit log. Specify filters and insert all required values explicitly, including applicant and document IDs.

Use `ctx.db.repository('leaveBalances')` with `findOne({ filter })` or `findMany({ filter, limit })`, plus `count` and `exists`. Post hooks can call `createOne({ values })`, `updateMany({ filter, values })`, `upsertOne({ filter, create, update })` and `deleteMany({ filter })`. Use `{ increment: days }` or `{ decrement: days }` for atomic changes. Specify a filter for every bulk write. A match above 200 rows fails the operation.

When a business write must commit or roll back with the approval, expose its table on the main connection and use `ctx.db.repository()`. External named connections (`ctx.db.connection('<name>')` and `.outbox(...)`) require the commercial extension.
