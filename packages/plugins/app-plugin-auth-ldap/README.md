# @nocobase/app-plugin-auth-ldap

Sign in to a NocoBase application with an LDAP directory or Microsoft Active Directory account. The directory checks the password; NocoBase links the directory user to a NocoBase user by a stable identifier, creates the user on first sign-in when allowed, keeps the name and email current, and can give permission sets by directory group. The session is an ordinary Better Auth session, so everything that works for password sign-in (protected routes, sign-out, disabled accounts, the sign-in rate limit) works the same way.

The plugin is not preinstalled. Nothing changes in an application until it is registered and `ldap.enabled` is turned on.

## How it works

1. The sign-in page posts the user name and password to `POST /api/auth/sign-in/ldap`.
2. The plugin connects to the first configured server that answers, using LDAPS or StartTLS when configured, and binds as the service account.
3. It searches the user search base with the user filter, in which the typed name is escaped (RFC 4515). Exactly one entry must match.
4. For Active Directory it refuses an account whose `userAccountControl` has `ACCOUNTDISABLE`, reads the user's groups, then binds as the user's own DN with the typed password. An empty password is refused before anything is sent, because many servers treat it as an anonymous bind that succeeds.
5. It finds the NocoBase user linked to the directory identifier (`account.providerId = ldap`, `account.accountId = objectGUID`), or matches or creates one as configured, updates the name and email, and replaces the user's mapped permission sets with those of their groups.
6. Listeners registered with `onSignIn()` run, then Better Auth creates the session and sets its cookie.

Every refusal by the directory (unknown user, wrong or empty password, disabled account, more than one match) answers the same `401 INVALID_USERNAME_OR_PASSWORD`; the reason is written to the `auth-ldap` server log only. A directory that cannot be used answers `503 LDAP_UNAVAILABLE`, and the log names the step that failed. No password, bind password or session token is ever logged or returned.

## Add it to an application

Register the plugin, which adds it to `server/plugins.ts` and `client/plugins.ts`:

```bash
pnpm nocobase plugin register auth-ldap
```

Declare its configuration section in `server/config/index.ts`, beside the other sections:

```ts
import { defineLdapConfig } from '@nocobase/app-plugin-auth-ldap/server';

const ldap = defineLdapConfig();
// …
defaultAppConfigs({ /* …, */ ldap });
```

The server plugin adds its Better Auth plugin to `auth.plugins` by itself; do not add one to `server/config/auth.ts`.

Offer the method on the sign-in page. The page belongs to the application; in the application templates it is `client/pages/auth/login.tsx`, where another entry in `methods` reuses the password form:

```tsx
import {
  useLdapLogin,
  useLdapSignInMethod,
} from '@nocobase/app-plugin-auth-ldap/client';

const ldapMethod = useLdapSignInMethod();
const ldapLogin = useLdapLogin();
// …
methods={[
  { id: 'password', /* … */ },
  ...(ldapMethod.available
    ? [
        {
          id: 'ldap',
          label: ldapMethod.label,
          content: (
            <PasswordLoginForm
              error={ldapLogin.error?.message}
              labels={{ /* the same labels as the password form */ }}
              onSubmit={({ identifier, password }) =>
                ldapLogin.submit({ username: identifier, password })
              }
              submitting={ldapLogin.isPending}
            />
          ),
        },
      ]
    : []),
]}
```

`useLdapSignInMethod()` reads the public `ldap.enabled` and `ldap.label` fields, so the tab appears only while the server accepts LDAP sign-in. `useLdapLogin()` posts to the endpoint, refreshes the session, and turns every error into a message in the person's language.

System settings › Accounts › Authentication then lists "LDAP / Active Directory"; its details page shows the effective settings (never the bind password) and tests the connection. Both are open to whoever may read the `authentication.settings` settings item.

## Connect to Active Directory

```yaml
# config.yml
ldap:
  enabled: true
  label: Company account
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

- **Ports.** LDAPS is 636; LDAP with StartTLS is 389 (`url: ldap://…` and `startTls: true`). Active Directory refuses a simple bind over unencrypted LDAP by default, and passwords must never cross the network in clear text anyway, so always use one of the two. The global catalog (3268/3269) works too, but returns only partial attributes.
- **Certificates.** `tls.ca` is the PEM text or file of the CA that issued the domain controllers' certificates; the system CAs are used without it. The URL's host must match the certificate; set `tls.serverName` when the URL names the server another way, such as by IP. `tls.rejectUnauthorized: false` turns the check off and is meant only for diagnosing.
- **Service account.** An ordinary domain user with no special rights is enough: authenticated users may read users, their `memberOf` and the group objects by default. Give it a password that does not expire. Leaving `bindDn` out searches anonymously, which Active Directory does not allow by default.
- **User names.** The default filter `(&(objectCategory=person)(objectClass=user)(|(sAMAccountName={{username}})(userPrincipalName={{username}})))` accepts `alice`, `alice@corp.example.com`, and `CORP\alice`, whose domain part is dropped. To admit only members of one group, add `(memberOf:1.2.840.113556.1.4.1941:=CN=NocoBase Users,OU=Groups,DC=corp,DC=example,DC=com)` inside the outer `(&…)`.
- **Identity.** Users are linked by `objectGUID`, which survives renames and moves between organizational units. Do not change `attributes.id` or `providerId` after the first sign-in: existing links would no longer match.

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

