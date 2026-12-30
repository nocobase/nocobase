// Seeds the real directory servers `pnpm test:integration` starts, or an existing domain controller it is pointed at.
// Every run writes below an organizational unit of its own, so runs never meet each other's entries; started servers
// are thrown away afterwards, while an existing domain controller keeps the run's organizational unit.
import { randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';

import { Attribute, Change, Client, type Entry } from 'ldapts';

export interface ActiveDirectoryEnvironment {
  readonly ldapUrl: string;
  readonly ldapsUrl: string;
  readonly baseDn: string;
  readonly adminDn: string;
  readonly adminPassword: string;
  readonly upnSuffix: string;
  readonly caFile: string;
}

export interface OpenLdapEnvironment {
  readonly url: string;
  readonly baseDn: string;
  readonly adminDn: string;
  readonly adminPassword: string;
  readonly caFile: string;
  /** The client certificate and key files the server demands, for one that requires mutual TLS. */
  readonly client?: { readonly certFile: string; readonly keyFile: string };
}

/** OpenLDAP demanding a client certificate (mutual TLS), with the certificates to present. */
export interface ClientCertificateEnvironment extends OpenLdapEnvironment {
  /** The same server over LDAPS. */
  readonly ldapsUrl: string;
  readonly client: { readonly certFile: string; readonly keyFile: string };
  /** A client certificate from a CA the server does not trust. */
  readonly rogue: { readonly certFile: string; readonly keyFile: string };
}

/** The variables an Active Directory run needs; the suite is skipped only when none of them is set. */
const AD_VARIABLES = [
  'LDAP_TEST_AD_LDAPS_URL',
  'LDAP_TEST_AD_LDAP_URL',
  'LDAP_TEST_AD_BASE_DN',
  'LDAP_TEST_AD_ADMIN_DN',
  'LDAP_TEST_AD_ADMIN_PASSWORD',
  'LDAP_TEST_AD_UPN_SUFFIX',
  'LDAP_TEST_CA_FILE',
] as const;

/**
 * The Active Directory domain controller: the Samba AD DC `pnpm test:integration` started, or one it was pointed at.
 * `undefined` without any `LDAP_TEST_AD_*` variable, so `pnpm test` skips the suite; a partial or unsafe set of them
 * throws rather than skipping or sending the administrator's password over an unprotected connection.
 */
export function activeDirectoryEnvironment():
  ActiveDirectoryEnvironment | undefined {
  const env = process.env;
  if (!Object.keys(env).some((name) => name.startsWith('LDAP_TEST_AD_')))
    return undefined;
  const missing = AD_VARIABLES.filter((name) => !env[name]);
  if (missing.length)
    throw new Error(`The Active Directory suite needs ${missing.join(', ')}.`);
  assertLdapUrl(
    env.LDAP_TEST_AD_LDAPS_URL!,
    'ldaps:',
    'LDAP_TEST_AD_LDAPS_URL',
  );
  assertLdapUrl(env.LDAP_TEST_AD_LDAP_URL!, 'ldap:', 'LDAP_TEST_AD_LDAP_URL');
  return {
    ldapUrl: env.LDAP_TEST_AD_LDAP_URL!,
    ldapsUrl: env.LDAP_TEST_AD_LDAPS_URL!,
    baseDn: env.LDAP_TEST_AD_BASE_DN!,
    adminDn: env.LDAP_TEST_AD_ADMIN_DN!,
    adminPassword: env.LDAP_TEST_AD_ADMIN_PASSWORD!,
    upnSuffix: env.LDAP_TEST_AD_UPN_SUFFIX!,
    caFile: env.LDAP_TEST_CA_FILE!,
  };
}

/** Refuses a test server URL of another scheme, or one that carries credentials, a path, a query or a fragment. */
function assertLdapUrl(value: string, protocol: string, name: string): void {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error(`${name} is not a URL.`);
  }
  if (
    url.protocol !== protocol ||
    !url.hostname ||
    url.username ||
    url.password ||
    (url.pathname && url.pathname !== '/') ||
    url.search ||
    url.hash
  )
    throw new Error(
      `${name} must be a ${protocol}// URL made of a host and an optional port.`,
    );
}

/** The OpenLDAP server, when `pnpm test:integration` started one. */
export function openLdapEnvironment(): OpenLdapEnvironment | undefined {
  const env = process.env;
  if (!env.LDAP_TEST_OPENLDAP_URL || !env.LDAP_TEST_CA_FILE) return undefined;
  return {
    url: env.LDAP_TEST_OPENLDAP_URL,
    baseDn: env.LDAP_TEST_OPENLDAP_BASE_DN ?? '',
    adminDn: env.LDAP_TEST_OPENLDAP_ADMIN_DN ?? '',
    adminPassword: env.LDAP_TEST_OPENLDAP_ADMIN_PASSWORD ?? '',
    caFile: env.LDAP_TEST_CA_FILE,
  };
}

