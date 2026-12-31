# Client integration

Set `workspaceRoutes: false` to omit the Mail workspace and the pages inside it (`/mailboxes`, `/mailboxes/team`, `/mailboxes/accounts`), the former addresses that redirect to them (`/mail`, `/mail/team`, `/mail/accounts` and `/me/mail`), the optional header button and the shared provider. Mail administration (`/settings/mail`) stays registered: an application that owns that address too turns off the system settings routes it replaces or ejects the page. By default the Mail header button (`mail`) is registered with `visibility: 'optional'` so it stays out of the header unless named in `client/config/header-menu.ts` (or enabled with `headerAction: true`); `headerAction: false` omits it completely.

See the [public API inventory](public-api.md) for the exact package entries, exported Client methods, component props and Server extension contracts.

## Production composition

Register the Mail Client plugin before rendering its UI. Use `MailWorkspacePage` from `@nocobase/app-plugin-mail/client` for the complete workspace. Public `MailAccountConnector`, `MailSignatureManager`, `MailTemplateManager`, `MailLabelManager`, `MailComposer`, and `MailWorkspaceComposer` are exported from `@nocobase/app-plugin-mail/client/components`. Inspect their installed props: they are composable components, not automatically configured routes. The `/client` entry exports the plugin, `MailClient`, and complete workspace; it does not re-export reusable components.

Use the application's client services and permission context. `useMailClient()` resolves the application-owned client in React; `app.services.resolve(mailClientToken)` does so elsewhere. Use the Mail translation namespace for application-owned copy that reuses Mail translation keys. Follow the target application's routing and theme conventions for new pages.

The plugin registers the Mail workspace `mail` (`/mailboxes`, with the unread count in the navigation) and inside it `mailTeam` (`/mailboxes/team`, Team mailboxes) and `mailAccounts` (`/mailboxes/accounts`, Mail settings), all with `layout: 'fullWidth'`, plus `mailSettings` (`/settings/mail`, System settings › Communications › Mailboxes) and the hidden personal settings address `mailAccountsLegacy` (`/me/mail`), which redirects to `/mailboxes/accounts` keeping its query and hash. The workspace's former addresses `legacyMail` (`/mail`), `legacyMailTeam` (`/mail/team`) and `legacyMailAccounts` (`/mail/accounts`) are hidden too and redirect to `/mailboxes`, `/mailboxes/team` and `/mailboxes/accounts` the same way, so bookmarks and return addresses configured as `/mail/accounts` keep working; the page each opens checks its own permission. `MAIL_PAGE_PATH`, `MAIL_TEAM_PAGE_PATH` and `MAIL_ACCOUNTS_PAGE_PATH` from `@nocobase/app-plugin-mail/client` hold the three page paths. `mail` declares a route sidebar: its `contentLoader` draws Compose, the account picker, folders and labels from the navigation the plugin's React provider shares with the Mail pages (loaded only on `/mailboxes` pages), and its `footerItems` link Team mailboxes, Mail settings and Mail administration (`mailSettings`), each shown only to viewers that route's `authz` admits. `MailWorkspaceView` hides its own navigation column when that sidebar draws it (`useRouteSidebarActive()`), and keeps it when embedded elsewhere or when the application turns the sidebar off; on the Mail pages that column draws the provider's shared navigation and composer (`MailWorkspaceContextValue.active`), so only one copy loads and subscribes, while embedded elsewhere the view keeps its own state. `mail` admits `MAIL_PAGES.workspace` or `MAIL_PAGES.team`; a person with only Team mailboxes lands on `/mailboxes/team`. `mailTeam` and `mailSettings` use `MAIL_PAGES` for navigation and `MAIL_ACCESS` for action checks. `mailAccounts` declares `authz: MAIL_ACCESS.workspace`: only people granted `mail.workspace/use` see Mail settings, and every `/api/me/mail` route it calls checks the same action, with a sign-in session for writes. Without that grant a user cannot connect accounts or manage signatures, templates and labels. By default `mail` appears in the main sidebar with its unread count (`hide('@nocobase/app-plugin-mail:mail')` in `client/config/app-menu.ts` or `mail({ routes: { mail: false } })` hides it), while `mailTeam` and `mailAccounts` stay `visibility: 'optional'` because they live in the Mail sidebar footer; `mail({ routes: { mail: { order, parent }, mailTeam: false } })` also remains supported for explicit plugin-level placement or removal, and `routeComponentOverrides` replaces a page as a whole by its route name. Do not register application pages that duplicate them.