With `directoryType: openldap` the defaults become `(&(objectClass=inetOrgPerson)(uid={{username}}))`, `entryUUID` as the identifier, `uid`, `mail` and `cn`, and groups found by searching `(&(objectClass=groupOfNames)(member={{dn}}))`. A directory without a service account can bind the user directly with `userDnTemplate: uid={{username}},ou=people,dc=example,dc=org`, in which the typed name is escaped for a DN (RFC 4514); users must then be able to read their own entry, and their groups unless `groups.mode` is `none`.

## Settings

Every setting lives in the `ldap` section of the configuration. The environment variables in the second column set the most common ones; `pnpm nocobase config env` lists them.

| Setting                                         | Environment                          | Default                                  | What it does                                                                                                          |
| ----------------------------------------------- | ------------------------------------ | ---------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `enabled`                                       | `LDAP_ENABLED`                       | `false`                                  | Turns LDAP sign-in on; the endpoint answers `404 LDAP_SIGN_IN_DISABLED` while it is off                               |
| `label`                                         |                                      | the translated "Directory account"       | The method's name on the sign-in page                                                                                 |
| `directoryType`                                 | `LDAP_DIRECTORY_TYPE`                | `activeDirectory`                        | `activeDirectory` or `openldap`; picks the defaults of everything below                                               |
| `url`                                           | `LDAP_URL` (comma-separated)         |                                          | One or more `ldap://` or `ldaps://` URLs, tried in order while a server cannot be reached                             |
| `startTls`                                      | `LDAP_START_TLS`                     | `false`                                  | Upgrades `ldap://` connections with StartTLS before anything is sent                                                  |
| `tls.ca`                                        | `LDAP_TLS_CA`                        | system CAs                               | PEM text or file of the CA certificates to trust                                                                      |
| `tls.rejectUnauthorized`                        | `LDAP_TLS_REJECT_UNAUTHORIZED`       | `true`                                   | Refuses certificates the CAs do not vouch for                                                                         |
| `tls.serverName`                                |                                      | the URL's host                           | The name to check the certificate against                                                                             |
| `connectTimeout`, `timeout`                     | `LDAP_CONNECT_TIMEOUT`, …            | `5000`, `10000`                          | Milliseconds for the connection, and for each LDAP operation                                                          |
| `bindDn`, `bindPassword`                        | `LDAP_BIND_DN`, `LDAP_BIND_PASSWORD` | anonymous                                | The service account that searches for users; the password is a secret and never returned                              |
| `userSearch.base`                               | `LDAP_USER_SEARCH_BASE`              |                                          | Where the user search starts                                                                                          |
| `userSearch.filter`                             | `LDAP_USER_SEARCH_FILTER`            | per directory type                       | Finds one user; `{{username}}` is the typed name, escaped                                                             |
| `userSearch.scope`                              |                                      | `sub`                                    | `sub` (the whole subtree) or `one` (direct children)                                                                  |
| `userDnTemplate`                                |                                      |                                          | Binds the user directly instead of searching first                                                                    |
| `attributes.id`                                 |                                      | `objectGUID` / `entryUUID`               | The stable identifier users are linked by; `dn` is possible but breaks on renames                                     |
| `attributes.username`, `email`, `name`, `phone` |                                      | per directory type                       | Read from the entry; NocoBase users have no phone field, so `phone` only reaches sign-in listeners                    |
| `users.autoCreate`                              | `LDAP_AUTO_CREATE_USERS`             | `true`                                   | Creates a NocoBase user on first sign-in; off, only linked or matched users sign in (`403 LDAP_USER_NOT_PROVISIONED`) |
| `users.linkExistingBy`                          |                                      | `[]`                                     | Links an existing NocoBase user with the same `username` and/or `email` on first sign-in                              |
| `users.updateOnSignIn`                          |                                      | `true`                                   | Copies the name and email from the directory at every sign-in                                                         |
| `users.defaultPermissionSets`                   |                                      | `[]`                                     | Permission sets new users get besides the application's default                                                       |
| `groups.mode`                                   |                                      | `memberOf` / `search`                    | Reads groups from an attribute, by searching, or not at all (`none`)                                                  |
| `groups.attribute`                              |                                      | `memberOf`                               | The attribute that lists a user's groups                                                                              |
| `groups.nested`                                 |                                      | `false`                                  | Active Directory: includes the groups of groups, with `LDAP_MATCHING_RULE_IN_CHAIN`                                   |
| `groups.searchBase`, `searchFilter`             |                                      | the user search base, per directory type | Where and how groups are searched; `{{dn}}` is the user's DN                                                          |
| `groups.mappings`                               |                                      | `[]`                                     | `{ group, permissionSets }` entries; `group` is a DN or a group name such as `NocoBase Admins`                        |
| `providerId`                                    |                                      | `ldap`                                   | The `account.providerId` of the links                                                                                 |