/** A run's own id, 96 random bits, naming the organizational unit it creates and owns. */
export const runId = (): string => randomBytes(12).toString('hex');

/** A short random suffix for account names, since sAMAccountName allows only 20 characters. */
const accountSuffix = (): string => randomBytes(3).toString('hex');

/**
 * A password of its own for every test account, random and independent of the run id and the account's names, with
 * the upper case, lower case, digit and symbol Windows password complexity asks for.
 */
export const testPassword = (): string =>
  `Pw-${randomBytes(18).toString('base64url')}-9a!Xq`;

/** Whether a run keeps the entries it created, for inspection: `LDAP_TEST_KEEP_ENTRIES=1`. */
const keepEntries = (): boolean => process.env.LDAP_TEST_KEEP_ENTRIES === '1';

/** Deletes `base`, unless it is kept, and everything below it, deepest entries first. */
export async function removeSubtree(
  client: Client,
  base: string,
  keepBase = false,
): Promise<void> {
  const { searchEntries } = await client.search(base, {
    scope: 'sub',
    filter: '(objectClass=*)',
    attributes: ['1.1'],
    paged: true,
  });
  const depth = (dn: string): number => dn.split(/(?<!\\),/u).length;
  for (const { dn } of [...searchEntries].sort(
    (left, right) => depth(right.dn) - depth(left.dn),
  ))
    if (!keepBase || dn.toLowerCase() !== base.toLowerCase())
      await client.del(dn);
}

/** The OpenLDAP server that demands a client certificate, when `pnpm test:integration` started one. */
export function clientCertificateEnvironment():
  ClientCertificateEnvironment | undefined {
  const env = process.env;
  if (!env.LDAP_TEST_MTLS_URL || !env.LDAP_TEST_CA_FILE) return undefined;
  return {
    url: env.LDAP_TEST_MTLS_URL,
    ldapsUrl: env.LDAP_TEST_MTLS_LDAPS_URL ?? '',
    baseDn: env.LDAP_TEST_OPENLDAP_BASE_DN ?? '',
    adminDn: env.LDAP_TEST_OPENLDAP_ADMIN_DN ?? '',
    adminPassword: env.LDAP_TEST_OPENLDAP_ADMIN_PASSWORD ?? '',
    caFile: env.LDAP_TEST_CA_FILE,
    client: {
      certFile: env.LDAP_TEST_CLIENT_CERT_FILE ?? '',
      keyFile: env.LDAP_TEST_CLIENT_KEY_FILE ?? '',
    },
    rogue: {
      certFile: env.LDAP_TEST_ROGUE_CERT_FILE ?? '',
      keyFile: env.LDAP_TEST_ROGUE_KEY_FILE ?? '',
    },
  };
}

async function withAdmin<T>(
  url: string,
  ca: string,
  dn: string,
  password: string,
  startTls: boolean,
  work: (client: Client) => Promise<T>,
  certificate?: { readonly certFile: string; readonly keyFile: string },
): Promise<T> {
  // The administrator's password never crosses an unprotected connection, whatever the configuration says.
  if (!url.startsWith('ldaps://') && !startTls)
    throw new Error(
      'Test fixtures bind as the administrator over ldaps:// or StartTLS only.',
    );
  const tlsOptions = {
    ca: readFileSync(ca, 'utf8'),
    ...(certificate
      ? {
          cert: readFileSync(certificate.certFile, 'utf8'),
          key: readFileSync(certificate.keyFile, 'utf8'),
        }
      : {}),
  };
  const client = new Client({
    url,
    timeout: 10_000,
    connectTimeout: 10_000,
    ...(url.startsWith('ldaps://') ? { tlsOptions } : {}),
  });
  try {
    if (startTls) await client.startTLS(tlsOptions);
    await client.bind(dn, password);
    return await work(client);
  } finally {
    await client.unbind().catch(() => undefined);
  }
}

/** Active Directory's encoding of a password for `unicodePwd`: the quoted password in UTF-16LE. */
export const unicodePwd = (password: string): Buffer =>
  Buffer.from(`"${password}"`, 'utf16le');

export interface AdUser {
  readonly sAMAccountName: string;
  readonly upn: string;
  readonly dn: string;
  readonly password: string;
  readonly displayName: string;
  readonly mail?: string;
}