`mail.oauthReturnUrl` defaults to `/mailboxes/accounts`, the plugin's Mail settings page inside the Mail workspace, which reads the `mailAuthorization` result and reloads the accounts. Configure it only when the application replaces or leaves out that page; see [OAuth callback and return page](configuration-and-accounts.md#oauth-callback-and-return-page).

### Extension points

Resolve `mailExtensionsToken` in a client service provider's `boot()`; the plugin's own pages read what is registered:

```ts
import { mailExtensionsToken } from '@nocobase/app-plugin-mail/client';

const mail = this.app.container.resolve(mailExtensionsToken);
mail.providerTypes.add({ type: 'crm-gateway', title: 'CRM gateway' });
mail.slots.messageAside.add({ name: 'customer', component: CustomerAside });
mail.slots.composeToolbar.add({ name: 'quote', component: InsertQuote });
mail.slots.workspaceActions.add({ name: 'logs', component: LogsLink });
mail.templateVariables.add({
  key: 'customer',
  label: 'Customer',
  resolve: ({ to }) => findCustomer(to),
});
mail.composer.onComplete.add((result, rejected, error, details) =>
  recordActivity(details),
);
```

`messageAside` receives the open message and its lower-cased addresses and is not rendered when nothing is registered; `composeToolbar` receives the composer state with `insertText` and `insertHtml`; `workspaceActions` render after Compose and Sync and never replace them. A `templateVariables` prop of the same key wins over a registered variable. `onComplete` handlers run after the page's own completion handling and receive the same arguments as the `onComplete` prop, including the submission IDs in `details`. Each registry rejects a duplicate name, key or type, and each slot renders inside its own error boundary.

### Composing your own page

`MailWorkspacePage` and `MailAccountsPage` remain exported for an application that composes its own pages, for example through `routeComponentOverrides`. Require authentication and declare `authz: MAIL_ACCESS.workspace` on such a page. Both are lazy components (`React.lazy`) that load their page code on first render: use them as a route component, which the application router already suspends, or wrap them in a React `Suspense` boundary when rendering them inside another component.

```tsx
<MailWorkspacePage
  accountsHref='/mailboxes/accounts'
  headerActions={<a href={resolveAppUrl('/mail/logs')}>Mail logs</a>}
/>
```

Import `resolveAppUrl` from `@nocobase/app-client` for application-owned links. `accountsHref` excludes the deployment prefix. With no usable accounts the workspace displays Connect mail account; with accounts it retains a Mail settings link in the header. If the property is omitted, neither link is invented. `headerActions` appends React content after the built-in controls, alongside the registered `workspaceActions`.

## Business records and templates

Pass the allowed record values through `templateVariables` when embedding the workspace:

```tsx
import { MailWorkspacePage } from '@nocobase/app-plugin-mail/client';

export function CustomerMail() {
  return (
    <MailWorkspacePage
      templateVariables={{ record: { customer: { name: 'Alex' } } }}
    />
  );
}
```

`{{record.customer.name}}` resolves when applying a template. Unknown variables stay visible. Applying a template replaces subject and body. This does not associate messages with a customer or filter correspondence automatically; implement explicitly requested record relationships in the application's domain layer.

## CRM correspondence and participant filtering

Use the application-owned client to load exact correspondence, independently of template variables:

