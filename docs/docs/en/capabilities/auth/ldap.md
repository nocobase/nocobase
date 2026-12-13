---
title: 'Directory sign-in (LDAP / Active Directory)'
description: 'Let employees sign in with their Active Directory or LDAP account, and give permission sets by directory group.'
keywords: 'LDAP, Active Directory, AD, LDAPS, StartTLS, directory sign-in, Google Workspace Secure LDAP'
---

# Directory sign-in (LDAP / Active Directory)

[← Authentication overview](./index.md) · [Open the related scenario](./index.md#sso)

Northstar keeps its employee accounts in Active Directory. Employees sign in to the transport application with the same user name and password they use for their Windows workstations, and the application server checks them against the directory.

> Directory sign-in comes from the LDAP sign-in plugin, `@nocobase/app-plugin-auth-ldap`. It is not preinstalled, and nothing changes in an application until the Agent registers it and `ldap.enabled` is on. It works with Microsoft Active Directory, OpenLDAP and other LDAP directories.

[LDAP or OIDC](#ldap-or-oidc) · [What the directory administrator supplies](#what-the-directory-administrator-supplies) · [Example](#example-northstar-employees-sign-in-with-their-ad-account) · [Account rules](#account-rules) · [Name the sign-in tab](#name-the-sign-in-tab) · [Platform notes](#platform-notes) · [Troubleshooting](#troubleshooting)

## LDAP or OIDC

Both approaches reuse company accounts. They differ in who sees the password.

|                         | Directory sign-in (LDAP)                                                        | Company sign-in (OIDC)                                                             |
| ----------------------- | ------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| Where people type it    | The application’s own sign-in page, in a directory tab                          | The identity provider’s page, after a redirect                                     |
| Who checks the password | The application server, by binding to the directory as that user                | The identity provider; the application never receives the password                 |
| Network                 | The application server reaches the directory (LDAPS 636 or StartTLS 389)        | The browser reaches the provider; the provider calls back the application          |
| Fits                    | Active Directory or OpenLDAP without a single sign-on portal, internal networks | An existing identity provider such as Microsoft Entra ID, Okta or Google Workspace |

When the company already runs an identity provider that offers OpenID Connect, prefer [Adding sign-in methods](./sign-in-methods.md). Use directory sign-in when the directory itself is the source of accounts.

## What the directory administrator supplies

| Item                       | Northstar example                                                          | Notes                                                                                                                                                                               |
| -------------------------- | -------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Servers                    | `ldaps://dc1.corp.northstar.example`, `ldaps://dc2.corp.northstar.example` | LDAPS (636), or `ldap://` with `startTls: true` (389; StartTLS is off by default). Servers are tried in order while one cannot be reached. Unencrypted LDAP is refused by default.  |
| CA certificate             | The PEM file of the company root CA                                        | The CA that issued the domain controllers’ certificates (`tls.ca`). The server’s host name must match its certificate.                                                              |
| Service account            | `CN=svc-nocobase,OU=Service Accounts,DC=corp,DC=northstar,DC=example`      | A dedicated account with the least rights it needs (an ordinary domain user is enough), its password rotated under your password management. It finds users and reads their groups. |
| User search base           | `OU=Staff,DC=corp,DC=northstar,DC=example`                                 | Where employees are searched.                                                                                                                                                       |
| Sign-in name               | `dana.reed`                                                                | Active Directory accepts the account name, the user principal name stored on the account, or `NORTHSTAR\dana.reed`; OpenLDAP uses `uid`.                                            |
| Groups and permission sets | `Finance` group → **Finance** permission set                               | Group DNs and the permission sets each gives. Create the permission sets first.                                                                                                     |

Keep server credentials and private keys in the server environment, never in `config.yml`, the repository or frontend code: the service account password in `LDAP_BIND_PASSWORD`, and a client certificate’s key in `LDAP_TLS_KEY` (with `LDAP_TLS_PASSPHRASE` for an encrypted one). Other settings belong in the `ldap` section of `config.yml` or the `LDAP_*` environment variables. Only whether LDAP is on, the tab name and the directory type are published to the browser. `pnpm nocobase config check` reports settings that cannot work; the transport and bind-password checks run only once `enabled` is `true`.

```yaml
ldap:
  enabled: false # turn on after the connection test passes
  label: Northstar AD
  url:
    - ldaps://dc1.corp.northstar.example
    - ldaps://dc2.corp.northstar.example
  tls:
    ca: /etc/nocobase/northstar-root-ca.pem
  bindDn: CN=svc-nocobase,OU=Service Accounts,DC=corp,DC=northstar,DC=example
  userSearch:
    base: OU=Staff,DC=corp,DC=northstar,DC=example
  groups:
    mappings:
      - group: CN=Finance,OU=Groups,DC=corp,DC=northstar,DC=example
        permissionSets: [finance]
```

## Example: Northstar employees sign in with their AD account

```text
Northstar keeps employee accounts in Active Directory. Add directory sign-in to the transport application with the LDAP plugin.
Keep password sign-in for the local administrator and add a "Northstar AD" tab to the sign-in page.
Connect over LDAPS to dc1 and dc2 with the company CA certificate and the service account svc-nocobase.
Search employees under OU=Staff; they sign in with their Windows user name.
Create the application account at first sign-in, linked by the directory's objectGUID. Do not link existing accounts by email.
Members of the Finance group get the Finance permission set; the directory never grants administrator access.
Keep the service account password in LDAP_BIND_PASSWORD. Leave LDAP off until the connection test passes, then turn it on.
List what the directory administrator must supply.
```

### 1. Test the connection while LDAP is off

With `enabled: false`, open the details page under **System settings › Authentication › LDAP / Active Directory** (`/settings/authentication/ldap`). It shows the settings in effect and is read-only: servers appear as scheme, host and port, and the service account password is never shown. Under **Test the connection**, enter a user name such as `dana.reed` and click **Test**. The test checks the configuration as if LDAP were on, then reports each step, and the last section lists the user’s groups and the permission sets each would give. It does not need the employee’s password and signs nobody in: the server binds with the configured service account over the encrypted connection.

![A passing connection test with Dana Reed’s group and the permission set it gives](../assets/northstar-ldap-connection-test-en.png)

_“No password is sent” in the test refers to the employee’s password. The screenshots come from a test directory, so its DNs and server differ from the Northstar examples._

The test needs its own permission, **LDAP directory › Test the connection** (`authLdap.directory` `testConnection`) in **Roles & permissions**, because it binds the service account and searches the directory. Each person may run six tests a minute, and every test is recorded in the audit log.

### 2. Turn LDAP on

Set `enabled: true` (or `LDAP_ENABLED=true`), then reload the configuration or restart the application; environment variables are read at startup. In **System settings › Authentication**, **LDAP / Active Directory** now shows as **On**, and **What the sign-in page shows** lists the tab as **Northstar AD**.

![LDAP / Active Directory in the sign-in methods, and the Northstar AD tab on the sign-in page](../assets/northstar-ldap-methods-en.png)

### 3. Sign in with the directory account

On the sign-in page, choose **Northstar AD**, enter the directory user name and password, and click **Sign in**.

![The Northstar AD tab on the sign-in page with a directory user name](../assets/northstar-ldap-sign-in-en.png)

### 4. Confirm the identity

Open the avatar menu. It shows **Dana Reed** and the email from the directory. The first sign-in created her application account and linked it to her directory entry.

![Dana Reed signed in with her name and email from the directory](../assets/northstar-ldap-signed-in-en.png)

### 5. Check the group permission sets

The details page lists each group mapping and the permission set it gives.

![Group mappings from directory groups to permission sets](../assets/northstar-ldap-group-mappings-en.png)

In **Users**, Dana Reed holds **Finance** from her directory group, beside the application’s default **Member**.

![Dana Reed with the Finance permission set from her directory group](../assets/northstar-ldap-users-en.png)

Every sign-in gives the user exactly the permission sets of their mapped groups: a member who leaves the Finance group loses **Finance** at the next sign-in. Permission sets no mapping names, such as those an administrator assigns by hand, are never touched. A mapping that names a permission set which does not exist is shown as an error on the details page, fails the connection test, and refuses the sign-ins of the users who would get it.

Directory groups give business permissions only through the mappings you configure. To fill an application’s own organization or department model, the application listens to completed sign-ins with `onSignIn()` from `authLdapServiceToken` and reads `directoryUser.groups` there; `onBeforeSignIn()` can refuse a sign-in before anything is written.

## Account rules

- **One directory.** An application connects to one directory: its `ldap` section, with several servers for failover. `providerId` (default `ldap`) may not be one another sign-in method uses.
- **Stable identity.** A directory user is linked to one application user by `objectGUID` (Active Directory) or `entryUUID` (OpenLDAP), which survives renames and moves between organizational units. Do not change `attributes.id` or `providerId` after people have signed in.
- **First sign-in.** With `users.autoCreate` (on by default) the first sign-in creates the user with the directory’s name and email. Turned off, only users already linked or matched can sign in. A directory user without an email gets a placeholder address under the reserved `.invalid` domain, which receives no mail. `users.defaultPermissionSets` adds permission sets to new users.
- **Existing accounts.** `users.linkExistingBy: [email]` or `[username]` links an existing account on first sign-in. This hands the account to whoever controls that attribute in the directory; enable it only when directory administrators manage the attribute and it is trustworthy, such as verified emails. Without it, a new user whose email belongs to an existing account is refused.
- **Profile.** The name is updated from the directory at every sign-in, unless `users.syncName` is `false`. The email is updated only with `users.syncEmail`, because it is also the account’s recovery address.
- **Disabled accounts.** An Active Directory account disabled in the directory is refused with the same message as a wrong password. An application user an administrator disabled, or a service account, cannot sign in with LDAP, even when the directory accepts the password.
- **Removed from the directory.** The next sign-in finds no entry and is refused. The application user, its records and its permission sets stay; disable the user in **Users** when needed. The directory is checked only at sign-in, so disabling or removing a directory account does not end sessions that already exist: revoke them in **Users**.
- **No scheduled synchronization.** People who never sign in are not created, and nothing is disabled on a schedule.

Every refusal by the directory (unknown user, wrong or empty password, disabled account, more than one match) returns the same error message. The reason is written to the `auth-ldap` server log.

![The same message for every refusal by the directory](../assets/northstar-ldap-wrong-password-en.png)

## Name the sign-in tab

Without a name the tab says **LDAP**. Name it after the directory people know: `ldap.label` is one name for every language, and `ldap.labels` gives one per locale. The sign-in page uses the name for the reader’s locale, then the same language in another region (not between Simplified and Traditional Chinese), then `label`, then the `en-US` name.

```yaml
ldap:
  labels:
    en-US: Northstar AD
    zh-CN: Northstar 域账号
```

Do not name it after a cloud sign-in such as Google or Microsoft: people expect those buttons to redirect to the provider, while this tab takes the directory password on the page itself. The sign-in page belongs to the application; see [Declare what the sign-in page shows](./sign-in-methods.md#declare-what-the-sign-in-page-shows).

## Platform notes

### Windows Active Directory

- **Sign-in names.** The default filter accepts the account name (`dana.reed`), the user principal name stored on the account (`dana.reed@northstar.example`) and `NORTHSTAR\dana.reed`. A `name@domain` that the account does not store is not found. The `NORTHSTAR\` part is not checked, so in a forest of several domains, search one domain.
- **LDAP signing.** Domain controllers that require LDAP signing, the default of new Windows Server 2025 domains, refuse a password bind over unencrypted LDAP with `strongerAuthRequired` (`STRONGER_AUTH_REQUIRED` in the connection test). Use LDAPS, or `ldap://` with `startTls: true`; unencrypted LDAP is refused by default and only `allowInsecureTransport`, meant for a test directory, accepts it.
- **Many groups.** For a member of many groups, Active Directory returns `memberOf` in ranges (`memberOf;range=0-1499`); the plugin reads every range. Group membership must be complete: a partial answer or a referral fails the sign-in rather than give a partial set of permission sets. When Active Directory refers to its application partitions, set `groups.searchBase` to the container that holds the groups.
- **Nested groups.** `groups.nested: true` includes the groups of groups. It searches for them under `groups.searchBase`, or under `userSearch.base` when that is not set, so set the container that holds the groups, such as `groups.searchBase: OU=Groups,DC=corp,DC=northstar,DC=example`.
- **Group filter.** To admit only one group, add `(memberOf:1.2.840.113556.1.4.1941:=CN=NocoBase Users,OU=Groups,DC=corp,DC=northstar,DC=example)` inside the user filter.

### Google Workspace Secure LDAP

Secure LDAP needs a Google Workspace or Cloud Identity edition that includes it. In the Admin console, add an LDAP client under **Apps › LDAP**, allow it to verify credentials, read user information and read group information, download its certificate and key, and switch the client on.

```yaml
ldap:
  enabled: false # turn on after the connection test passes
  directoryType: openldap
  url: ldaps://ldap.google.com:636
  tls:
    cert: /etc/nocobase/ldap-client.crt
    key: /etc/nocobase/ldap-client.key # or LDAP_TLS_KEY with the PEM text
  userSearch:
    base: ou=Users,dc=northstar,dc=example
  groups:
    searchBase: ou=Groups,dc=northstar,dc=example
```

With `directoryType: openldap` the plugin searches the user’s groups at every sign-in, even without group mappings, so the LDAP client needs group read access; when groups are not needed, set `groups.mode: none`. The client certificate identifies the application, so no service account is needed. Keep the key in `LDAP_TLS_KEY` or a file only the application can read, and an encrypted key’s passphrase in `LDAP_TLS_PASSPHRASE`. A renewed certificate at the same paths applies without a restart. Users are found by `uid`, the part of their email before `@`; to sign in with the full email, set `userSearch.filter` to `(&(objectClass=person)(mail={{username}}))`. These settings follow Google’s Secure LDAP documentation and have not been tested against a real Google Workspace; run the connection test with a user name before turning LDAP on. To sign Google accounts in through Google itself, use OIDC.

### OpenLDAP

Set `directoryType: openldap`. The defaults become the `inetOrgPerson` filter on `uid`, `entryUUID` as the identifier, and groups found as `groupOfNames` entries whose `member` is the user.

## Troubleshooting

Start with the connection test on the details page; with a user name it also finds that user and lists their groups. Talking to the directory stops at the first failing step, while configuration and permission-set problems are all listed. The page shows each step as a translated message; the table lists the response codes the test returns behind them.

| Connection-test response code                                                | Meaning                                                                                                                                           | What to check                                                                 |
| ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| `HOST_NOT_FOUND`                                                             | The host name could not be resolved                                                                                                               | DNS from the application server, not from your workstation                    |
| `CONNECTION_REFUSED`, `TIMEOUT`, `HOST_UNREACHABLE`                          | The server refused or did not answer                                                                                                              | Port 636 or 389, firewalls, `connectTimeout`                                  |
| `TLS_FAILED`, `STARTTLS_FAILED`                                              | The certificate is not trusted or does not match the host name; `STARTTLS_FAILED` can also mean the server refused StartTLS                       | `tls.ca`, and that the URL’s host (or `tls.serverName`) is in the certificate |
| `CLIENT_CERT_REQUIRED`, `CLIENT_CERT_REJECTED`, `CLIENT_CERT_MAYBE_REJECTED` | The server demands a client certificate, or does not accept the one presented; `MAYBE` when every server closed the connection without saying why | `tls.cert` and `tls.key`, their issuer and expiry                             |
| `CA_UNREADABLE`, `CLIENT_CERT_UNREADABLE`                                    | A certificate or key file cannot be read                                                                                                          | The path and file permissions                                                 |
| `SERVICE_BIND_REFUSED`                                                       | The directory refused the service account                                                                                                         | The full `bindDn` and a current `LDAP_BIND_PASSWORD`                          |
| `STRONGER_AUTH_REQUIRED`                                                     | The server refuses a password bind on this connection                                                                                             | Use LDAPS or StartTLS                                                         |
| `SEARCH_BASE_MISSING`                                                        | The user search base does not exist                                                                                                               | `userSearch.base`                                                             |
| `USER_NOT_FOUND`, `USER_AMBIGUOUS`                                           | No entry, or more than one, matches the name                                                                                                      | `userSearch.filter` and `userSearch.base`                                     |
| `USER_DISABLED`                                                              | The account is disabled in the directory                                                                                                          | The account in Active Directory                                               |
| `USER_NO_IDENTIFIER`                                                         | The entry has no `objectGUID` / `entryUUID`                                                                                                       | `attributes.id`, and that the service account may read it                     |
| `GROUPS_FAILED`, `GROUPS_INCOMPLETE`                                         | The groups could not be read completely                                                                                                           | Read access to the groups, `groups.searchBase`                                |
| `GROUPS_MAPPING_AMBIGUOUS`                                                   | A mapping by name matches two of the user’s groups                                                                                                | Map those groups by full DN                                                   |
| `PERMISSION_SET_MISSING`                                                     | A group mapping or `users.defaultPermissionSets` names a permission set that does not exist                                                       | Create the permission set, or correct the mapping                             |
| `DEADLINE_EXCEEDED`                                                          | The directory did not finish within the overall time limit                                                                                        | Server response time, `deadline`                                              |

| Sign-in response                   | Meaning                                                                                                                                  | What to do                                                                                                                                                                                           |
| ---------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `401 INVALID_USERNAME_OR_PASSWORD` | The directory refused: unknown user, wrong password, disabled account or more than one match                                             | The `auth-ldap` log names the reason, including Active Directory’s own, such as an expired password or a locked account                                                                              |
| `503 LDAP_UNAVAILABLE`             | The directory could not be used                                                                                                          | Run the connection test; the log names the failing step and code                                                                                                                                     |
| `404 LDAP_SIGN_IN_DISABLED`        | The endpoint is installed but LDAP sign-in is off, or the `ldap(runtime)` serving it was made for another application                    | `ldap.enabled`, and `ldap(runtime)` in the application’s own `server/config/auth.ts`. Without any `ldap(runtime)` the endpoint does not exist, and the request gets a plain 404 instead of this code |
| `403 LDAP_USER_NOT_PROVISIONED`    | `users.autoCreate` is off and no application user is linked or matched                                                                   | Create or link the user, or allow creation                                                                                                                                                           |
| `403 LDAP_ACCOUNT_CONFLICT`        | An unlinked application user already has this email, or the matchers name different users                                                | Change one of the emails, or allow `linkExistingBy` for a trusted directory                                                                                                                          |
| `403 LDAP_SIGN_IN_REFUSED`         | The application refused: a permission set to give does not exist, a mapping by name is ambiguous, or an `onBeforeSignIn()` check refused | The details page and the `auth-ldap` log                                                                                                                                                             |
| `403 ACCOUNT_DISABLED`             | The application user is disabled or deleted                                                                                              | Enable a disabled user in **Users**; a deleted user is not restored this way                                                                                                                         |
| `403 SERVICE_ACCOUNT_NO_LOGIN`     | The linked user is a service account                                                                                                     | Service accounts use [API keys](./api-keys.md)                                                                                                                                                       |

Two mistakes stop the application at startup instead of answering a request: with the LDAP plugin registered, an `ldap(runtime)` in `auth.plugins` that is not made with this application’s own runtime prevents startup even while LDAP is off, and turning `ldap.enabled` on without an `ldap(runtime)` in `auth.plugins` fails validation and prevents startup too. A configuration reload with either problem is refused and the previous settings stay.

## Verify the result

- The connection test passes with a real user name and lists the expected groups and permission sets.
- A directory user signs in from the directory tab; a second sign-in reuses the same application user.
- A wrong password, an unknown user and a disabled directory account show the same message.
- A member of a mapped group holds its permission set, and loses it after leaving the group and signing in again; nobody gets administrator access from the directory.
- Password sign-in for the local administrator still works, and the service account password and any client private key are kept out of `config.yml`, the repository and the browser.

Return to the [related overview scenario](./index.md#sso) to adapt the prompt and continue with your Agent.