export interface AdFixture {
  readonly ou: string;
  readonly serviceAccount: { readonly dn: string; readonly password: string };
  readonly alice: AdUser;
  readonly bob: AdUser;
  readonly carol: AdUser;
  readonly dave: AdUser;
  readonly groups: {
    readonly admins: string;
    readonly staff: string;
    readonly engineers: string;
  };
  /** The run's id, which names its organizational unit. */
  readonly run: string;
  /** Deletes the run's organizational unit and everything in it, unless `LDAP_TEST_KEEP_ENTRIES=1`. */
  remove(): Promise<void>;
  /** Changes an attribute of an entry as the administrator. */
  replace(dn: string, attribute: string, value: string): Promise<void>;
  /** The entry's objectGUID, read as the administrator. */
  objectGuid(dn: string): Promise<Buffer>;
}

/**
 * Creates, below `OU=nocobase-<run>`: a service account; alice (a member of NB Admins, with mail and phone), bob
 * (disabled), carol (no mail), dave (in NB Engineers, which is itself a member of NB Staff); and those groups.
 */
export async function seedActiveDirectory(
  env: ActiveDirectoryEnvironment,
  { run = runId() }: { readonly run?: string } = {},
): Promise<AdFixture> {
  const ou = `OU=nocobase-${run},${env.baseDn}`;
  const suffix = accountSuffix();
  const admin = <T>(work: (client: Client) => Promise<T>) =>
    withAdmin(
      env.ldapsUrl,
      env.caFile,
      env.adminDn,
      env.adminPassword,
      false,
      work,
    );
  const user = (
    name: string,
    extra: { mail?: string; disabled?: boolean } = {},
  ): AdUser & { disabled: boolean } => {
    const sAMAccountName = `${name}-${suffix}`;
    return {
      sAMAccountName,
      upn: `${sAMAccountName}@${env.upnSuffix}`,
      dn: `CN=${name} ${run},${ou}`,
      password: testPassword(),
      displayName: `${name[0]!.toUpperCase()}${name.slice(1)} Tester`,
      ...(extra.mail ? { mail: extra.mail } : {}),
      disabled: extra.disabled === true,
    };
  };
  const people = {
    svc: user('svc'),
    alice: user('alice', { mail: `alice.${run}@corp.example.test` }),
    bob: user('bob', { mail: `bob.${run}@corp.example.test`, disabled: true }),
    carol: user('carol'),
    dave: user('dave', { mail: `dave.${run}@corp.example.test` }),
  };
  const groups = {
    admins: `CN=NB Admins ${run},${ou}`,
    staff: `CN=NB Staff ${run},${ou}`,
    engineers: `CN=NB Engineers ${run},${ou}`,
  };
  // Only an organizational unit this run created is ever removed: a run whose id meets an existing one fails
  // without touching it.
  let owned = false;
  const remove = async (): Promise<void> => {
    if (!owned || keepEntries()) return;
    await admin((client) => removeSubtree(client, ou));
    owned = false;
  };
  // A run that fails halfway leaves no enabled account behind.
  await admin(async (client) => {
    await client.add(ou, {
      objectClass: ['top', 'organizationalUnit'],
      ou: `nocobase-${run}`,
    });
    owned = true;
    for (const person of Object.values(people)) {
      await client.add(person.dn, [
        new Attribute({
          type: 'objectClass',
          values: ['top', 'person', 'organizationalPerson', 'user'],
        }),
        new Attribute({
          type: 'sAMAccountName',
          values: [person.sAMAccountName],
        }),
        new Attribute({ type: 'userPrincipalName', values: [person.upn] }),
        new Attribute({ type: 'displayName', values: [person.displayName] }),
        new Attribute({ type: 'telephoneNumber', values: ['+1 555 0100'] }),
        ...(person.mail
          ? [new Attribute({ type: 'mail', values: [person.mail] })]
          : []),
        new Attribute({
          type: 'unicodePwd',
          values: [unicodePwd(person.password)],
        }),
        new Attribute({
          type: 'userAccountControl',
          values: [person.disabled ? '514' : '512'],
        }),
      ]);
    }
    const group = (dn: string, name: string, members: string[]) =>
      client.add(dn, {
        objectClass: ['top', 'group'],
        sAMAccountName: `${name}-${suffix}`,
        member: members,
      });
    await group(groups.admins, 'nbadmins', [people.alice.dn]);
    await group(groups.engineers, 'nbeng', [people.dave.dn]);
    await group(groups.staff, 'nbstaff', [groups.engineers]);
  }).catch(async (error: unknown) => {
    await remove().catch(() => undefined);
    throw error;
  });
  const { svc, alice, bob, carol, dave } = people;
  return {
    run,
    ou,
    remove,
    serviceAccount: { dn: svc.dn, password: svc.password },
    alice,
    bob,
    carol,
    dave,
    groups,
    replace: (dn, attribute, value) =>
      admin((client) =>
        client.modify(
          dn,
          new Change({
            operation: 'replace',
            modification: new Attribute({ type: attribute, values: [value] }),
          }),
        ),
      ),
    objectGuid: (dn) =>
      admin(async (client) => {
        const { searchEntries } = await client.search(dn, {
          scope: 'base',
          attributes: ['objectGUID'],
          explicitBufferAttributes: ['objectGUID'],
        });
        return searchEntries[0]!.objectGUID as Buffer;
      }),
  };
}