```ts
const mail = app.services.resolve(mailClientToken);
const customerMail = await mail.listMessages({
  participant: 'alice@example.com',
});
const companyMail = await mail.listMessages({ participant: '@example.com' });
```

In React, obtain `mail` with `useMailClient()`. `participant` is optional in `MailMessagesQuery` and `MailManagedMessagesQuery` and is forwarded unchanged to the API. The server trims surrounding whitespace and lowercases the entire mailbox/domain before an exact From/To/Cc match. It accepts ASCII dot-atom mailboxes and dotted DNS domains, not display-name forms, quoted local parts or Unicode addresses. Domain input must start with `@`; `@example.com` excludes subdomains, similar domains and suffix tricks. There is no alias or `+tag` folding. Bcc, Reply-To, display names, subject, preview and body do not participate. `q` keeps its existing fuzzy behavior, including display names and Bcc, and intersects with participant and other filters. Results include only locally synchronized mail within the caller's existing account permissions; do not retry a denied personal request against management APIs.

The workspace exposes a separate Participant field with full-address/`@domain` help and accessible validation errors. It uses the existing 300 ms keyword debounce interval, resets page tokens, list and reader selection immediately on every participant edit or clear, and ignores stale responses. Invalid input issues no list request. Clearing omits the parameter instead of sending an empty string. A custom CRM page must likewise clear tokens/selections, guard outstanding responses and block invalid filters; an explicit empty, invalid or oversized API value returns `400 INVALID_INPUT` with a `participant` field violation. `MailWorkspacePageProps` does not provide an externally controlled participant prop; own CRM filtering state in a custom page rather than assuming template variables set the filter.

