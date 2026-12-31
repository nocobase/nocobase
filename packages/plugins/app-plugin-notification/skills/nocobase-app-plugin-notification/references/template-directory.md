# Register a business template

Import `notificationServiceToken` from `@nocobase/notification` on the server. Resolve it from the application container, register each business template with `notifications.templates.register()` during provider boot, and call `notifications.send({ to: { users: userIds }, template, data })` after the business transaction commits. Use `@nocobase/notification/shared` for browser types and `@nocobase/notification/testing` for isolated tests.

Use a stable identifier across upgrades. Keep sample data synthetic and list every placeholder. The following example belongs in a server provider's boot method after importing the token.

```ts
const notifications = this.app.container.resolve(notificationServiceToken);
notifications.templates.register({
  id: 'orders.ready',
  contributor: 'orders',
  category: 'Orders',
  name: 'Order ready',
  trigger: 'Order released',
  recipients: 'Buyer',
  businessRule: 'Once per order',
  languagePolicy: 'Buyer locale',
  channels: { 'in-app': 'on', email: 'off' },
  variables: [{ name: 'number', description: 'Order number' }],
  sample: { number: 'A123' },
  defaults: {
    'en-US': { title: 'Order {{number}}', body: 'Ready for pickup.' },
    'zh-CN': { title: '订单 {{number}}', body: '可以取货了。' },
  },
});
```

Static defaults infer locales. Unknown or malformed placeholders fail registration. Rendering expands values once. For function defaults declare locales explicitly. Choose `required` only for mandatory delivery. People can turn off `on` and turn on `off`, including for in-app messages. Use `byChannel: true` for separate channel editions. A custom template store takes precedence over the global store. Global channel text inherits missing fields from the wildcard edition and then code defaults.

## Edit and verify

List templates at `GET /api/notifications/templates`. Read `/{templateId}` and POST `/{templateId}/preview` with `locale`, optional `channelType` and optional `draft` under that base path. Preview uses synthetic data. With the manage grant, PUT the template with `locale`, optional `channelType`, the preview's `edition.revision` as `revision` and `overrides` containing title or body. DELETE with the same key and revision but omit overrides to reset. A reset keeps the row and increments the revision. On 409 `TEMPLATE_CHANGED`, preserve the draft and reload before reconciling. Never silently resubmit a conflicting edit.

## Shared text with channel overrides

Set `channelOverrides: true` on a template with a channel policy map or sender allowlist to let administrators edit one shared text for all channels and add an override for a single channel type. The shared text is stored under the wildcard channel type `*`. The default global store needs no further setup: a channel without its own title or body inherits it from the shared text, then from `defaults`.

A custom `store` must implement `list(templateId)`, which returns every saved row, and return the text a channel inherits as `defaults` from `store.get()`. Registration fails when the store in use has no `list`, and so does `useTemplateStore()` when a registered template already relies on the global store.

Editable templates whose stores support enumeration expose `templateSummary` with `customized`, `channels` and `customizedLocales`. Preview editions include `customizedLocales` and, for channel overrides, `customizedChannels` for the selected locale. A saved override can include `updatedById`, `updatedAt` and a display name (`updatedByName`) resolved by the preview endpoint. Reset removes these annotations.

Use `templates.listOverrides(templateIds)` to read active overrides across templates. Stores can batch reads with `listMany(templateIds)`. When a template supplies both `sampleText` and `content`, delivery calls `content` directly with sender data. The sender handles any overrides. The editor validates placeholders for global storage and rejects whitespace-only text. An empty string or null clears a field. A channel inheriting a shared body gets missing variables marked for that channel in `appendedTo` appended once.

For templates with `channelOverrides: true`, use the following channel selection rules. Omit `channelType` to read, preview or save the shared text, and pass it for that channel's override. Resetting an override returns the channel to the shared text. Pass `previewChannelType` to the preview endpoint to render the shared text as one channel receives it, such as `email`; `sampleText` then gets `{ sharedDefault: true }` as its fourth argument.

When the contributor adds a variable, such as a record link, to the end of a channel's message because the shared body leaves it out, declare `appendedTo: ['email']` on that variable. The editor then explains the addition below the preview of a body without it.

In server code use `templates.preview({ template, locale })`, `templates.save({ template, locale, title, expectedRevision })` and `templates.reset({ template, locale, expectedRevision })`. Check for `status: 'conflict'`. A direct-only template requires `sendDirect()` even after editing its text.
