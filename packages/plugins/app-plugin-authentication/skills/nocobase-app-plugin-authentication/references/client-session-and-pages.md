# Client session and pages

## Reading the session

`useAuthentication()` works anywhere under the application shell:

```tsx
import { useAuthentication } from '@nocobase/app-plugin-authentication/client';

export function Greeting(): ReactElement | null {
  const { session, isPending } = useAuthentication();
  if (isPending || !session) return null;
  return <span>{session.user.name}</span>;
}
```

- `session` is `null` while anonymous; `session.user` has `id`, `name`,
  `email`, `username`, `image`, and `emailVerified`.
- `isPending` is true until the first `getSession()` completes and during any
  `refresh()`. Render nothing or a placeholder while pending; do not treat
  pending as anonymous.
- `refresh()` re-reads the session from the server. Call it after any action that changes the session outside the provided hooks. Only an answer that says who is signed in, or that nobody is (no session, or a `401`), replaces the session. When the read fails with a 5xx, a 429 or a network error, `refresh()` rejects and keeps the current session, so a brief outage signs nobody out; catch the rejection and report it, for example through `useAuthenticationErrorResolver()`. The headless actions already do: a sign-in whose session cannot be read afterwards reports an error rather than counting as signed in.
- `signedOut()` forgets the session after a sign-out the server confirmed: nobody is signed in from then on, and a session read already running no longer changes that. Use it instead of `refresh()` after signing out.
- `adoptSession(token)` takes a session the server just issued to this device, such as the token `client.changePassword({ revokeOtherSessions: true })` answers. Until the session is read, `pendingSessionToken` holds that token and `session` the replaced one; the provider keeps reading it, with a growing delay and when the browser comes back online, until a read succeeds. Identify this device by `pendingSessionToken ?? session.session.token`.
- `client` is the Better Auth client. Every Better Auth client plugin
  configured in `client/config/auth.ts` is available on it.

The provider does not poll and does not listen for revocation. A session
revoked on the server is noticed at the next `refresh()` or when an API call
returns `401`; treat that `401` as "sign in again", not as an application
error.

## Signing out

There is no sign-out hook. Call the client, and once the server confirms it, `signedOut()`:

```ts
const { client, signedOut } = useAuthentication();
const result = await client.signOut();
if (!result.error) signedOut(); // signed out here even if reading the session again would fail
```

The application shell's user menu already does this. Reuse it rather than
adding a second sign-out path.

## Guarding pages

Routes declare their mode in `client/routes.ts`:

- `auth: 'required'` renders inside `RequiredAuthentication`; an anonymous
  visitor is redirected to `/login`.
- `auth: 'guest'` renders inside `GuestAuthentication`; a signed-in visitor is
  redirected to the in-application path in the page's `redirect` search parameter, such as `/login?redirect=%2Fdevice%3Fuser_code%3DWDJBMJHT`, and to `/` without one.
- `auth: 'optional'` renders for everyone.

The plugin fixes the `/login` target and the `/` default. A page that needs the person to come back after signing in sends them to `/login?redirect=<its own path and query>`, as the templates' `/device` page does; an application that needs a different landing page redirects again from `/` or from the login page's success path; it does not fork the guard. Wrap a subtree yourself with
`AuthenticationGuard({ mode })` only outside the routed tree.

A guard is navigation. Every endpoint the page calls authenticates on its own;
see [protecting routes](protecting-routes.md).

## Client configuration

