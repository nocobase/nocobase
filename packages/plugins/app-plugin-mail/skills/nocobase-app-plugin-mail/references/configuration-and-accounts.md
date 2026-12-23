# Configuration and accounts

## Contents

- [Registration and configuration ownership](#registration-and-configuration-ownership)
- [Connect and manage accounts](#connect-and-manage-accounts)
- [OAuth callback and return page](#oauth-callback-and-return-page)
- [Push synchronization](#push-synchronization)
- [IMAP/SMTP boundaries and sent copies](#imapsmtp-boundaries-and-sent-copies)
- [Credential storage and provider extensions](#credential-storage-and-provider-extensions)
- [Verify this path](#verify-this-path)

## Registration and configuration ownership

Inspect the application's Client, Server, and configuration composition roots before adding Mail. `pnpm nocobase plugin register mail` installs the package, wires Client/Server composition entries, synchronizes this Skill, and registers the `mail` configuration section: it creates `server/config/mail.ts` and adds it to `server/config/index.ts`. Run it again in an application that registered Mail without the section. Then complete the required migrations through the application's migration workflow. Configuration and credential work alone do not require creating another plugin or another migration. Background synchronization and scheduled sending require the application jobs service: `JobExecutorServiceProvider` from `@nocobase/app-server/jobs` in `server/app.ts`, which the application templates already compose. Mail runs them on its `@nocobase/app-plugin-mail` scope. `mail.jobs` (override `MAIL_JOBS`) names the `jobs` configuration they run on, for example one with its own `concurrency`; left out, they follow `jobs.default`, and a name that `jobs` does not define stops the application from starting. The memory adapter serves one process, so an application running more than one instance needs a `redis` jobs configuration.

The file only passes on the plugin's factory. Change it only to set other defaults in code; `plugin unregister mail` then keeps it and asks for it to be reviewed and deleted first:

```ts
// server/config/mail.ts
import { mailConfig } from '@nocobase/app-plugin-mail/server';

export default mailConfig;
```

When the command reports `PLUGIN_CONFIG_NOT_REGISTERED`, `server/config/index.ts` is not in a form it can edit: add the file and the entry it prints by hand. The Mail plugin falls back to built-in defaults when the whole namespace is absent, but provider instances still require this registration. `mailConfig` already declares all thirteen `MAIL_*` environment overrides using section-relative paths (listed in the [public API inventory](public-api.md#plugin-and-configuration)), and `pnpm nocobase config env` discovers them. No application-level environment file or duplicated mappings are needed. `mailEnvironmentMappings` remains a compatibility export with fully prefixed `mail.*` paths for older application-level providers; never pass it directly as a section's `env`.

Environment values override configuration files and code defaults. Before upgrading, review existing OAuth, sync, webhook and jobs variables that may previously have been inert. Undefined values keep defaults; empty or invalid integer values fail configuration loading, and Mail retains its numeric bounds. Existing application-level providers can coexist when their mappings match; section rules take priority over their custom transformations, so migrate custom parsers into the section rules when needed. A variable mapped to different paths in different sections is rejected even when unset. Mail configuration is not public browser configuration, and webhook secrets must not be exposed.

`mail.providers` is a map keyed by stable instance names. The map key is the id accounts and push addresses refer to, so never rename it; people see the optional `title`, which can change at any time. The map key is the provider name in APIs; each value contains `type` and provider-specific options. Multiple instances of the same type can coexist. Renaming an instance breaks its existing account association. `enabled` defaults to `true`; disabling an instance also makes it unavailable to existing accounts.

Keep only the instances needed by the application. These placeholders describe the configuration shape; replace them before connecting an account. User mailbox providers are separate from SMTP providers under `notification` used for system notifications.

```yaml
mail:
  providers:
    google:
      type: gmail
      clientId: replace-with-google-oauth-client-id
      clientSecret: replace-with-google-oauth-client-secret
      # Optional. Set to the quota allocated to this Google Cloud project.
      quota:
        projectId: replace-with-google-cloud-project-id
        unitsPerUserPerMinute: 6000
        unitsPerProjectPerMinute: 1200000
    microsoft-365:
      type: microsoft
      clientId: replace-with-microsoft-entra-client-id
      clientSecret: replace-with-microsoft-entra-client-secret
      # tenant: common # Default; override for a specific tenant.
    company-mail:
      type: imap-smtp
      imap:
        host: imap.example.com
        port: 993
        secure: true
      smtp:
        host: smtp.example.com
        port: 465
        secure: true
      # Enable only when the SMTP service does not save sent messages itself.
      # sentCopyMode: client
      # sentFolder: Sent # Existing folder; optional if the server marks a Sent folder.
```

Use one of the following instance shapes; inspect the installed provider types for optional settings rather than copying internal adapter code.

| Type        | Required configuration and connection                                                                                                 |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `gmail`     | `clientId`, `clientSecret`; connect through Google OAuth                                                                              |
| `microsoft` | `clientId`, `clientSecret`; optional `tenant` defaults to `common`; connect through Microsoft OAuth                                   |
| `imap-smtp` | `imap` and `smtp`, each with `host`, `port`, and `secure`; the user supplies mailbox address, username and password during connection |

### Presets for common mail services

`MAIL_PROVIDER_PRESETS`, exported from `@nocobase/app-plugin-mail/server` and `/client`, holds the servers of common IMAP/SMTP services: `gmail-imap`, `yahoo-mail`, `icloud-mail`, `zoho-mail`, `fastmail`, `tencent-exmail`, `aliyun-qiye` and `qq-mail`. **Add Provider** offers them as presets. None is enabled by default: `DEFAULT_MAIL_CONFIG.providers` stays empty. An application that wants some of them out of the box adds them to its own defaults in `server/config/mail.ts`:

```ts
import type { AppConfigFactory } from '@nocobase/app-server/config';
import {
  MAIL_PROVIDER_PRESETS,
  mailConfig,
  type MailConfig,
} from '@nocobase/app-plugin-mail/server';

const presets = MAIL_PROVIDER_PRESETS.filter(({ key }) =>
  ['icloud-mail', 'qq-mail'].includes(key),
);

const mail: AppConfigFactory<MailConfig> = Object.assign(
  (runtime: Parameters<typeof mailConfig>[0]) => ({
    ...mailConfig(runtime),
    providers: Object.fromEntries(
      presets.map(({ key, config }) => [key, config]),
    ),
  }),
  // Keeps the environment variables and what the settings page may change.
  { rules: mailConfig.rules },
);

export default mail;
```

Use the preset's `key` as the entry name and leave `title` out: an `imap-smtp` entry with one of these names is then shown by its name in each person's language, in `config.yml` too. A `title` always wins. Each preset sets `sentCopyMode`: `client` for iCloud, whose SMTP server does not file sent messages, and `server` for the others, which save them unless the mailbox turned that off (Zoho Mail, Fastmail, Tencent Exmail, Alibaba Mail and QQ Mail each have such a setting). Zoho accounts outside the US region need the host suffix `.eu`, `.in` or `.com.cn`. Outlook.com and Hotmail refuse passwords over IMAP/SMTP, so connect them through a `microsoft` entry.

## Gmail quota configuration

`quota` is an optional server-side setting on each Gmail provider instance; it is not an end-user setting. Both values are positive integer quota units per minute. When omitted, Mail uses 6,000 units per user per project per minute and 1,200,000 units per project per minute, then paces requests at 80% of those limits. These are the current default limits for newer Google Cloud projects; actual allocations can differ, especially for older or quota-adjusted projects. Check the Gmail API quota page and the project's Google Cloud Console before raising a value. A local override does not request or increase Google's quota.

The limiter keys project usage by `quota.projectId` (or falls back to OAuth `clientId`) and user usage by that project ID plus mailbox address. Set the same Google Cloud project ID on provider instances that use different OAuth client IDs from one project, so their quotas are coordinated in-process. The limiter is in-memory per application process. When multiple server processes share the same Gmail project, divide the project's actual per-user and per-project limits among those processes (or route Gmail sync through one worker); repeating the full project quota on every process can exceed Google's shared quota.

```yaml
mail:
  providers:
    google:
      type: gmail
      clientId: replace-with-google-oauth-client-id
      clientSecret: replace-with-google-oauth-client-secret
      quota:
        projectId: replace-with-google-cloud-project-id
        unitsPerUserPerMinute: 6000 # Replace with the actual allocation when it differs.
        unitsPerProjectPerMinute: 1200000
```

Use the un-throttled Google quota values in configuration; Mail applies its 20% headroom internally. Omit either property to use the corresponding default. The defaults are intentionally conservative and may slow projects with higher approved quotas.

Official references: [Gmail API quotas and quota-increase guidance](https://developers.google.com/workspace/gmail/api/reference/quota?hl=zh-cn). [verified: 2026-09-26]

For IMAP/SMTP, `secure: true` means TLS from connection start; STARTTLS endpoints use the service's prescribed settings. TLS certificate verification defaults to enabled. Mail validates both endpoints before saving account credentials. Use the provider-required app password or authorization code where applicable.

The connection form's Username is the shared IMAP and SMTP login name, not the sender's display name. It is optional: an omitted, empty, or whitespace-only value uses the entered mailbox address. A supplied login name is trimmed without changing case or requiring email syntax. Mailbox address and password remain required.

Prefer adding Providers on System settings › Communications › Mailboxes (`mail.settings/manage`): they are saved in the configuration store, with secrets sealed by `secrets.keys`, and apply at once. The page covers the built-in types; Providers of other types, OAuth `scopes` and endpoint overrides are written under `mail.providers`. Changes made on the page to a Provider from `config.yml` are saved over it, field by field, and clearing a field returns to the value in the file; it can be disabled there but not deleted. List a path such as `mail.providers.google` in `config.locked` to keep it from being changed on the page.

Provider secrets, endpoints and allowed OAuth `scopes` live in `mail.providers`. The top-level `MAIL_*` overrides below do not create per-provider credential environment mappings. Do not assume generic `${NAME}` interpolation in YAML; use the target application's supported server configuration mechanism. Keep actual secrets in private server configuration, out of committed examples and client bundles, and restart after changing `config.yml`.

## Connect and manage accounts

`MailAccountsPage` contains account connection, a history start date defaulting to one calendar month ago, account suspend/resume and removal, and signature, template and NocoBase label management. New OAuth and credential-based account requests must include `initialSyncReceivedAfter` as a valid ISO 8601 date-time; the server rejects a missing or invalid boundary instead of allowing an unbounded initial import. A registered provider without a configured instance is unavailable for connection.

Connecting an account is two steps on that page. **Connect** creates the account with `syncFolderIds: []`; its first run only lists the mailbox folders. The **Confirm sync scope** dialog then waits for the complete folder list and offers **Entire mailbox** (`null`, which includes folders created on the server later) or **Selected folders** (a partial or full list that new folders do not join); **Confirm and sync** saves the scope with `PATCH /api/me/mail/accounts/:accountId`, which starts the initial sync from the saved date. An account closed at that point stays connected, imports nothing and is flagged on its account row until its owner confirms a scope; automatic and push synchronization skip it. The account row's **Sync** action opens the same dialog: an unchanged scope requests an ordinary `POST /api/me/mail/accounts/:accountId/sync` (incremental once `meta.initialSyncCompleted` is true), while a changed scope is saved and restarts the initial sync once, without a separate sync request; the save answers that run as `syncRun`, and the account row follows its progress from the first confirmation. Narrowing the selection first shows how many local messages leave with it (`previewSyncFolders`), then restarts the initial sync, which deletes local messages in no selected folder together with their folder links, labels, participants, attachments and IMAP locations, while scheduled drafts and messages with a pending IMAP move are kept. Unselected folders stay as hidden records for the selector; the mailbox sidebar and the default folder list omit them. Mail on the server is never touched. Sending is unaffected when Sent is not selected, though conversations may then miss your own replies.

Use public account and authorization APIs or the existing client flow. OAuth starts with an authenticated request to `POST /api/me/mail/authorizations`; credential-based connection uses `POST /api/me/mail/accounts/connect`. Preserve the plugin's short-lived, single-use OAuth state. Account and log responses must remain free of credentials and tokens.

Personal account operations use `/api/me/mail/accounts`. `/api/mail/settings/accounts` is a read-only all-user overview for the Mail settings page (`mail.admin/read`), with owner names and a user-ID fallback; administrators cannot authorize, reconnect or remove a member's account. Suspending prevents sending and synchronization. Removing an account clears its local data and authorization without deleting provider mailbox messages; remote subscription cleanup can fail without preventing local removal.

## OAuth callback and return page

The default callback is the app-local `/mail/oauth/callback`. Mail combines `app.publicOrigin` (or the request origin) with `app.publicBasePath` and that path. An application mounted at `/main` with origin `https://mail.example.com` uses:

```text
https://mail.example.com/main/mail/oauth/callback
```

Override through `mail.oauthCallbackUrl` or `MAIL_OAUTH_CALLBACK_URL`. A relative path receives the application prefix; an absolute HTTP(S) URL must already include it and reach the mounted callback. Register the exact resulting URL with the OAuth provider. Fragments are invalid. `oauthCallbackUrl` controls only the provider callback endpoint, not the page shown in the browser after authorization.

Configure the browser destination through `mail.oauthReturnUrl` or `MAIL_OAUTH_RETURN_URL`. It defaults to `/mailboxes/accounts`, the plugin's own Mail settings page inside the Mail workspace, which reads the authorization result and reloads the accounts; the former `/mail/accounts` and `/me/mail` still work, because those addresses redirect there with their query. Configure it only when the application replaces or leaves out that page. A relative return path receives the application public base path, so `/mailboxes/accounts` under `/main` becomes `/main/mailboxes/accounts`; an absolute HTTP(S) URL is also supported and is treated as trusted server configuration. Fragments are invalid.

Mail warns once at production startup if the effective return destination targets the legacy `/dev/mail/accounts` page, including prefixed and absolute URL forms with query parameters. The warning does not change defaults, block startup, validate arbitrary client route existence, or expose full URLs or secrets. A replacement page needs authentication; reuse the public `MailAccountsPage`. See [Client integration](client-integration.md) for route composition.

For a production application, configure the callback and return paths together so the provider callback and application page are not confused:

```yaml
mail:
  oauthCallbackUrl: /mail/oauth/callback
  oauthReturnUrl: /mailboxes/accounts
```

With origin `https://mail.example.com` and public base path `/main`, the provider must redirect to `https://mail.example.com/main/mail/oauth/callback`, and the browser will finish at `https://mail.example.com/main/mailboxes/accounts?mailAuthorization=success` or `https://mail.example.com/main/mailboxes/accounts?mailAuthorization=failure`. Register the full callback URL with the selected OAuth provider, such as Google for Gmail or Microsoft Entra ID for Microsoft 365, not the return page URL.

When deployment values come from environment variables, use `MAIL_OAUTH_CALLBACK_URL=/mail/oauth/callback` and `MAIL_OAUTH_RETURN_URL=/mailboxes/accounts` without repeating `/main`. Composing `mailConfig` as `mail` activates these overrides automatically. Current templates use configuration-section rules, not an application-level environment file. A wrapper that customizes defaults must explicitly retain `env: mailConfig.rules?.env`; merely calling `mailConfig(runtime)` returns defaults, not its environment rules. To customize parsing, spread those section rules and override the selected variable using a section-relative path. Do not pass the legacy full-path `mailEnvironmentMappings` as a section's `env`.

The plugin preserves query parameters already present in the configured return URL and adds or replaces `mailAuthorization=success` or `mailAuthorization=failure`. The application-owned return page can use this status to show a result and refresh its account state.

The callback route still performs provider code exchange, OAuth state validation, and account persistence before redirecting. A custom return page therefore does not implement the OAuth callback and does not call `POST /api/me/mail/accounts/connect` to save the just-authorized account again. If the page also exposes a new-account action, it may compose `MailAccountConnector` or call the documented authorization APIs for that separate action.

The browser flow is: the provider redirects to `oauthCallbackUrl`; Mail validates the one-time state, completes authorization and saves the account; Mail redirects to `oauthReturnUrl`; the application-owned page reads `mailAuthorization` and refreshes `GET /api/me/mail/accounts` if needed. A missing `state` is rejected with HTTP 400 and does not redirect to the return page.

Before enabling production account connection, confirm that the return page exists in the production client, the full callback URL is registered with the provider, the configured relative paths match the public base path, and both success and failure destinations are handled.

## Push synchronization

Push is optional and supplements periodic synchronization. An administrator turns it on under System settings › Communications › Mailboxes › Runtime configuration, which generates the secret and shows the Google Cloud address; it applies at once. In a deployment without the configuration store, set it in `config.yml`. Configure both `mail.pushWebhookUrl` and `mail.pushWebhookSecret`, or their overrides `MAIL_PUSH_WEBHOOK_URL` and `MAIL_PUSH_WEBHOOK_SECRET`. `mail.pushEnabled: false` (`MAIL_PUSH_ENABLED`) turns push off while both stay configured, and the webhook then refuses every notification. The base URL must reach the public Mail webhook route; the secret is 32–128 characters using letters, digits, `_`, or `-`. An address saved at runtime must be on the application's public origin (`app.publicOrigin`), because Microsoft Graph receives the secret there; another origin can only come from `config.yml` or the environment.

For example, base `https://mail.example.com/main/mail/webhooks`, type `gmail`, and instance `google` produce `https://mail.example.com/main/mail/webhooks/gmail/google/<secret>`.

- Gmail also needs `pushTopicName` and a Pub/Sub push subscription targeting the complete URL. The topic must allow Gmail's push service to publish. Optional `pushLabelIds` narrows the watch; Mail creates and renews account watches. To authenticate the subscription by its OIDC token instead of the secret in its URL, enable authentication on the Pub/Sub push subscription and set both `mail.gmailPushAudience` (`MAIL_GMAIL_PUSH_AUDIENCE`) to its audience and `mail.gmailPushServiceAccount` (`MAIL_GMAIL_PUSH_SERVICE_ACCOUNT`) to the service account it signs as; configuration check reports either one set alone. Gmail requests then need a valid Google-signed token for that audience whose verified email is that service account, and may target the URL without the secret, such as `https://mail.example.com/main/mail/webhooks/gmail/google`; System settings › Communications › Mailboxes shows that address. Until both are set, Gmail push requests keep proving themselves with the secret in the URL.
- Microsoft Graph subscriptions, endpoint validation, `clientState` checks and renewal are handled by Mail. The endpoint must be publicly reachable over HTTPS.
- IMAP/SMTP has no push support.

Preserve webhook secret validation and the provider-specific boundary; external webhook callers have no application session. A notification schedules the existing incremental path rather than writing messages directly. Keep periodic sync enabled as the fallback.

## IMAP/SMTP boundaries and sent copies

The generic adapter supports periodic new-UID discovery, sending, attachments, read/star updates, moving a message to another folder, ordinary deletion and explicit permanent deletion. Moving (including archive) and ordinary deletion move the selected source copy, and ordinary deletion moves it to the account's existing Trash folder; each needs a server with `MOVE` or `UIDPLUS` and the actual source folder, as described in [IMAP source selection](http-api.md#imap-source-selection-for-moving-and-deleting). Without a Trash folder ordinary deletion returns `MAIL_IMAP_TRASH_NOT_FOUND`; do not substitute permanent deletion for it. Permanent deletion needs `UIDPLUS`. The adapter does not support remote draft mirrors, discovered aliases, provider-native labels, or complete external flag/deletion/move reconciliation. Local drafts and NocoBase metadata remain supported.

`sentCopyMode` defaults to `server`, leaving sent-mail archiving to SMTP. When the service does not save sent copies, set `sentCopyMode: client` and use an existing `sentFolder` or server-designated Sent folder. The plugin appends the sent content and checks Message-ID before append. Keep `server` when the service saves asynchronously: an immediate duplicate check cannot see a future server copy.

A failed append records `IMAP_SENT_COPY_FAILED` while retaining the accepted submission. Fix the archive configuration without resending the accepted mail. The client does not automatically retry an ambiguous append. Advanced folder hints `sentFolder`, `trashFolder`, and `draftsFolder` identify provider folders; they do not enable remote-draft capabilities. Keep `trashFolder` and `draftsFolder` out of the minimal configuration example. Setting `sentFolder` alone does not enable client archiving; `sentCopyMode: client` is required.

## Credential storage and provider extensions

The default `mailCredentialVaultToken` implementation encrypts each credential with the application's secrets keys (`secrets.keys`, `SECRETS_KEYS`), bound to the credential's row, and is listed as the `mail/credentials` store of `nocobase secrets status` and `nocobase secrets rotate`. Without a configured key it stores plain JSON and logs a warning at startup; after configuring a key, run `nocobase secrets rotate` to encrypt the stored credentials, which otherwise are encrypted on their next write. For storage elsewhere, register a compatible replacement before Mail Core and verify save, load, token rotation, and removal through account operations. Preserve ownership checks and API redaction; encryption does not replace either.

### Add a provider type

Another plugin adds a type by registering a definition in its server provider's `boot()`:

```ts
import { mailProviderRegistryToken } from '@nocobase/app-plugin-mail/server';

public override boot(): Promise<void> {
  this.app.container.resolve(mailProviderRegistryToken).register({
    type: 'crm-gateway',
    label: 'CRM gateway',
    capabilities: { receive: true, send: true },
    connection, // or `authorization` for OAuth
    createAdapter,
  });
  return Promise.resolve();
}
```

Configure its Providers under `mail.providers.<name>` in `config.yml`, with `type` and whatever settings the type takes; the entry is passed to `connection`, `authorization` and `createAdapter`, and checked by `validateConfig`. System settings › Communications › Mailboxes lists such a Provider read only: it adds and edits the built-in types. Do not add rules to the `mail` configuration section from the plugin.

For a requested extension, inspect the installed `MailProviderDefinition` and `MailProviderAdapter` types and the package's shipped provider documentation. Implement the capabilities actually advertised, including resumable page and cursor contracts where synchronization is supported. Built-in provider configuration alone needs no extension.

## Verify this path

Confirm registration, migrations, provider availability, and connection with the intended account. Check that the account API returns no token material, an unrelated user cannot operate it, and disabling it blocks send/sync. For OAuth changes, verify exact callback matching, rejection of reused state, account persistence before redirect, configured destinations under the actual application base path, preservation of existing query parameters, and the destination after both success and failure. For push changes, verify the generated endpoint and an actual sync trigger separately from periodic polling.