List totals and paging apply the filter before pagination; opening a conversation still loads the complete thread, and the conversation badge keeps its existing full-thread count. Separate IMAP folder copies are not deduplicated by this filter. Verify historical results only after the [participant index upgrade](synchronization-and-diagnostics.md#participant-index-upgrade) has completed.

## Build a custom mail page

Use `useMailClient()` for typed data access and own page state in the application. `listMessages()` and `listConversations()` accept `MAIL_VIRTUAL_FOLDER_IDS` for built-in cross-account folders; `listConversations()` answers the rows `MailMessageList` shows, one per conversation with every matching message, paged and counted by row; `getMessage()` or `listConversationMessages()` loads detail; mutation methods such as `updateMessage()`, `moveMessage()` and `sendMessage()` perform the corresponding server operation. A custom page can combine these calls with `MailMessageList`, `MailConversationView`, `MailboxSidebar` and `MailComposer`, or render its own UI. The application owns filtering, loading/error state, cursor handling, selected-message state and refreshing after the user-scoped realtime invalidation event.

```tsx
import { useCallback } from 'react';
import {
  useMailClient,
  type MailMessagesQuery,
} from '@nocobase/app-plugin-mail/client';
import { MAIL_VIRTUAL_FOLDER_IDS } from '@nocobase/app-plugin-mail/client';
import type { MailMessage } from '@nocobase/app-plugin-mail/client';

function useInboxLoader(accountId?: string) {
  const mail = useMailClient();
  return useCallback(async () => {
    const query: MailMessagesQuery = {
      accountId,
      folderId: MAIL_VIRTUAL_FOLDER_IDS.inbox,
      pageSize: 50,
    };
    const page = await mail.listConversations(query);
    const first = page.items[0]?.message;
    const selected: MailMessage | undefined = first
      ? await mail.getMessage(first.accountId, first.id)
      : undefined;
    return { page, selected };
  }, [accountId, mail]);
}
```

Call `useInboxLoader()` from a page component and connect its result to local state or the application's server-state library. Compose the result with `MailMessageList` and `MailConversationView`, or render a different UI. Use the method signatures and component prop types from the package declarations as the source of truth; do not import private Mail page or state modules.

Return the request's promise from `MailConversationView.actions.saveNote`: the note dialog stays open until it resolves, and a rejection keeps the text and shows `mailErrorMessage()` above it, so do not report that failure again. A handler that returns nothing closes the dialog at once. The dialog keeps the handler it was opened with, so a note can still be saved after its conversation closed behind it. The dialog asks before unsaved text is lost, browser Back included, which relies on the navigation boundary every application page is rendered in.

## Reading and actions

Prefer the public conversation and message components to preserve received HTML rendering: an isolated, script-disabled frame retains tables, inline formatting, embedded styles and authenticated CID images. External stylesheets and active content remain blocked. The composer/template sanitizer accepts editor-supported formatting and is not a replacement for received-message rendering.

Use a provider's stable `conversationId` to open conversations. Gmail thread IDs and Microsoft Graph conversation IDs feed this field; a message without it is standalone. Matching subjects do not establish a conversation.

Personal lists without a folder filter exclude drafts before pagination. Use the Drafts folder to resume editing. The workspace hides suspended accounts from its navigation; account management remains their resume entry. After a normal account's content loads, opened non-draft conversation messages are marked read. A failed update leaves them unread and reports the error without hiding their content.

Use `GET /api/mail/messages/countUnread` as authoritative. Reuse the plugin's user-scoped realtime invalidation, connection recovery and focus refresh behavior rather than calculating the global badge from a paginated list. Provider folder membership and NocoBase labels are distinct; notes, labels and follow-up markers are local metadata preserved during provider resync.

Enable mutations only when the account and provider support them. Consult [IMAP/SMTP boundaries](configuration-and-accounts.md#imapsmtp-boundaries-and-sent-copies) when using the generic adapter. For incomplete content, use [Synchronization and diagnostics](synchronization-and-diagnostics.md#incomplete-content).

### Unread counts on custom menus

Use `useMailUnreadCount()` from `@nocobase/app-plugin-mail/client` to reuse the same current-user fetching and refresh coordination as `MailNavigationIcon`. Register the Mail Client plugin and render under the host application's service context. `MailUnreadCountState` exposes `unreadCount: number | undefined`, `loading: boolean`, and `error: unknown`. An unknown count is not zero: `undefined` remains until the first successful response, while `0` is a real server result. Background requests keep the last successful count; failures preserve it and expose the original error, and the next successful response clears the error. Use `mailErrorMessage(error, fallback)` when showing an error rather than turning failure into a zero badge.

```tsx
import type { ReactElement } from 'react';
import {
  useMailUnreadCount,
  type MailUnreadCountState,
} from '@nocobase/app-plugin-mail/client';

function CustomMailBadge(): ReactElement {
  const state: MailUnreadCountState = useMailUnreadCount();
  return (
    <span aria-busy={state.loading}>
      {state.unreadCount === undefined ? '—' : state.unreadCount}
    </span>
  );
}
```

Mount the consumer inside the application's authenticated, session-owned scope and remount it when the signed-in user changes, for example `<CustomMailBadge key={sessionKey} />` where the application supplies a key that changes on session replacement. The Hook cannot detect a cookie/session change while the same host services remain mounted. Do not retain it across logout or user switching without remounting: a retained component can otherwise display the previous user's count. Cleanup discards late responses from the previous mount; replacing the host client also resets the state. This is not a new global cache or an authentication observer.

The Hook fetches on mount and handles local workspace invalidation, server `mail.changed` events, realtime connection open/recovery, window focus throttled to 30 seconds, and a 60-second polling fallback. It retains the existing 100ms debounce and serialized requests: invalidation during a request discards that response and schedules one trailing refresh. `loading` covers an active request and its trailing refresh; an idle debounce can still show the last settled state until the request starts. Invalidations carry no authoritative count. The Hook neither changes read state nor provides account/folder filters, conversation deduplication or independent permission checks; the existing current-user endpoint supplies the count and enforces access.

Each mounted Hook instance has its own requests, subscriptions and timers. Two simultaneous consumers may fetch independently; call once in an application-owned parent and distribute its state if several menus need it. Unmount removes listeners and timers but does not abort an already-issued HTTP request; its result is ignored. Low-level `MAIL_UNREAD_COUNT_CHANGED_EVENT` and `subscribeToMailInvalidations` remain private implementation details, not new supported exports or deep-import paths. Keep using `MailNavigationIcon` for the standard translated badge with zero hidden and `99+` display.

## Composition and drafts

Keep composer state and errors independent of mailbox queries so a refresh does not discard edits. The shared composer retains unfinished content per account while mounted and uses local draft recovery across reloads. Preserve unsaved-change handling, attachment identities, and the separation between forwarded source content and the sender's editable comment.

Signatures belong to accounts and are shared across their sending addresses, with one default and selectable alternatives. Templates belong to the current user. For custom sending, scheduled delivery, batch actions or draft persistence, read [Sending and drafts](sending-and-drafts.md) before replacing those interactions.

### Prepare replies on custom pages

Use `prepareMailReply(mail, message)` from `/client` rather than importing private quote helpers or copying the workspace's reply logic. It returns `Promise<MailComposerRequest>`; that type is also exported from `/client` and remains available from `/client/components`. Pass the returned object unchanged as the `request` of `MailComposer` or `MailWorkspaceComposer`, alongside the required account, provider and callback props.

```tsx
import {
  prepareMailReply,
  type MailClient,
  type MailMessage,
  type MailComposerRequest,
} from '@nocobase/app-plugin-mail/client';

async function openPreparedReply(
  mail: MailClient,
  message: MailMessage,
  isCurrent: () => boolean,
  open: (request: MailComposerRequest) => void,
): Promise<void> {
  const request = await prepareMailReply(mail, message);
  if (isCurrent()) open(request);
}
```

Call this from `MailConversationView.actions.reply` with the application-owned client from `useMailClient()`. The application owns pending/error state and prevents duplicate preparation. Capture a session/version before awaiting; `isCurrent()` must reject results after unmount, cancellation, selection changes, or another composer session opens (even if that session has since closed). Do not overwrite an active composer. Catch preparation errors and show `mailErrorMessage(cause, fallback)`; do not open a reply without its quote after failure. The built-in workspace uses this same preparation function and retains its existing composer guards.

Preparation uses the message's account and local ID, prefers all Reply-To addresses over From, preserves an existing `Re:` prefix, and leaves CC/BCC and the editable body empty. The quote stays in `value.forwardQuote` with kind `reply`; ordinary source attachments are not added to the top-level `attachments`. Keep `uploads`: only CID images referenced by the quote are copied into owned uploads, and dropping them breaks sending and draft recovery. Composer identity selection, signatures, quote removal/restoration and reply association remain composer responsibilities; this function neither opens UI nor sends or saves mail.

This is a browser-only API requiring `DOMParser` and `File`, not a Node/SSR helper. It may retry deferred/failed content and download/upload referenced images, and rejects when those operations fail. A partial failure can leave temporary uploads under the existing attachment lifecycle; preparation is not a transaction or cancellation API. Preview the quote only through the shared script-disabled sandbox, never by injecting its received HTML/CSS into the application's DOM. Preparation does not grant access or bypass the server's ownership and permission checks.

### Associate composer completion with business records

Both composers keep `onComplete(result, rejectedRecipients?, error?, details?)`. The first three arguments are unchanged; `details` is an optional `MailComposerCompletionDetails` exported from `/client/components`. For `kind: 'normal'`, `input` is the actual single-message request; for `kind: 'bulk'`, it is the actual separate-send request, including deduplicated `recipients` and copied attachment IDs. These detached snapshots preserve account, identity, subject, body (including the editor's signature and reply/forward quote), scheduling, and attachment references before the composer is cleared. They describe client-submitted content, not final MIME, server-prepared content or proof of delivery. Internal delivery snapshots and provider context are not part of this public contract.

`details.submissions` contains every record returned by this specific send operation, with its real status and public error unchanged. Never query the latest history row to identify this send: concurrent operations can complete out of order, and a bulk send returns multiple records. The legacy aggregate result is only a UI summary; in particular, bulk records may still be `pending` even when the summary is `accepted`. Treat scheduled/pending, accepted, failed, partial recipient rejection and unknown outcomes separately rather than recording every completion as sent or delivered.

```tsx
import type { MailSubmissionView } from '@nocobase/app-plugin-mail/client';
import type {
  MailComposerProps,
  MailComposerSubmissionSnapshot,
} from '@nocobase/app-plugin-mail/client/components';

function customerMailCompletion(
  upsertActivity: (
    submission: MailSubmissionView,
    snapshot: MailComposerSubmissionSnapshot,
  ) => Promise<void>,
): MailComposerProps['onComplete'] {
  return async (_result, _rejectedRecipients, _error, details) => {
    if (!details || details.kind === 'draft') return;
    for (const submission of details.submissions) {
      // Use submission.id as the activity's unique key; preserve submission.status.
      await upsertActivity(submission, details);
    }
  };
}
```

A transport failure after submission returns `unknown` with the request snapshot and an empty submissions list when the response was not received. The server may already have created or sent the record: do not fabricate an ID, use the newest history entry, or automatically resend. A saved draft instead returns `kind: 'draft'`, a separate `{ id, accountId }` draft reference and no submissions; it is not a sent-mail activity.

Completion callbacks may return `void` or `Promise<void>`. Legacy callbacks that incidentally return a value remain assignable; return values are discarded, but returned promises are observed for failures. The composer closes at its existing time without waiting for activity persistence. Synchronous throws and asynchronous rejections are isolated from the send result and reported through optional `onCompletionError(error)`; they never cause a second completion or send retry. Handle/display integration failures in that handler or inside `onComplete`. A missing or failing error handler emits only a generic diagnostic, never the exception or message content. The application must persist activities idempotently by submission ID and provide server-side reconciliation when reliability matters: closing the browser can prevent a client callback, and this is not a durable server event.

## Management and pagination

All-user detail and attachment APIs live under `/api/mail/management/accounts/:accountId/messages/:messageId`, with `/attachments/:attachmentId` for downloads. They require management permission. Opening management detail is read-only and does not mark mail read; draft rows use draft status and skip read-state actions. Moving to folders belongs to the personal workspace. Keep personal and all-user client paths explicit instead of retrying permission failures against a broader API.

The Mail center pages by cursor, 50 conversations per page: `listConversations()`, `listMessages()` and `listConversationMessages()` take `pageSize` and `pageToken`, and return `{ items, total, nextCursor }`, where `nextCursor` is the opaque token to send back as the next `pageToken` and is absent on the last page. `listConversations()` and `listMessages()` answer `total` with the first page only, because counting reads every matching message: keep it while paging. For a number alone, such as a badge, call `countMessages()` with the same filters. Management and log tables page by number with page-size choices 20, 50 and 100: `listManagedMessages()`, `listSyncRunsPage()` and `listSubmissionsPage()` take `{ page, pageSize }` (page from 1, `pageSize` at most 100) and return `{ items, total }`. Reset pagination and selection after filter or page-size changes. Keyword search is `q`; exact From/To/Cc filtering is the independent optional `participant`.

Grouped bulk history counts complete batches, not recipients: call `listSubmissionsPage({ bulkOnly: true, groupByBatch: true, page, pageSize })`. Keep expandable recipient results inside their batch. Retry/cancel eligibility is defined in the sending reference.

## Verify this path

Verify the requested page in the production build as well as development. Check links under the actual application base path, denied access for another user's mail/attachments, provider-specific actions, received HTML and CID images, draft recovery, template substitution and missing variables. When changing lists, verify filtering before pagination and unread updates without losing composer state. When adding management UI, verify its separate permission and read-only detail behavior.