export interface LdapUser {
  readonly uid: string;
  readonly dn: string;
  readonly password: string;
  readonly cn: string;
  readonly mail?: string;
}

export interface OpenLdapFixture {
  readonly people: string;
  readonly groupsBase: string;
  readonly alice: LdapUser;
  /** A user whose uid holds a comma, so its DN needs escaping. */
  readonly smith: LdapUser;
  readonly developers: string;
  replace(dn: string, attribute: string, value: string): Promise<void>;
  /** The run's id, which names its organizational unit. */
  readonly run: string;
  /** Deletes the run's organizational unit and everything in it, unless `LDAP_TEST_KEEP_ENTRIES=1`. */
  remove(): Promise<void>;
}

/** Creates, below `ou=nocobase-<run>`: people alice and "smith, john", and the group developers with alice. */
export async function seedOpenLdap(
  env: OpenLdapEnvironment,
  { run = runId() }: { readonly run?: string } = {},
): Promise<OpenLdapFixture> {
  const root = `ou=nocobase-${run},${env.baseDn}`;
  const people = `ou=people,${root}`;
  const groupsBase = `ou=groups,${root}`;
  const admin = <T>(work: (client: Client) => Promise<T>) =>
    withAdmin(
      env.url,
      env.caFile,
      env.adminDn,
      env.adminPassword,
      true,
      work,
      env.client,
    );
  const alice: LdapUser = {
    uid: `alice${run}`,
    dn: `uid=alice${run},${people}`,
    password: testPassword(),
    cn: 'Alice Liddell',
    mail: `alice.${run}@example.test`,
  };
  const smith: LdapUser = {
    uid: `smith, john ${run}`,
    dn: `uid=smith\\, john ${run},${people}`,
    password: testPassword(),
    cn: 'John Smith',
  };
  const developers = `cn=developers,${groupsBase}`;
  let owned = false;
  const remove = async (): Promise<void> => {
    if (!owned || keepEntries()) return;
    await admin((client) => removeSubtree(client, root));
    owned = false;
  };
  await admin(async (client) => {
    await client.add(root, {
      objectClass: ['organizationalUnit'],
      ou: `nocobase-${run}`,
    });
    owned = true;
    await client.add(people, {
      objectClass: ['organizationalUnit'],
      ou: 'people',
    });
    await client.add(groupsBase, {
      objectClass: ['organizationalUnit'],
      ou: 'groups',
    });
    for (const person of [alice, smith])
      await client.add(person.dn, {
        objectClass: ['inetOrgPerson'],
        uid: person.uid,
        cn: person.cn,
        sn: person.cn.split(' ').pop()!,
        userPassword: person.password,
        ...(person.mail ? { mail: person.mail } : {}),
      });
    await client.add(developers, {
      objectClass: ['groupOfNames'],
      cn: 'developers',
      member: [alice.dn],
    });
  }).catch(async (error: unknown) => {
    await remove().catch(() => undefined);
    throw error;
  });
  return {
    run,
    remove,
    people,
    groupsBase,
    alice,
    smith,
    developers,
    replace: (dn, attribute, value) =>
      admin((client) =>
        client.modify(
          dn,
          new Change({
            operation: 'replace',
            modification: new Attribute({ type: attribute, values: [value] }),
          }),
        ),
      ),
  };
}

/** Adds values to the settings of the database of the test OpenLDAP; `undo` removes them again. */
export async function configureOpenLdap(
  env: OpenLdapEnvironment,
  settings: Readonly<Record<string, readonly string[]>>,
): Promise<{ undo(): Promise<void> }> {
  const modify = async (operation: 'add' | 'replace', original?: Entry) => {
    const client = new Client({ url: env.url });
    try {
      await client.startTLS({ ca: readFileSync(env.caFile, 'utf8') });
      // The image's own administrator of its settings.
      await client.bind('cn=admin,cn=config', 'config');
      const { searchEntries } = await client.search('cn=config', {
        filter: `(olcSuffix=${env.baseDn})`,
      });
      const database = searchEntries[0]!;
      await client.modify(
        database.dn,
        Object.entries(settings).map(
          ([type, values]) =>
            new Change({
              operation,
              modification: new Attribute({
                type,
                values: original
                  ? [original[type] ?? []].flat().map(String)
                  : [...values],
              }),
            }),
        ),
      );
      return database;
    } finally {
      await client.unbind();
    }
  };
  const original = await modify('add');
  return {
    undo: async () => {
      await modify('replace', original);
    },
  };
}