`pnpm nocobase config check` reports a configuration that cannot work, such as a filter without `{{username}}`, a missing search base or a bind DN without a password, and warns about an unencrypted `ldap://` URL or a disabled certificate check.

## Users and permission sets

A directory user is linked to exactly one NocoBase user by the directory identifier. On first sign-in the plugin links the user an administrator allowed it to match (`users.linkExistingBy`), or creates one with the directory's name and email and, when it fits the NocoBase username rules, its user name. A directory user without an email gets a placeholder under the reserved `.invalid` domain, which never receives mail. Creating a user whose email belongs to an unlinked NocoBase user is refused with `403 LDAP_ACCOUNT_CONFLICT`: link the two by allowing `linkExistingBy: [email]`, or change one of the emails. Matching by email or user name hands the existing account to whoever controls that attribute in the directory; enable it only for a directory you trust. Two first sign-ins at the same time create one user.

A NocoBase user an administrator disables cannot sign in with LDAP either (`403 ACCOUNT_DISABLED`), whatever the directory answers.

With `groups.mappings`, every sign-in gives the user exactly the permission sets of their mapped groups. Permission sets no mapping names, such as those an administrator assigns by hand, are never touched. A sign-in that cannot apply them (an unknown permission set, for example) is refused rather than leaving the user with permission sets their groups no longer grant. The permission sets must exist; create them in System settings › Permissions.

## Listening to sign-ins

Anything beyond users and permission sets, such as copying groups into an organization model, belongs to the application, which listens to the sign-in from a service provider:

```ts
import { authLdapServiceToken } from '@nocobase/app-plugin-auth-ldap/server';

const stop = app.container
  .resolve(authLdapServiceToken)
  .onSignIn(async ({ user, created, directoryUser }) => {
    // directoryUser: dn, id, username, email, name, phone, groups (DNs)
  });
```

Listeners run after the user is resolved and before the session is created; a listener that throws refuses the sign-in with `403 LDAP_SIGN_IN_REFUSED`. Full directory synchronization (creating and disabling users who never sign in) is not part of this plugin.

## Troubleshooting

Run the connection test on the LDAP details page, with a user name to also find that user. It reports each step and stops at the first one that fails.

| Step            | Failure                                                     | What to check                                                                                                      |
| --------------- | ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| Configuration   | `ldap.… must …`                                             | The setting it names                                                                                               |
| Host name       | The host name could not be resolved                         | DNS from the application server, not from your workstation                                                         |
| Connection      | Refused, or did not answer in time                          | The port (636 or 389), firewalls between the application and the server, `connectTimeout`                          |
| TLS             | The TLS handshake failed                                    | `tls.ca` holds the issuing CA, and the URL's host (or `tls.serverName`) is in the certificate                      |
| Service account | The directory refused the service account                   | `bindDn` is the full DN and `LDAP_BIND_PASSWORD` is current; on plain `ldap://` Active Directory requires StartTLS |
| Search          | The user search base does not exist / no or several matches | `userSearch.base`, and that the filter matches exactly one entry for the name                                      |

A person who cannot sign in although the test passes: the server log (`auth-ldap`) names the reason, such as `disabled`, `invalid-credentials` with Active Directory's own reason (`password expired`, `account locked out`), or `ambiguous`.

## Development

```bash
pnpm --filter @nocobase/app-plugin-auth-ldap lint
pnpm --filter @nocobase/app-plugin-auth-ldap typecheck
pnpm --filter @nocobase/app-plugin-auth-ldap test
pnpm --filter @nocobase/app-plugin-auth-ldap build
```

`pnpm test` runs without Docker: the application-side tests use an in-memory directory, and the suites against real servers are skipped. `pnpm --filter @nocobase/app-plugin-auth-ldap test:integration` starts a Samba Active Directory domain controller (LDAPS and StartTLS, with a test CA) and OpenLDAP (StartTLS) from `docker-compose.yml`, runs `tests/server/active-directory.test.ts` and `tests/server/openldap.test.ts` one after the other with the servers' addresses in `LDAP_TEST_*` variables, and removes the containers and volumes afterwards. Name one suite to run only it (`… test:integration openldap.test.ts`), and set `KEEP_TEST_LDAP=1` to keep the servers for inspection. The containers join Docker's default bridge network, so the run creates no network of its own.
