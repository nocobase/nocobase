# Visitor entry and presentation

## Default entry

The Client plugin automatically signs anonymous visitors opening the home page or a protected application route in as an existing Super Admin and provides `/demo-sign-in`. Existing sessions are retained, even when the current account lacks permission for the destination. Expired or revoked sessions are treated as anonymous. Automatic entry reloads the current document after verifying its session, retaining the deployment base path, target path, query string and fragment. Guest routes such as `/login`, registration and password recovery now follow automatic entry. The normal guest guard honors the return address after sign-in. With Demo Mode or quick sign-in off, the login form works as usual. If no eligible account exists or session creation or verification fails, the form remains available without repeated redirects. Optional routes such as `/demo-sign-in` remain available. All enabled person accounts are offered together, including existing administrators and accounts created outside the dataset. No generation or password sign-in setup is required. Super Admin is identified by its unrestricted Permission Set, not by a fixed username. Disabled, deleted and service accounts are excluded.

Account role labels come from the dataset when provided. Otherwise, the API returns directly assigned visible Permission Set titles in optional `roleTitles`, preferring unrestricted administrator sets. Each title is a string or a `{ key, ns, defaultValue }` translation descriptor. The `role` string retains plain titles or Permission Set keys for API consumers. `useDemoAccounts()` translates the descriptors through the owning plugins' registered client namespaces, deduplicates display names and joins them into `role`. Missing translations use their Permission Set keys; accounts without a label or visible assignment have no subtitle. Default entry sign-in selects an eligible administrator without loading dataset labels or preparing role names.

For a direct link, use `<base path>/demo-sign-in?as=<username>&redirect=/path`. The redirect is application-relative: under `/main`, `/tasks` opens `/main/tasks`. Sign-in reloads the page to discard the previous account's client state.

An enabled Demo Mode deployment whose `app.publicOrigin` is HTTPS automatically defaults Authentication cookies to `SameSite=None; Secure; Partitioned`, including when TLS terminates at a reverse proxy. Set the public origin to the visitor-facing HTTPS origin; no application-specific `server/config/auth.ts` code or extra Cookie configuration is needed. HTTP development, an unspecified public origin and deployments with Demo Mode disabled keep their existing policy. Explicit deployment values under `auth.advanced.defaultCookieAttributes` override these defaults; set `sameSite: lax` together with `partitioned: false` to opt out. Restart the application after changing the origin or cookie policy.

Quick sign-in expires matching legacy unpartitioned authentication cookies automatically, preserving the configured names, domains and paths. Automatic entry verifies that the browser sends a usable session before reloading; rejected cookies fall back to normal entry instead of repeated reloads. Verify an embedded demo from a different site as well as in its own tab: the issued session cookie must include `SameSite=None; Secure; Partitioned`, and the subsequent `/api/auth/get-session` request must recognize the visitor.

## Required header entry

Register `demoMode()` without presentation options and mount `DemoModeMenu` from `@nocobase/app-plugin-demo-mode/client/menu` in the application's top header action area, before the assistant, appearance and avatar controls:

```tsx
import { DemoModeMenu } from '@nocobase/app-plugin-demo-mode/client/menu';

// Inside the existing header action row, alongside the other controls.
<DemoModeMenu />;
```

Use one instance of this standalone component in each application header. The application owns header placement and mounts the component explicitly. If the application has a guest header, mount the same component there too; otherwise `/demo-sign-in` remains available to guests.

The button reads “Demo mode · Switch account”. Below 640px it shows only the short text “Demo”, leaving room for the rest of a phone's header, while its accessible name stays complete; both texts follow the interface language. Its single dropdown explains the demo environment and daily resets, then lists account names and roles with a check beside the current account. Hover, click and keyboard interaction open it. Account lists preload on page entry and refresh after navigation or dataset changes. Language switches translate the cached titles without another request, including responses that arrive after a switch. No application prefetch code is needed. Selecting another account reloads the current location. Pending switches disable repeated actions, and failed switches report an error and can be retried. The component renders nothing outside Demo Mode, and keeps the notice available with an empty-state message when quick sign-in offers no accounts.

## Sign out in the account menu

The Client plugin hides the account menu's `signOut` entry for visitors, since signing out would only sign the default account in again; they switch accounts from the header entry. Password and other sign-ins from the sign-in page keep it. Quick sign-in also applies to `/login` in a private window. To use the password form, disable quick sign-in before opening the page in a fresh session. No application code is needed when the account menu is the template's `client/layouts/components/user-menu.tsx`; a customized or older one filters its items by `useHiddenUserMenuItems()` from `@nocobase/app-client`.

## Quick sign-in configuration

- Set `demoMode.quickSignIn: false` in application configuration to disable quick sign-in and automatic entry sign-in.
- `useDemoAccounts` from `@nocobase/app-plugin-demo-mode/client/accounts` remains available for application integrations that need the public account list or `signIn(username, redirect?)`; the visitor entry uses the shared header component.

## Management presentation

Mount `DemoModeSettings` from `@nocobase/app-plugin-demo-mode/client/settings` inside the application's page layout and wrap its route declarations with `demoModeRoutes([...])` from `@nocobase/app-plugin-demo-mode/client` to hide both the route and its menu outside Demo Mode; see the [route example](minimal-example.md#2-wire-existing-composition-roots) for permissions. Keep one owning `PageContainer`.

Use its default components. Supply `label(kind, id)` for application-owned dataset count names and `onDataChange` when the application needs to refresh cached business data. It shows demo data status and progress, the daily reset schedule and system accounts with copyable entry links. A deployment secret enables manual reset. For generation, clearing and dataset language selection, use the [CLI or API](policies.md#data-operations) for data operations. The reset schedule comes from deployment environment variables; see [daily reset](policies.md#daily-reset). Visitor write policies remain available through [deployment configuration and the API](policies.md#collection-write-exceptions). Simulation and AI have no settings controls; integrate the default-enabled capabilities through the server methods in [simulation](simulation.md).

If host styling requires component replacement, use the public `DemoSettingsComponents` and `DemoSettingsHeaderProps` types. Keep the `components` map stable outside render, forward refs/events/accessibility props, and retain disabled/loading behavior. Omitted slots keep their defaults; no private plugin imports or global style overrides are needed.