`client/config/auth.ts` holds Better Auth client options. [Authenticators](authenticators.md#the-browser-side)
bring their own client plugins, so the template's file is empty. A Better Auth
plugin added in code to `plugins` on the server and that has a client
counterpart needs it in `plugins` here, or the client will lack the typed
methods and the plugin's request handling.

The base URL is derived from the application's public path and must not be
set here.

## Where the pages live

The plugin ships no sign-in pages; it registers only the two [settings pages](#the-settings-pages). The application declares four guest routes and
owns their components:

```text
client/routes.ts                        /login /register /forgot-password /reset-password
client/pages/auth/*.tsx                 one page per route: wires a form to its headless action
client/pages/auth/shared.tsx            AuthPage: logo, name and the brand panel every page shares
client/extensions/nocobase-auth-forms/         four presentational password forms
client/extensions/nocobase-auth-methods/       method tabs and SSO buttons
client/extensions/nocobase-auth-split-layout/  the page frame, with an aside slot
client/pages/auth/device.tsx                    /device: approves a CLI's sign-in (see better-auth-plugins.md)
client/extensions/nocobase-device-approval/     the approval page's block, wired to the plugin's client
```

The `device-approval` block is the exception: it calls Better Auth's device endpoints through `useAuthentication()` and translates its own `deviceApproval.*` keys; [enabling an official Better Auth plugin](better-auth-plugins.md#device-login-for-a-cli) covers it. The other components come from the NocoBase UI Library and are presentational: they call no plugin API and take every string as a prop with an English default. The pages own the wiring and the translations. Customize the pages and `shared.tsx` first; prefer the components' props and slots, and when they cannot express the change, write a new component under `client/components/auth/` and import it from the page. Edit the installed components only if explicitly requested or composition is impractical, and explain the reason. Preserve original pages and components when disabling a feature so it can be re-enabled without reconstruction.

### Changing text, branding, or layout

`AuthPage` in `client/pages/auth/shared.tsx` renders `AuthSplitLayout` with the application's `logo`, `name`, and the brand panel as `aside`, shown from the `xl` breakpoint up; change them there so all four pages follow. Each page passes its `title` and `description`, and the form's `labels`, from `t()` under `auth.*` in `client/locales/`. For a centred card without a panel, install `auth-centered-layout` from the UI Library and render `AuthCenteredLayout` in `AuthPage` instead.

### Wiring a form

Each form calls `onSubmit(values)` and renders `submitting`, `error`, and `fieldErrors`; links go in `footer` (and `forgotPasswordLink` on the login form):

```tsx
const login = usePasswordLogin();

<PasswordLoginForm
  error={login.error?.message}
  forgotPasswordLink={<Link to='/forgot-password'>{t('auth.forgotLink')}</Link>}
  labels={{ identifier: t('auth.identifier'), submit: t('auth.signIn') }}
  onSubmit={login.submit}
  submitting={login.isPending}
/>;
```

### Offering more than one sign-in method

The login page renders its form through `AuthMethods`: `methods` are tabs, `providers` are buttons below them. Two hooks fill both from the authenticators in use, so one an administrator adds or turns off in System settings › Authentication appears or goes away without a new build:

```tsx
import {
  useAuthenticatorSignInButtons,
  useAuthenticatorSignInMethods,
} from '@nocobase/app-plugin-authentication/client';

const methods = useAuthenticatorSignInMethods([
  {
    id: 'password',
    label: t('auth.password'),
    content: <PasswordLoginForm {...passwordProps} />,
  },
]);
const providers = useAuthenticatorSignInButtons();

return <AuthMethods methods={methods} providers={providers} />;
```

Both read the public `GET /api/authentication/signIn` once and never delay the password form. Pass your own entries as the argument; they come first, and one whose `id` is an authenticator's name replaces it. A type's form is loaded when it is shown. The buttons hook also says why a provider sent the person back without signing them in (the `error` in the address), and signs a person in without a click inside an identity provider's own app when the type supports it and the administrator turned it on: once, and not right after they signed out. Call it on the sign-in page only.

A provider entry has `id`, `label`, and either `onClick` or `href`, plus optional `icon` and `disabled`; from three providers on, the buttons become a row of icons when every one has an icon.

With the hooks, register `authentication()` without lists. A page that renders fixed entries instead names them in `client/plugins.ts`, so that System settings › Authentication reports the page as it is:

```ts
authentication({
  signInButtons: ['github'], // provider ids: a social authenticator's provider, an oidc authenticator's name, or the id in code
  signInMethods: ['ldap', 'platform-sso'], // the ids other plugins register their methods under
});
```

A declared list is complete: whatever it leaves out is reported as not shown, `[]` included. A method's id is the `id` its plugin passes to `signInMethodsToken.add()`, such as `ldap`; the settings page names it beside an entry it marks as not shown. Keep a list in step with the page. Keep the sign-in call of a button of your own in an application module such as `client/auth/<provider>/`, and have the button call it; see [adding sign-in methods](adding-sign-in-methods.md).

### The second step of a sign-in

While [two-factor authentication](authenticators.md#two-factor-authentication) is on, the password of a person who set it up is answered with a request for a code. `usePasswordLogin()` then opens the second step instead of refreshing the session, and until it is over `useAuthenticatorSignInMethods()` returns only the code form and `useAuthenticatorSignInButtons()` nothing. A page with these hooks needs no more than its heading:

```tsx
import { useTwoFactorChallenge } from '@nocobase/app-plugin-authentication/client';

const challenge = useTwoFactorChallenge();

<AuthPage
  title={challenge?.title ?? t('auth.signInTitle')}
  description={challenge ? '' : t('auth.signInDescription')}
>
```

A page without `useAuthenticatorSignInMethods()` shows no second step, so nobody who set up two-factor authentication gets past its password form: use the hook before turning it on. The step ends on another page, after a sign-in, with "Back to sign-in", and when the server no longer waits for the code. Call the client's `twoFactor.verifyTotp` and `twoFactor.verifyBackupCode` only from a page that does its password sign-in itself.

### Writing a custom form

Place custom forms in `client/components/auth/` and update the consuming page import. Preserve the original forms.

Compose the headless action instead of calling the client by hand:

```tsx
import { usePasswordLogin } from '@nocobase/app-plugin-authentication/client/actions';

const { submit, isPending, error } = usePasswordLogin();
await submit({ identifier, password });
```

- `usePasswordLogin` takes `{ identifier, password }`, routes an identifier containing `@` to email sign-in and anything else to username sign-in, then refreshes the session, or opens [the second step](#the-second-step-of-a-sign-in) when a code is asked for. It has no `isSuccess` and no redirect input: once the session is set, the login route's `GuestAuthentication` sends the person to the page's `?redirect=` path, or `/`.
- `usePasswordRegistration` takes `{ name, email, username, password }` (no redirect target) and exposes `isSuccess` after the request is accepted and the session refresh completes. This confirms neither account creation nor email delivery. Use the refreshed session for signed-in navigation. When still signed out, show neutral sign-in/recovery guidance: Better Auth may simulate success for an existing email. Never infer creation from a user object or `token: null`.
- `usePasswordResetRequest` takes `{ email }` and exposes `isSuccess`; it
  sends the user back to the application's `/reset-password` route.
- `usePasswordReset` takes `{ token, password }` and exposes `isSuccess`; show a success status and stop offering another submission when it is true.

`error` is `{ message, code? }`. `code` is the server's error code, such as `INVALID_EMAIL_OR_PASSWORD` or `ACCOUNT_DISABLED`, or `RATE_LIMITED` for a `429` and `NETWORK_ERROR` for a request that got no answer. `message` is written by the plugin, not the server: its localized text for a known code (from the plugin's `errors.*` locale keys), a rate-limit or network message, or a generic one. It is never Better Auth's English message or the status text, so show `error.message` as is and branch on `error.code`; a code the plugin does not know, such as one a custom Better Auth plugin adds, keeps its `code` with the generic message, and the page translates that code itself. For a call outside the headless actions, such as a `client.signIn.social()` or a custom endpoint, `useAuthenticationErrorResolver()` from `client/actions` turns the caught error into the same `{ message, code }`.

Navigation after success belongs to the form; the built-in forms use ordinary relative links and the router.

### Turning registration off

Set `auth.emailAndPassword.disableSignUp: true` in `config.yml`. The server then refuses password registration, and because `server/config/auth.ts` declares the section with `defineAuthConfig`, the value is published to the browser, where `useSignUpAvailable()` from `@nocobase/app-plugin-authentication/client` reads it. The templates' `PasswordLoginForm` hides its sign-up link and `client/pages/auth/register.tsx` redirects to `/login` while it returns `false`; no client configuration needs to change. Keep the registration page, form and route so that setting the value back restores registration.

If `server/config/auth.ts` still uses a plain `defineAppConfig`, the server refuses sign-up but the browser keeps showing it, and the plugin logs a warning at startup; switch it to `defineAuthConfig({ defaults: { ... } })`. A custom login form gates its link with `useSignUpAvailable()` or the form's `showSignUpLink` prop; do not hide a link with CSS. Verify that the link is gone, `/register` redirects, and a direct `POST /api/auth/sign-up/email` fails without creating an account; `pnpm nocobase config check --json` shows the published value under `public`. Other self-provisioning methods, such as social sign-in, need their own policy if the user intends to disable all account creation rather than password self-registration alone.

Password sign-in as a whole is `auth.emailAndPassword.enabled`, which an administrator can turn off on System settings › Authentication while another way to sign in is on. Sign-in by email and by username and password registration then stop at once. A sign-in page of your own leaves out its password form, and what only belongs to it, while `usePasswordSignInAvailable()` returns `false`; the default template's `client/pages/auth/login.tsx` does.

### Password reset

Configure application `mailers` through `defineMailersConfig` and optionally select one with `auth.passwordReset.mailer` through `defineAuthConfig`, set `app.publicOrigin` to the externally reachable origin, and explicitly set `auth.passwordReset.enabled: true`. Authentication creates its own sender from the application's mailer configuration, with bounded background work and separate SMTP connections, and chooses the mailer again for each email, so a mailer added or changed at runtime (such as the first email channel added on System settings › Notifications) is used without a restart; no notification plugin, mailbox plugin, host MailerProvider, delivery record or persistent retry queue is needed. The built-in password reset and email verification messages are written in the language of the request, English when there is no text for it; `auth.passwordReset.template` can override the reset message in TypeScript. Automatic recovery is off by default. Every password reset, through the automatic sender or a custom one, revokes old sessions and disconnects realtime, unless `emailAndPassword.revokeSessionsOnPasswordReset` explicitly says otherwise. A link issued before the password last changed, by the user or an administrator, no longer works. A custom `emailAndPassword.sendResetPassword` takes precedence and remains available when the switch is absent; explicit `passwordReset.enabled: false` or disabled password sign-in closes every reset endpoint, including custom senders. Invalid explicit `auth.email` fails configuration checks, even when a custom sender takes precedence; failures and unknown submissions never trigger a fallback or resend. See [authentication email configuration](authentication-email.md) for deployment examples, environment variables and legacy migration. See [user lifecycle and deployment](user-lifecycle-and-deployment.md) for other email callbacks. The public `GET /api/authentication/capabilities` endpoint reports whether password reset is available; use `usePasswordResetCapability()` to show the forgot-password link only when the server returns `true`, and keep direct page access closed while it is false or unknown.

## Testing components

Component tests stub the client rather than a network. Register a fake under
`authenticationClientToken` whose `getSession()` resolves the session you
want, mount `AuthenticationProvider`, and render the component. Tests of the
auth pages mock the `client/actions` module instead, asserting what `submit`
was called with. The template's own client tests show both patterns.

Reset requests always use an account-independent limit of three per minute per client, and three per minute per email address however many clients ask. The production authentication route passes the host's real connection peer to `Auth.handler`; headers alone cannot identify a client. Forwarded addresses are considered only through explicitly configured `auth.advanced.ipAddress.trustedProxies` and `ipAddressHeaders`, with the actual peer anchoring the chain. Without trusted connection metadata, including direct server API calls, requests share a conservative bucket. A custom HTTP mount forwards `{ clientAddress: getClientAddress(context) }` to `Auth.handler`, using `getClientAddress` from `@nocobase/app-server/router` rather than reading forwarding headers itself.

Automatic recovery requires `app.publicOrigin` (or `APP_PUBLIC_ORIGIN`) to be configured so credential links cannot be derived from a client-controlled `Host`. A direct `Auth` consumer supplies a static HTTP(S) `baseURL` without credentials, query or fragment, or Better Auth's explicitly restricted `baseURL.allowedHosts`. Existing custom senders retain their prior configuration behavior and remain responsible for their own link policy.

### Registration feedback and defaults

The Default template defaults to `emailAndPassword.autoSignIn: true`: a new account signs in immediately, and an existing email returns an explicit error. This exposes whether an email is registered, as in Better Auth’s default flow. Applications requiring email enumeration protection can explicitly keep `autoSignIn: false` and require email verification (`emailAndPassword.requireEmailVerification`), or configure `emailAndPassword.onExistingUserSignUp` to notify the email owner. While verification is required and the code sets no `emailVerification.sendVerificationEmail`, the plugin sends the verification email itself, in English and Chinese, through the mailer password reset selects (`auth.passwordReset.mailer`, otherwise the default) with the link built from `app.publicOrigin`; a code callback takes precedence. Existing explicit configuration overrides the template default and is never migrated automatically. `defineAuthConfig` warns at startup when password registration is allowed with automatic sign-in off and neither verification nor an existing-user callback.

Unsigned-in registration responses need neutral feedback and a sign-in or recovery link. Show verification instructions only for an actual configured flow, and promise an email only when the application can confirm it was sent. The templates do not publish verification or notification settings and therefore make no email-delivery promise.

## The settings pages

The plugin registers two settings pages; the application declares neither and keeps no copy of them.

- **Authentication**, System settings › Accounts (`/settings/authentication`), behind `pageAccess('settings.authentication')`; its data takes the `read` action of the `authentication.settings` settings item. It reads `GET /api/authentication/settings` and has two tabs.
  - **Authenticators** lists every way to sign in or to call the API on the left, email and password first, and shows the chosen one's settings on the right; the page's address holds the choice (`?item=`). A row shows only its state, icon, title and menu. A method there is one of is titled by its type; an authenticator there can be several of, such as OIDC or social, by its `label`, else by its `name`, never by its social provider. The name stands beside the title on the right when they differ. A new social sign-in takes its `name` and `label` from the chosen provider until they are typed. The `label` is also the button's text; without one, an OIDC button shows the `name` in words and a social one the provider's name. `+` adds a social, OIDC or other plugin's authenticator there, with the callback URL to register, and "Test connection", at the top, tries what is typed before it is saved. The switch at the top turns a method on or off at once, without a restart and apart from unsaved changes, as the menu of its row does. Everything else, including the switches inside a form such as sign-in with a username and bearer token access, is saved or discarded from the bar at the end of the form. The page offers no way back to the deployment's own settings of an authenticator changed here; `PATCH` with `restore: true` does that ([routes](authenticators.md#manage-them-over-http)). The menu of its row deletes one saved here, except while something else uses it. A provider configured in code is shown read-only, with the settings it lacks from the response's `incompleteProviders`. Two-factor authentication follows email and password, off until it is turned on; its description links to Account and security, where people set it up. Passkeys are not listed.
  - **Sessions & security** holds the session lifetime, storage and rate limiting.
  - Email and password has three parts: sign-in by username and password length; registration and invitations; and password recovery. Turning it off closes sign-in by email and username and password registration, hides the form on the sign-in page and keeps passwords, usernames and settings.
  - The last way to sign in cannot be turned off, restored to off or deleted: the server refuses it with `400` `AUTHENTICATION_LAST_SIGN_IN_METHOD`. Only a method people can use by itself on the sign-in page counts, so command line sign-in, bearer tokens and API keys do not.
  - What a setting lacks, such as a mailer or the public address, is said in its own row. Whoever is also granted the `configure` action changes the settings in place, saved into the configuration store and applied to new requests without a restart (Better Auth is rebuilt from the new options; signed-in sessions stay). A setting an environment variable, the code or `config.locked` fixes cannot be changed here and names what sets it; to change it, change the deployment. While the application keeps no configuration store, or for whoever lacks `configure`, every setting shows as text: Sessions & security names each value's source, Authenticators does not. An authenticator's settings never show where the authenticator itself comes from.
  - Turning on email verification is refused until something can send the email: a mailer with `app.publicOrigin` set, or `emailVerification.sendVerificationEmail` in code. Turning password recovery on is refused the same way. The mailer select follows the default mailer unless another is chosen; without any mailer or other sender, the mailer row shows only a link to `/settings/notifications?add=email`, and email verification and the invitation emails row show the same link. Signing keys, cookie attributes, username rules (which the page does not show), OAuth token encryption and a custom reset sender stay in code and configuration.
  - `/settings/authentication/passkey`, opened by its address, builds a prompt an administrator copies to a development agent, for `passkey()` from `@better-auth/passkey`, with the migration from [Enabling an official Better Auth plugin](better-auth-plugins.md#passkeys). `/settings/authentication/sso`, the former single sign-on guide, leads to the Authenticators tab.
  - An authenticator in use that the sign-in page does not show says so: a provider configured in code, or any provider once the application declares `authentication({ signInButtons })`, unless it is named there, and an enabled method of another plugin with a sign-in entry, such as LDAP, once the application declares `authentication({ signInMethods })` without it.
- **Account and security**, Personal settings › Account (`/me/security`), for every signed-in person. It shows the username and email, changes the password (with "Sign out of other devices"), links or unlinks the single sign-on and social providers `GET /api/authentication/providers` lists, and, last, lists signed-in devices with sign-out for one or all others; the last way to sign in cannot be unlinked. A provider an authenticator configures shows the name it has on the sign-in page (`label`) and the `icon` its type registers in the browser. A section each authenticator type in use brings, such as the one for setting up two-factor authentication, comes from `<AuthenticatorSecurityPanels client user accounts />`, above the devices. It calls only Better Auth's `changePassword`, `listSessions`, `revokeSession`, `revokeOtherSessions`, `listAccounts`, `linkSocial` (Better Auth 1.7.21 registers `genericOAuth()` providers as social providers, so they link the same way) and `unlinkAccount`, which act on the session's own user. A password counts as a remaining way to sign in only while password sign-in is on, which the page reads from `GET /api/authentication/capabilities`; while it is off, `POST /api/auth/unlink-account` also refuses to unlink the last account of a provider in use.

Replace a page as a whole, keeping its route, path and permission:

```ts
// client/plugins.ts
authentication({
  settingsComponentLoader: () => import('./pages/settings/authentication.js'),
  accountSecurityComponentLoader: () => import('./pages/me/security.js'),
}),
```

or pass `routeComponentOverrides` to the runtime with `AUTHENTICATION_SETTINGS_ROUTE_ID`, `AUTHENTICATION_SSO_GUIDE_ROUTE_ID`, `AUTHENTICATION_TWO_FACTOR_GUIDE_ROUTE_ID`, `AUTHENTICATION_PASSKEY_GUIDE_ROUTE_ID` or `ACCOUNT_SECURITY_ROUTE_ID` from `@nocobase/app-plugin-authentication/client`. A replacement reads the same routes; it must not show any value the settings route does not return. The three guides are child routes of Authentication, so a replacement of that page ends with `<Outlet />` from `react-router`; without it, opening a guide changes the address but shows nothing.

Another plugin adds a row to the sign-in methods list on the server with `signInMethodsToken` (see the plugin's SKILL.md); the page needs no change.
