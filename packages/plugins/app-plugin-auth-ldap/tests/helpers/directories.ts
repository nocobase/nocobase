// Seeds the real directory servers `pnpm test:integration` starts, or an existing domain controller it is pointed at.
// Every run writes below an organizational unit of its own, so runs never meet each other's entries; started servers
// are thrown away afterwards, while an existing domain controller keeps the run's organizational unit.
import { randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';

import { Attribute, Change, Client } from 'ldapts';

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
}

/** The Active Directory domain controller: the Samba AD DC `pnpm test:integration` started, or one it was pointed at. */
export function activeDirectoryEnvironment():
  ActiveDirectoryEnvironment | undefined {
  const env = process.env;
  if (!env.LDAP_TEST_AD_LDAPS_URL || !env.LDAP_TEST_CA_FILE) return undefined;
  return {
    ldapUrl: env.LDAP_TEST_AD_LDAP_URL ?? '',
    ldapsUrl: env.LDAP_TEST_AD_LDAPS_URL,
    baseDn: env.LDAP_TEST_AD_BASE_DN ?? '',
    adminDn: env.LDAP_TEST_AD_ADMIN_DN ?? '',
    adminPassword: env.LDAP_TEST_AD_ADMIN_PASSWORD ?? '',
    upnSuffix: env.LDAP_TEST_AD_UPN_SUFFIX ?? '',
    caFile: env.LDAP_TEST_CA_FILE,
  };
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

/** A short random suffix; sAMAccountName allows only 20 characters. */
export const runId = (): string => randomBytes(3).toString('hex');

async function withAdmin<T>(
  url: string,
  ca: string,
  dn: string,
  password: string,
  startTls: boolean,
  work: (client: Client) => Promise<T>,
): Promise<T> {
  const tlsOptions = { ca: readFileSync(ca, 'utf8') };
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
const unicodePwd = (password: string): Buffer =>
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
): Promise<AdFixture> {
  const run = runId();
  const ou = `OU=nocobase-${run},${env.baseDn}`;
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
    const sAMAccountName = `${name}-${run}`;
    return {
      sAMAccountName,
      upn: `${sAMAccountName}@${env.upnSuffix}`,
      dn: `CN=${name} ${run},${ou}`,
      // Without the account or display name in it: Windows AD's default password complexity refuses those.
      password: `Pw-${run}-${name.charCodeAt(0)}x${name.length}9a!Xq`,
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
  await admin(async (client) => {
    await client.add(ou, {
      objectClass: ['top', 'organizationalUnit'],
      ou: `nocobase-${run}`,
    });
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
        sAMAccountName: `${name}-${run}`,
        member: members,
      });
    await group(groups.admins, 'nbadmins', [people.alice.dn]);
    await group(groups.engineers, 'nbeng', [people.dave.dn]);
    await group(groups.staff, 'nbstaff', [groups.engineers]);
  });
  const { svc, alice, bob, carol, dave } = people;
  return {
    ou,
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
}

/** Creates, below `ou=nocobase-<run>`: people alice and "smith, john", and the group developers with alice. */
export async function seedOpenLdap(
  env: OpenLdapEnvironment,
): Promise<OpenLdapFixture> {
  const run = runId();
  const root = `ou=nocobase-${run},${env.baseDn}`;
  const people = `ou=people,${root}`;
  const groupsBase = `ou=groups,${root}`;
  const admin = <T>(work: (client: Client) => Promise<T>) =>
    withAdmin(env.url, env.caFile, env.adminDn, env.adminPassword, true, work);
  const alice: LdapUser = {
    uid: `alice${run}`,
    dn: `uid=alice${run},${people}`,
    password: `alice-${run}-password`,
    cn: 'Alice Liddell',
    mail: `alice.${run}@example.test`,
  };
  const smith: LdapUser = {
    uid: `smith, john ${run}`,
    dn: `uid=smith\\, john ${run},${people}`,
    password: `smith-${run}-password`,
    cn: 'John Smith',
  };
  const developers = `cn=developers,${groupsBase}`;
  await admin(async (client) => {
    await client.add(root, {
      objectClass: ['organizationalUnit'],
      ou: `nocobase-${run}`,
    });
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
  });
  return {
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
