# @nocobase/app-plugin-auth-ldap

Sign in to a NocoBase application with an LDAP directory or Microsoft Active Directory account. The directory checks the password; NocoBase links the directory user to a NocoBase user by a stable identifier, creates the user on first sign-in when allowed, keeps the name and email current, and can give permission sets by directory group. The session is an ordinary Better Auth session, so everything that works for password sign-in (protected routes, sign-out, disabled accounts, the sign-in rate limit) works the same way.

The plugin is not preinstalled, and registering it changes nothing by itself. There are two ways to configure a directory:

- **LDAP authenticators**, for new applications and for more than one directory. An administrator adds them on System settings › Authentication, and each has its own servers, sign-in address and linked accounts. See [LDAP authenticators](#ldap-authenticators).
- **The `ldap` configuration section** with `ldap(runtime)` in `server/config/auth.ts`, for one directory. Applications that already use it keep working without a change. See [Add it to an application](#add-it-to-an-application).

## How it works

1. The sign-in page posts the user name and password to `POST /api/auth/sign-in/ldap`.
2. The plugin connects to the first configured server that answers, over LDAPS or StartTLS, and binds as the service account. A server that refuses the connection or does not answer moves on to the next one; a TLS failure or an LDAP answer does not, and an unencrypted server is never tried after an encrypted one.
3. It searches the user search base with the user filter, in which the typed name is escaped (RFC 4515). Exactly one entry must match.
4. It binds as the user's own DN with the typed password, which proves it. An empty password is refused before anything is sent, because many servers treat it as an anonymous bind that succeeds. Only then does it refuse an Active Directory account whose `userAccountControl` has `ACCOUNTDISABLE`, and read the user's groups, as the service account again.
5. It finds the NocoBase user linked to the directory identifier (`account.providerId = ldap`, `account.accountId = objectGUID`), or one to link or create as configured, and decides everything that could refuse the sign-in before writing anything: the local user's state (deleted, disabled, a service account), conflicting matches, the application's `onBeforeSignIn()` checks and whether the permission sets to assign exist. A sign-in refused there changes nothing.
6. It writes in one database transaction: for an existing user it locks the user's row, checks the user's state and links again under the lock, matches it again with `users.linkExistingBy` before a new link (a user who no longer matches, or a matcher that now names someone else, refuses the sign-in), links the user when needed, replaces the permission sets of their groups and updates the profile; a new user is inserted with its link and its permission sets, and an account hook that declines the link refuses the sign-in without leaving the user behind, as does a user hook that declines the profile update. Any failure inside rolls all of it back and answers an error. The reads and writes go through the authentication plugin's `Auth.withTransaction()`, so the authentication plugin's database hooks apply to them. After the commit, Better Auth creates the session and sets its cookie, and `onSignIn()` listeners hear about the completed sign-in. Should the authentication plugin's session hooks refuse the session at that point (an account disabled in the meantime, for example), the sign-in answers that refusal without a cookie, and the user, link, permission sets and profile it committed stay as they are.

Every refusal by the directory (unknown user, wrong or empty password, disabled account, more than one match) answers the same `401 INVALID_USERNAME_OR_PASSWORD`; the reason is written to the `auth-ldap` server log only. Groups are read only after the password is proven, so an account-dependent group lookup failure reaches nobody without the password. A directory that cannot be used answers `503 LDAP_UNAVAILABLE`, and the log names the step and an error code. The response sets the session cookie and returns the user; it never carries the session token, and it is marked `Cache-Control: no-store`. The bind password and the user's password are never logged or returned. Log lines hold the typed user name (control characters replaced, cut to 128 characters; a user principal name such as `alice@corp.example.com` is an email-shaped name), directory identifiers, user ids and error codes, never a server's diagnostic text or an exception message; they follow the application's logging configuration and retention. The response time still depends on what the directory does for a name (an unknown name skips the user bind), so keep Better Auth's rate limit on.

Each sign-in and connection test has an overall deadline (`deadline`, 20 seconds by default) across every server, bind and page of a group search: no directory operation starts after it, and one still running when it passes is abandoned. Closing the connection afterwards waits up to one more second for the unbind, then destroys the socket when it is still open (best effort: only when the client exposes it), and the connection test's host name lookups are given at most the connection timeout but are not cancelled in the background. Referrals are never followed: a referral answer fails the operation. A user search ignores continuation references, so a user only another server holds is not found. Group membership must be complete or the sign-in fails with `503 LDAP_UNAVAILABLE` and changes nothing: a group search that returns continuation references, or a ranged membership attribute (Active Directory's `memberOf;range=…`) whose ranges do not start at 0, leave a gap, overlap, hold another number of values than they name or a blank value, appear more than once in one answer, come with continuation references or do not end with `*`, counts as incomplete. When Active Directory returns references to its application partitions, set `groups.searchBase` to the container that holds the groups. LDAP checks happen at sign-in; disabling an account in the directory does not end the sessions it already has.

## LDAP authenticators

Register the plugin with `pnpm nocobase plugin register auth-ldap`. System settings › Authentication then offers the type **LDAP / Active Directory** under **Add authenticator**. No code is needed: no `ldap(runtime)`, no `methods` entry on the sign-in page, and the `ldap` section stays off. The sign-in page shows every enabled authenticator as soon as it is saved, provided the page renders the authenticators of the authentication plugin, as the application template's does.

The form asks for the directory type, one or more servers (tried in order), the service account, the user search base, the attributes to read and what happens to new and existing users. **Test connection** checks what is typed before it is saved; all LDAP authenticators together allow a few tests a minute. A directory user signs in at `POST /api/auth/sign-in/ldap/<name>`, with the same body and answers as `/sign-in/ldap`.

An authenticator can also be deployed in `config.yml`, as an entry of `auth.authenticators`:

```yaml
auth:
  authenticators:
    head-office:
      type: ldap
      label: Head office
      directoryType: activeDirectory
      url: [ldaps://dc1.corp.example.com, ldaps://dc2.corp.example.com]
      bindDn: CN=svc-nocobase,OU=Service Accounts,DC=corp,DC=example,DC=com
      userSearch: { base: 'DC=corp,DC=example,DC=com' }
      attributes: { id: objectGUID }
    factory:
      type: ldap
      label: Factory
      directoryType: openldap
      url: [ldap://ldap.factory.example.com]
      userSearch: { base: 'ou=people,dc=factory,dc=example,dc=com' }
      attributes: { id: entryUUID }
```

Keep the bind password out of `config.yml`: map an environment variable to it in `server/config/auth.ts`.

```ts
env: {
  HEAD_OFFICE_LDAP_PASSWORD: envString(
    'authenticators.head-office.bindPassword',
  ),
},
```

An entry takes the settings [below](#settings), with these differences:

- `url` is always a list, and `attributes.id` is always set, so that changing the directory type never changes how people are recognized.
- An `ldap://` server uses StartTLS without a setting. Only a deployment can turn that off, with `startTls: false` and `allowInsecureTransport: true`, for a test directory.
- The entry's name is its `providerId`: accounts are linked under it, so it cannot be the name of another sign-in method. `providerId`, `labels` and the `LDAP_*` environment variables do not apply.
- The page changes the settings it shows. Group mappings (`groups`), client certificates, timeouts, `userDnTemplate`, `userSearch.scope` and `attributes.phone` are set in the deployment only and stay as they are when the page saves. The page accepts the CA certificate as text only, never as a file path.

Changing the external ID attribute of an authenticator with linked accounts asks for confirmation. Deleting the authenticator makes a linked sync source unavailable until the same authenticator is restored.

## Sync users and departments

With `@nocobase/app-plugin-user-sync` in the application, an optional peer, System settings › User sync offers the source type **LDAP / Active Directory**. It reads the users and organizational units of a directory, and the administrator previews every change before it is written. Without that plugin nothing else changes: the application builds, starts and signs in as before.

```bash
pnpm nocobase plugin register user-sync
```

A source uses an LDAP authenticator, or a connection of its own for a directory nobody signs in with. With an authenticator:

- People are recognized by the external ID attribute of the authenticator, so whoever is synced first signs in to the same user later, and the other way round. Changing that attribute stops the source until it is changed back.
- The attributes, `users.syncName`, `users.syncEmail` and `users.defaultPermissionSets` of the authenticator apply. `users.autoCreate` and `users.linkExistingBy` do not: the source has settings of its own for them.
- The authenticator may be turned off. Without a service account the directory is read anonymously, which most directories refuse.

| Setting     | Meaning                                                                                                                                                                                                                                     |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Base DN     | Where users and departments are read, with everything below it. The default is the user search base of the authenticator. The entry itself is not a department                                                                              |
| User filter | Which entries are users. The default finds everybody who can sign in through the authenticator, or every user of the directory type. A filter with `{{username}}` belongs to the authenticator; here it stands for any user, without a name |

What is read:

- **Departments** are the organizational units (`organizationalUnit`), recognized by `objectGUID` or `entryUUID`. A container such as `CN=Users` is no department: units below it move up to the next unit, and people directly in it belong to none. A person belongs to the unit their entry is in.
- **Disabled people** (Active Directory only) are not created. One who already has an account is pointed out in the preview, and the account is never disabled.
- **Referrals** are never followed. Active Directory's own partitions are left out; any other part of the directory that another server holds is listed as unreadable, and that sync reports nobody as missing. Add a source for that server to sync it, such as for a child domain.
- **All or nothing.** The directory is read in pages of 500 entries. A size limit of the server, a lost connection or ten minutes without an end stop the sync with the reason and change nothing. One sync takes at most 10,000 users and 2,500 departments: split a larger directory into several sources with different base DNs, or narrow the user filter.

The service account must be allowed to read the units, the users and their attributes below the base DN. A directory hides what it does not allow, so an entry the service account cannot see looks as if it did not exist.

### Move from the `ldap` section to an authenticator

Accounts are linked under the provider id of the section (`providerId`, `ldap` by default). An authenticator **with that same name** and the same directory signs the same people in to the same NocoBase users; one with another name creates new links, and so new users unless `users.linkExistingBy` matches them. The page warns and asks for confirmation when a new authenticator takes that name while the section is in use. Keep the same `attributes.id`. Then set `ldap.enabled` to `false`: until then the sign-in page keeps the application's own LDAP tab, which signs in to the same accounts, in place of an authenticator with the tab's id.

## Add it to an application

This section and the next ones use the `ldap` configuration section, for one directory.

Register the plugin, which adds it to `server/plugins.ts` and `client/plugins.ts` and declares its `ldap` configuration section in `server/config/ldap.ts` and `server/config/index.ts`:

```bash
pnpm nocobase plugin register auth-ldap
```

An application that registered the plugin before the command added the section gets it by running the command again.

Add the sign-in endpoint to `plugins` in `server/config/auth.ts`, beside the application's `authenticators`. `ldap(runtime)` takes the runtime the configuration factory is given, through which it reaches this application's LDAP settings on every request, so turn `defaults` into a function when it is an object:

```ts
import { ldap } from '@nocobase/app-plugin-auth-ldap/server';

const auth = defineAuthConfig({
  defaults: (runtime) => ({
    plugins: [
      username({ displayUsername: false }),
      apiKey(),
      ldap(runtime) /* , … */,
    ],
    // …
  }),
});
```

Create `ldap(runtime)` in each application's own `server/config/auth.ts`, never once for several applications. An `ldap(runtime)` only ever serves the application whose runtime it was given: an application with the LDAP server plugin refuses to start, even with LDAP off, when any plugin with the id `ldap` in `auth.plugins` is not one made with its runtime (made without a runtime, for another application, or another plugin borrowing the id), and any other application that is handed one answers its LDAP sign-in with `404 LDAP_SIGN_IN_DISABLED` before anything reaches a directory or its database, logs why at startup, and keeps its other sign-in methods. With `ldap.enabled` on, the application refuses to start while `auth.plugins` holds no `ldap(runtime)` or more than one. Without `ldap(runtime)`, the endpoint does not exist and System settings › Authentication shows the method as not configured.

Offer the method on the sign-in page. The page belongs to the application; in the application templates it is `client/pages/auth/login.tsx`, where another entry in the list passed to `useAuthenticatorSignInMethods()` reuses the password form. Keep it inside that list rather than adding it to the result: the hook then leaves out an authenticator with the same id, so an [authenticator named `ldap`](#move-from-the-ldap-section-to-an-authenticator) does not show a second tab. A page made from an earlier template has no such hook and lists its `methods` itself:

```tsx
import {
  useLdapLogin,
  useLdapSignInMethod,
} from '@nocobase/app-plugin-auth-ldap/client';

const ldapMethod = useLdapSignInMethod();
const ldapLogin = useLdapLogin();
// …
const methods = useAuthenticatorSignInMethods([
  { id: 'password' /* … */ },
  ...(ldapMethod.available
    ? [
        {
          id: 'ldap',
          label: ldapMethod.label,
          content: (
            <PasswordLoginForm
              error={ldapLogin.error?.message}
              labels={{
                // The password form's labels, with the directory's own name for the user name field.
                /* …, */
                identifier: ldapMethod.usernameLabel,
              }}
              onSubmit={({ identifier, password }) =>
                ldapLogin.submit({ username: identifier, password })
              }
              submitting={ldapLogin.isPending}
            />
          ),
        },
      ]
    : []),
]);
```

`useLdapSignInMethod()` reads the public `ldap.enabled`, `ldap.label`, `ldap.labels` and `ldap.directoryType` fields, so the tab appears only while the server accepts LDAP sign-in. It also returns `usernameLabel` ("Directory user name") and `usernamePlaceholder`, translated, for a form that shows a placeholder: `name, name@domain or DOMAIN\name` for Active Directory and `user ID (uid)` for OpenLDAP, after `ldap.directoryType`, which is published too (whenever it is configured, LDAP on or off), because the field takes a directory name rather than a local user name or email. `useLdapLogin()` posts to the endpoint, refreshes the session, and turns every error into a message in the person's language.

Then declare the tab in `client/plugins.ts`, where the application registers the authentication plugin, so that System settings › Authentication knows the sign-in page renders it:

```ts
authentication({ signInMethods: ['ldap'] }),
```

The Authentication page then lists the tab under "Sign-in page contents" by the name configured below. While LDAP is enabled and the application declares other methods only, the page lists it as "enabled, but your sign-in page doesn’t show it". An application that declares no `signInMethods` at all keeps the earlier behavior, in which every enabled method with a sign-in entry counts as shown.

Name the method after the directory people know, such as `Contoso AD` or `OpenLDAP`, rather than leaving the generic "LDAP" (`LDAP 登录` in Chinese). `ldap.label` is one name for everybody; `ldap.labels` gives one name per locale, from `en-US`, `zh-CN`, `zh-TW`, `ja-JP`, `es-ES`, `pt-BR`, `fr-FR`, `de-DE`, `vi-VN`, `id-ID`, `ko-KR` and `ru-RU`. The sign-in page shows the `labels` name for the person's locale, else one for the same language in another region (not between Simplified and Traditional Chinese), else `label`, else the `en-US` name, else the translated "LDAP"; blank names count as absent. (Configuration publishes only single values to the browser, so the per-locale names have a key of their own.)

```yaml
ldap:
  label: Contoso AD # one name for everybody
  labels: # or one per locale
    en-US: Contoso AD
    zh-CN: Contoso AD 登录
```

Do not give an LDAP tab the name of a cloud sign-in such as "Google" or "Microsoft": people expect those to be buttons that redirect to the provider, while this tab takes their directory password on the page itself. To sign people in with Google Workspace or Microsoft Entra ID accounts, use OpenID Connect through Better Auth's `genericOAuth()` instead.

System settings › Accounts › Authentication then lists "LDAP / Active Directory" as enabled while `ldap(runtime)` is installed and `ldap.enabled` is on, and names its sign-in page entry after `ldap.label` and `ldap.labels`. Its details page shows the effective settings (servers as scheme, host and port only, never the bind password) to whoever may read the `authentication.settings` settings item. The connection test on that page needs a separate permission, `authLdap.directory` `testConnection` (System settings › Roles and permissions), because it binds the service account and searches the directory; it is hidden without it, limited to six tests per person in a fixed one-minute window that starts with their first test (`429` with `Retry-After: 60` beyond; a burst can therefore straddle two windows), counted in the application's caching service, so every instance that shares its store (such as Redis) shares the limit (give applications that share one backend their own caching namespace), and recorded in the audit log without the user name looked up or the result. Both routes and the page can be ejected (`authLdapGetSettings`, `authLdapTestConnection`, `ldapSettings`).

## Connect to Active Directory

```yaml
# config.yml
ldap:
  enabled: true
  label: Contoso AD
  url:
    - ldaps://dc1.corp.example.com
    - ldaps://dc2.corp.example.com
  tls:
    ca: /etc/nocobase/corp-root-ca.pem
  bindDn: CN=svc-nocobase,OU=Service Accounts,DC=corp,DC=example,DC=com
  userSearch:
    base: OU=Staff,DC=corp,DC=example,DC=com
```

```bash
LDAP_BIND_PASSWORD=…   # the service account's password; keep it out of config.yml
```

- **Ports.** LDAPS is 636; LDAP with StartTLS is 389 (`url: ldap://…` and `startTls: true`). The plugin refuses a plain `ldap://` server without StartTLS, because the user's password would cross the network in clear text; `allowInsecureTransport: true` accepts it for a test directory only. Windows Server 2019 and 2022 domain controllers accept a simple bind over plain LDAP by default; one that requires LDAP signing (the default of new Windows Server 2025 domains) refuses it, which the connection test reports as `strongerAuthRequired`. The global catalog (3268/3269) works too, but returns only partial attributes.
- **URLs.** Each URL is a scheme, a host and an optional port. A URL with a user name, a password, a path, a query or a fragment is refused, and the settings page shows servers rebuilt from those parts only.
- **Certificates.** `tls.ca` is the PEM text or file of the CA that issued the domain controllers' certificates; the system CAs are used without it. The file is read again whenever its size or modification time changes, so a CA replaced at the same path applies without a restart. The URL's host must match the certificate, for LDAPS and StartTLS alike; set `tls.serverName` when the URL names the server another way, such as by IP. `tls.rejectUnauthorized: false` turns the check off and, like plain LDAP, needs `allowInsecureTransport`.
- **Service account.** An ordinary domain user with no special rights is enough: authenticated users may read users, their `memberOf` and the group objects by default. Give it a password that does not expire. Leaving `bindDn` out searches anonymously, which Active Directory does not allow by default.
- **User names.** The default filter `(&(objectCategory=person)(objectClass=user)(|(sAMAccountName={{username}})(userPrincipalName={{username}})))` accepts `alice`, the user principal name stored on the account (`alice@corp.example.com`), and `CORP\alice`. A `name@domain` the account does not store is not found, although Windows itself accepts the implicit `sAMAccountName@dnsdomain`. The `CORP\` part is dropped without being checked, so in a forest of several domains `OTHER\alice` finds whoever the filter finds as `alice` in the search base: search one domain, or match a stored name. To admit only members of one group, add `(memberOf:1.2.840.113556.1.4.1941:=CN=NocoBase Users,OU=Groups,DC=corp,DC=example,DC=com)` inside the outer `(&…)`.
- **Identity.** Users are linked by `objectGUID`, which survives renames and moves between organizational units. `attributes.id` takes `objectGUID` or `entryUUID` only; other attributes, the DN (which changes on a rename and may later name another entry) and binary ones such as `objectSid` among them, are refused. Do not change `attributes.id` or `providerId` after the first sign-in: existing links would no longer match. Give another directory its own `providerId`. A `providerId` another sign-in method of the authentication section uses for its accounts is refused: `credential` (password sign-in), a configured social provider (even a disabled one, whose accounts keep their links, or one configured by a function, which is not called), or a `genericOAuth()` or `sso()` provider the configuration declares; keep it apart from providers an application registers at run time as well.

## Connect to OpenLDAP

```yaml
ldap:
  enabled: true
  directoryType: openldap
  url: ldap://ldap.example.org
  startTls: true
  tls:
    ca: /etc/nocobase/ldap-ca.pem
  bindDn: cn=nocobase,ou=services,dc=example,dc=org
  userSearch:
    base: ou=people,dc=example,dc=org
  groups:
    searchBase: ou=groups,dc=example,dc=org
```

With `directoryType: openldap` the defaults become `(&(objectClass=inetOrgPerson)(uid={{username}}))`, `entryUUID` as the identifier, `uid`, `mail` and `cn`, and groups found by searching `(&(objectClass=groupOfNames)(member={{dn}}))`. A group search filter of your own is authorization policy the administrator writes: the plugin requires it to use `{{dn}}` or `{{username}}`, but it cannot check that the filter really restricts the result to the user's groups. Prefer a filter on the member's DN, `{{dn}}`. `{{username}}` is the user name attribute the directory returned for the entry that proved the password (`attributes.username`), never the name that was typed; when the entry has no such value, the sign-in fails rather than search with something else. A directory without a service account can bind the user directly with `userDnTemplate: uid={{username}},ou=people,dc=example,dc=org`, in which the typed name is escaped for a DN (RFC 4514); users must then be able to read their own entry, and their groups unless `groups.mode` is `none`.

## Client certificates (mutual TLS)

A directory that demands a client certificate, such as Google Workspace Secure LDAP, gets one with `tls.cert` and `tls.key`, each PEM text or the path of a PEM file, and `tls.passphrase` for an encrypted key. They are presented on LDAPS and StartTLS alike, to every configured server. The key and the passphrase are secrets: set them through `LDAP_TLS_KEY` and `LDAP_TLS_PASSPHRASE` (or files only the application can read) rather than `config.yml`; no route, log line or configuration issue ever contains them, and the details page shows only that a client certificate is set. Like the CA, the files are read again when their size or modification time changes, so a renewed certificate at the same paths applies without a restart; a replacement is checked like the configuration (every block a certificate, the key readable and the certificate's own, together a usable TLS context) before it is used, and until it passes, connections fail with "cannot be read" rather than presenting it.

```yaml
ldap:
  tls:
    cert: /etc/nocobase/ldap-client.crt
    key: /etc/nocobase/ldap-client.key # or LDAP_TLS_KEY with the PEM text
```

With LDAP on, `tls.cert` and `tls.key` must be set together, each must read and hold PEM (every block of `tls.cert` a certificate, the first one the client's, followed by any intermediates), the key must read with `tls.passphrase` when it is encrypted and be the certificate's own key, and together they must make a TLS context; otherwise the configuration is refused. A server that names the problem with a certificate alert (certificate required, unknown CA, bad, expired, revoked or unsupported certificate) fails the connection at once, since every server of a directory demands the same certificate; the connection test reports it in the TLS step as "may demand a client certificate" when none is configured, or as refusing the one presented. Many servers just close the connection during the handshake instead (with TLS 1.3, before the first answer), which looks like an ordinary network failure: the next server is tried as usual, and only when every server has failed that way does the test name the client certificate as a possible cause.

### Google Workspace Secure LDAP

Documented from Google's Secure LDAP documentation, not tested against a real Google Workspace tenant; run the connection test with a user name before turning LDAP on.

1. Secure LDAP needs a Google Workspace or Cloud Identity edition that includes it (such as Business Plus, Enterprise, Education Standard or Plus, Cloud Identity Premium).
2. In the Admin console, Apps › LDAP › Add LDAP client. Give it access to verify user credentials and read user information for the organizational units that may sign in, and read group information when directory groups map to permission sets.
3. Download the client certificate (a `.crt` and a `.key`, valid for three years), and switch the client's service status on.
4. Configure the plugin: `url: ldaps://ldap.google.com:636` (the server certificate comes from a public CA, so no `tls.ca`), `tls.cert` and `tls.key` from the download, `directoryType: openldap`, and `userSearch.base` your domain as a DN, such as `ou=Users,dc=example,dc=com`. Leave `bindDn` out: the certificate identifies the client. Should your setup require a bind, generate access credentials for the LDAP client and use them as `bindDn` and `LDAP_BIND_PASSWORD`.
5. Users are found by `uid`, the part of their email before `@`; set `userSearch.filter` to `(&(objectClass=person)(mail={{username}}))` to sign in with the full email instead. Check in the connection test that the user entry has the identifier in `attributes.id` (`entryUUID`); a user without one cannot sign in.
6. Groups: Google publishes groups as `groupOfNames` entries with `member` under `ou=Groups`, and the users' `memberOf`; set `groups.searchBase` to `ou=Groups,dc=example,dc=com` for the default group search, or `groups.mode: memberOf`. Membership of nested groups is not expanded (`groups.nested` is Active Directory only), and only groups the LDAP client may read are returned.

## Settings

Every setting lives in the `ldap` section of the configuration, or in the entry of an [LDAP authenticator](#ldap-authenticators). The environment variables in the second column set the most common ones; `pnpm nocobase config env` lists them.

| Setting                                         | Environment                          | Default                                  | What it does                                                                                                                                                   |
| ----------------------------------------------- | ------------------------------------ | ---------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `enabled`                                       | `LDAP_ENABLED`                       | `false`                                  | Turns LDAP sign-in on; the endpoint answers `404 LDAP_SIGN_IN_DISABLED` while it is off                                                                        |
| `label`, `labels`                               |                                      | the translated "LDAP"                    | The method's name on the sign-in page: one for everybody, or one per locale (see above)                                                                        |
| `directoryType`                                 | `LDAP_DIRECTORY_TYPE`                | `activeDirectory`                        | `activeDirectory` or `openldap`; picks the defaults of everything below                                                                                        |
| `url`                                           | `LDAP_URL` (comma-separated)         |                                          | One or more `ldap://` or `ldaps://` URLs, tried in order while a server cannot be reached                                                                      |
| `startTls`                                      | `LDAP_START_TLS`                     | `false`                                  | Upgrades `ldap://` connections with StartTLS before anything is sent                                                                                           |
| `allowInsecureTransport`                        | `LDAP_ALLOW_INSECURE_TRANSPORT`      | `false`                                  | Accepts plain `ldap://` without StartTLS and unchecked certificates; only for a test directory                                                                 |
| `tls.ca`                                        | `LDAP_TLS_CA`                        | system CAs                               | PEM text or file of the CA certificates to trust                                                                                                               |
| `tls.rejectUnauthorized`                        | `LDAP_TLS_REJECT_UNAUTHORIZED`       | `true`                                   | Refuses certificates the CAs do not vouch for; `false` needs `allowInsecureTransport`                                                                          |
| `tls.serverName`                                |                                      | the URL's host                           | The name to check the certificate against                                                                                                                      |
| `tls.cert`, `tls.key`, `tls.passphrase`         | `LDAP_TLS_CERT`, `LDAP_TLS_KEY`, …   |                                          | A client certificate for a directory that demands one; the key and its passphrase are secrets (see above)                                                      |
| `connectTimeout`, `timeout`                     | `LDAP_CONNECT_TIMEOUT`, …            | `5000`, `10000`                          | Milliseconds for the connection to one server, and for each LDAP operation                                                                                     |
| `deadline`                                      |                                      | `20000`                                  | Milliseconds the directory work of one sign-in or connection test may take                                                                                     |
| `bindDn`, `bindPassword`                        | `LDAP_BIND_DN`, `LDAP_BIND_PASSWORD` | anonymous                                | The service account that searches for users; the password is a secret and never returned                                                                       |
| `userSearch.base`                               | `LDAP_USER_SEARCH_BASE`              |                                          | Where the user search starts                                                                                                                                   |
| `userSearch.filter`                             | `LDAP_USER_SEARCH_FILTER`            | per directory type                       | Finds one user; `{{username}}` is the typed name, escaped                                                                                                      |
| `userSearch.scope`                              |                                      | `sub`                                    | `sub` (the whole subtree) or `one` (direct children)                                                                                                           |
| `userDnTemplate`                                |                                      |                                          | Binds the user directly instead of searching first                                                                                                             |
| `attributes.id`                                 |                                      | `objectGUID` / `entryUUID`               | The stable identifier users are linked by: `objectGUID` or `entryUUID`                                                                                         |
| `attributes.username`, `email`, `name`, `phone` |                                      | per directory type                       | Read from the entry; NocoBase users have no phone field, so `phone` only reaches sign-in listeners                                                             |
| `users.autoCreate`                              | `LDAP_AUTO_CREATE_USERS`             | `true`                                   | Creates a NocoBase user on first sign-in; off, only linked or matched users sign in (`403 LDAP_USER_NOT_PROVISIONED`)                                          |
| `users.linkExistingBy`                          |                                      | `[]`                                     | Links an existing NocoBase user with the same `username` and/or `email` on first sign-in                                                                       |
| `users.syncName`                                |                                      | `true`                                   | Copies the name from the directory at every sign-in                                                                                                            |
| `users.syncEmail`                               |                                      | `false`                                  | Copies the email from the directory at every sign-in, replacing the account's recovery address                                                                 |
| `users.defaultPermissionSets`                   |                                      | `[]`                                     | Permission sets new users get besides the application's default                                                                                                |
| `groups.mode`                                   |                                      | `memberOf` / `search`                    | Reads groups from an attribute, by searching, or not at all (`none`)                                                                                           |
| `groups.attribute`                              |                                      | `memberOf`                               | The attribute that lists a user's groups                                                                                                                       |
| `groups.nested`                                 |                                      | `false`                                  | Active Directory: includes the groups of groups, with `LDAP_MATCHING_RULE_IN_CHAIN`                                                                            |
| `groups.searchBase`, `searchFilter`             |                                      | the user search base, per directory type | Where and how groups are searched in `search` mode and for `nested`; the filter must use `{{dn}}` or `{{username}}`. A plain `memberOf` read lists every group |
| `groups.mappings`                               |                                      | `[]`                                     | `{ group, permissionSets }` entries; `group` is the group's full DN, compared as a DN                                                                          |
| `groups.matchByName`                            |                                      | `false`                                  | Lets a mapping name a group by name, such as `NocoBase Admins`, matching that name in every organizational unit                                                |
| `providerId`                                    |                                      | `ldap`                                   | The `account.providerId` of the links; never one another sign-in method uses                                                                                   |

`pnpm nocobase config check` reports a configuration that cannot work, such as a filter without `{{username}}`, a missing search base, a bind DN without a password, an unencrypted server or a URL with credentials in it, and warns about `allowInsecureTransport` and mappings by name. The running application also refuses to start when permission sets are configured but the authorization plugin is not registered, or when `ldap.enabled` is on and its authentication service serves no `ldap(runtime)` endpoint, including when `auth.plugins` is left out, holds another plugin with the id `ldap`, or holds an `ldap(runtime)` made without this application's runtime or for another application. Once it runs, every configuration reload goes through the same checks: a reload that configures permission sets without the authorization plugin, or turns LDAP on without the endpoint, is refused and the previous settings stay. The settings apply on a configuration reload without a restart; the environment variables are read at startup.

## Users and permission sets

A directory user is linked to exactly one NocoBase user by the directory identifier. On first sign-in the plugin links the user an administrator allowed it to match (`users.linkExistingBy`), or creates one with the directory's name and email and, when it fits the NocoBase username rules, its user name. A directory user without an email gets a placeholder under the reserved `.invalid` domain, which never receives mail. Creating a user whose email belongs to an unlinked NocoBase user is refused with `403 LDAP_ACCOUNT_CONFLICT`: link the two by allowing `linkExistingBy: [email]`, or change one of the emails. Two first sign-ins at the same time create one user.

Matching by email or user name hands the existing account to whoever controls that attribute in the directory; enable it only for a directory you trust, whose emails are verified. Matching by `username` uses the user name attribute the directory returns, never the name that was typed. When several matchers are configured and name different users, the sign-in is refused. A matched account keeps its own email (its recovery address) unless `users.syncEmail` is on. A NocoBase user is linked to at most one entry of a directory: linking runs under a lock on the user's row, so of two directory users matching the same NocoBase user at the same time exactly one is linked and the other is refused without a session.

A NocoBase user an administrator disabled or deleted, or a service account, cannot sign in with LDAP (`403 ACCOUNT_DISABLED`, `403 SERVICE_ACCOUNT_NO_LOGIN`), whatever the directory answers, and their profile and permission sets stay as they are.

With `groups.mappings`, every sign-in gives the user exactly the permission sets of their mapped groups. Permission sets no mapping names, such as those an administrator assigns by hand, are never touched. A mapping names a group by its full DN, compared as RFC 4514 DNs: escapes, spacing around separators and the order within a multi-valued RDN do not matter, attribute types compare without case, and values compare as written, without Unicode normalization, ignoring case only for `cn`, `ou`, `o`, `dc`, `l`, `st`, `c` and `uid`; a byte-order mark spelled with hex escapes is part of the value, and a space a DN escapes at its end (`CN=Sales\ `) is kept, in the configuration and in what the directory returns. A DN the plugin cannot parse, including the old quoted form, matches nothing. A group with the same name in another organizational unit grants nothing; with `groups.matchByName`, a mapping may give a name instead, and a sign-in whose groups hold two groups of that name is refused. A sign-in whose permission sets cannot be applied (one does not exist, for example) is refused before anything is written. The permission sets must exist; create them in System settings › Permissions. When a mapping is removed, the permission set it named is no longer managed: users keep it until an administrator removes it. The default permission sets of `users.defaultPermissionSets` are given in the same transaction that creates the user. A mapping or default that names a permission set which does not exist is shown as an error on the details page and fails the connection test; it refuses only the sign-ins of users who would get that set (new users, for a default), not everybody, and it is no longer managed until the set is created.

## Listening to sign-ins

Anything beyond users and permission sets belongs to the application, which listens from a service provider:

```ts
import { authLdapServiceToken } from '@nocobase/app-plugin-auth-ldap/server';

const ldap = app.container.resolve(authLdapServiceToken);
// Before anything is written: throw to refuse the sign-in (403 LDAP_SIGN_IN_REFUSED); nothing changes.
const stopCheck = ldap.onBeforeSignIn(
  async ({ action, user, directoryUser }) => {
    // action: 'signIn' (linked user), 'link' (existing user about to be linked) or 'create'; user is null for 'create'
  },
);
// After the session exists: cannot refuse; a throw is logged.
const stop = ldap.onSignIn(async ({ user, created, linked, directoryUser }) => {
  // directoryUser: dn, id, username, login, email, name, phone, groups (DNs)
});
```

The same service answers what the details page shows: `await ldap.view()` returns the effective settings without the bind password, the configured permission sets with whether each exists, and the problems to fix; `await ldap.testConnection(username)` runs the connection test and, with a user name, lists the user's groups and the permission sets each would give.

Signing in never reads anybody else. To create users who have not signed in yet, see [Sync users and departments](#sync-users-and-departments).

## Troubleshooting

Run the connection test on the LDAP details page, with a user name to also find that user and list their groups. It reports each step, translated, and stops at the first one that fails. With `userDnTemplate`, the test reads the entry the template names for the user name, with the service account or anonymously; when the entry does not exist or that identity may not read it (an empty answer or `insufficientAccessRights`, which cannot be told apart), the step says the lookup and the groups were not tested rather than passing, and any other answer fails it. It does not read `userSearch.base`, which a direct bind never searches; a group search that falls back to it is tested with the groups. With a user name, the result lists the user's groups and the permission sets each would give, so mappings can be checked before people sign in; a mapping by name that matches two of the user's groups fails the test, as it refuses that user's sign-in. The test needs the separate `testConnection` permission; without it the page says so in place of the test.

| Step            | Failure                                                                                                                | What to check                                                                                         |
| --------------- | ---------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| Configuration   | `ldap.… must …`                                                                                                        | The setting it names                                                                                  |
| Host name       | The host name could not be resolved                                                                                    | DNS from the application server, not from your workstation                                            |
| Connection      | Refused, or did not answer in time                                                                                     | The port (636 or 389), firewalls between the application and the server, `connectTimeout`, `deadline` |
| TLS             | The TLS handshake or StartTLS failed (shown only then; a successful LDAPS or StartTLS handshake is part of Connection) | `tls.ca` holds the issuing CA, and the URL's host (or `tls.serverName`) is in the certificate         |
| TLS             | The server may demand a client certificate / does not accept it                                                        | `tls.cert` and `tls.key`, and that the server trusts the certificate's issuer and it has not expired  |
| Service account | The directory refused the service account                                                                              | `bindDn` is the full DN and `LDAP_BIND_PASSWORD` is current                                           |
| Search          | The user search base does not exist / no or several matches                                                            | `userSearch.base`, and that the filter matches exactly one entry for the name                         |
| Groups          | Reading the user's groups failed                                                                                       | The service account may read the groups under `groups.searchBase`                                     |

A person who cannot sign in although the test passes: the server log (`auth-ldap`) names the reason, such as `disabled`, `invalid-credentials` with Active Directory's own reason (`password expired`, `account locked out`), or `ambiguous`.

## Development

```bash
pnpm --filter @nocobase/app-plugin-auth-ldap lint
pnpm --filter @nocobase/app-plugin-auth-ldap typecheck
pnpm --filter @nocobase/app-plugin-auth-ldap test
pnpm --filter @nocobase/app-plugin-auth-ldap build
```

`pnpm test` runs without Docker: the application-side tests use an in-memory directory, and the suites against real servers are skipped. `pnpm --filter @nocobase/app-plugin-auth-ldap test:integration` starts a Samba Active Directory domain controller (LDAPS and StartTLS, with a test CA), OpenLDAP (StartTLS) and an OpenLDAP that demands a client certificate (`TLSVerifyClient demand`, with a client certificate from the test CA and one from another CA) from `docker-compose.yml`, runs `tests/server/active-directory.test.ts`, `tests/server/openldap.test.ts`, `tests/server/client-certificate.test.ts` and `tests/server/user-sync-directories.test.ts` (user sync with both directories in one application) one after the other with the servers' addresses in `LDAP_TEST_*` variables, and removes the containers and volumes afterwards. Name one suite to run only it (`… test:integration openldap.test.ts`), and set `KEEP_TEST_LDAP=1` to keep the servers for inspection. The containers join Docker's default bridge network, so the run creates no network of its own.

To run the Active Directory suite against an existing domain controller, such as Windows Server, set `LDAP_TEST_AD_LDAPS_URL` (`ldaps://dc1.example.test:636`), `LDAP_TEST_AD_LDAP_URL` (`ldap://dc1.example.test:389`), `LDAP_TEST_CA_FILE` (the PEM of the CA that issued its certificate), `LDAP_TEST_AD_BASE_DN`, `LDAP_TEST_AD_ADMIN_DN` and `LDAP_TEST_AD_ADMIN_PASSWORD` (an account that may create users, groups and organizational units) and `LDAP_TEST_AD_UPN_SUFFIX` (the domain's DNS name); `test:integration` then starts no container and runs only that suite. A domain controller that accepts simple binds over plain LDAP (Windows Server 2019 and 2022 by default) needs `LDAP_TEST_AD_PLAIN_BIND=accepted` (`refused`, the default, for one that requires LDAP signing).

Use only an isolated, disposable test domain, with an administrator restricted to that domain: the suite creates enabled accounts there. Each account gets a random password of its own, and the run deletes its organizational unit `nocobase-<run>` (named by 96 random bits) and everything in it afterwards, after failed tests too, but never one it did not create itself (`LDAP_TEST_KEEP_ENTRIES=1` keeps them for inspection). The administrator only ever binds over `ldaps://`; the variables are checked before anything connects, and a missing one fails the run instead of skipping the suite.
