// An organization in a real directory server for the user sync suites: units and people below a unit of the run's own,
// which a test builds, changes and clears again as the server's administrator.
import { readFileSync } from 'node:fs';

import { Attribute, Change, Client, Control } from 'ldapts';

import {
  removeSubtree,
  testPassword,
  unicodePwd,
  type ActiveDirectoryEnvironment,
  type OpenLdapEnvironment,
} from './directories.js';

export interface PersonChange {
  readonly name?: string;
  readonly mail?: string;
  /** The unit the person is in, such as `Sales/Retail`; none by default. */
  readonly unit?: string;
  /** Only Active Directory can say so. */
  readonly disabled?: boolean;
}

/** What `person()` created. */
export interface Person {
  readonly username: string;
  readonly password: string;
}

export class Organization {
  /** The DNs of the people, by username. */
  private readonly people = new Map<string, string>();
  private readonly passwords = new Map<string, string>();
  private client?: Client;

  public constructor(
    private readonly env: ActiveDirectoryEnvironment | OpenLdapEnvironment,
    /** The run's own unit, which `open()` creates and `close()` removes. */
    public readonly base: string,
  ) {}

  private get activeDirectory(): boolean {
    return 'ldapsUrl' in this.env;
  }

  private get admin(): Client {
    if (!this.client) throw new Error('The organization is not open.');
    return this.client;
  }

  public async open(): Promise<void> {
    const { env } = this;
    const tlsOptions = { ca: readFileSync(env.caFile, 'utf8') };
    const client =
      'ldapsUrl' in env
        ? new Client({ url: env.ldapsUrl, tlsOptions })
        : new Client({ url: env.url });
    if (!('ldapsUrl' in env)) await client.startTLS(tlsOptions);
    await client.bind(env.adminDn, env.adminPassword);
    await client.add(this.base, {
      objectClass: ['top', 'organizationalUnit'],
      ou: /^ou=([^,]+)/iu.exec(this.base)![1]!,
    });
    this.client = client;
  }

  public async close(): Promise<void> {
    if (!this.client) return;
    await removeSubtree(this.client, this.base);
    await this.client.unbind();
    this.client = undefined;
  }

  /** Removes everything but the run's own unit. */
  public async clear(): Promise<void> {
    await removeSubtree(this.admin, this.base, true);
    this.people.clear();
  }

  /** The DN of a unit, such as `Sales/Retail`; of the run's own without a path. */
  public dn(path = ''): string {
    const units = path.split('/').filter(Boolean).reverse();
    return [...units.map((name) => `OU=${name}`), this.base].join(',');
  }

  public async units(...paths: readonly string[]): Promise<void> {
    for (const path of paths)
      await this.admin.add(this.dn(path), {
        objectClass: ['top', 'organizationalUnit'],
        ou: path.split('/').at(-1)!,
      });
  }

  public async person(
    username: string,
    { name = username, mail, unit, disabled = false }: PersonChange = {},
  ): Promise<Person> {
    const password = testPassword();
    const text = (type: string, ...values: string[]) =>
      new Attribute({ type, values });
    const dn = this.activeDirectory
      ? `CN=${username},${this.dn(unit)}`
      : `uid=${username},${this.dn(unit)}`;
    await this.admin.add(dn, [
      ...(this.activeDirectory
        ? [
            text(
              'objectClass',
              'top',
              'person',
              'organizationalPerson',
              'user',
            ),
            text('sAMAccountName', username),
            text('displayName', name),
            // Nobody disabled signs in, and hashing the password is what takes long: 546 needs none.
            ...(disabled
              ? [text('userAccountControl', '546')]
              : [
                  new Attribute({
                    type: 'unicodePwd',
                    values: [unicodePwd(password)],
                  }),
                  text('userAccountControl', '512'),
                ]),
          ]
        : [
            text('objectClass', 'inetOrgPerson'),
            text('uid', username),
            text('cn', name),
            text('sn', name),
            text('userPassword', password),
          ]),
      ...(mail ? [text('mail', mail)] : []),
    ]);
    this.people.set(username, dn);
    this.passwords.set(username, password);
    return { username, password };
  }

  /** What a person signs in with. */
  public credentials(username: string): Person {
    return { username, password: this.passwords.get(username)! };
  }

  public set(username: string, attribute: string, value: string) {
    return this.admin.modify(
      this.people.get(username)!,
      new Change({
        operation: 'replace',
        modification: new Attribute({ type: attribute, values: [value] }),
      }),
    );
  }

  public async move(username: string, unit = ''): Promise<void> {
    const old = this.people.get(username)!;
    const dn = `${old.slice(0, old.indexOf(','))},${this.dn(unit)}`;
    await this.admin.modifyDN(old, dn);
    this.people.set(username, dn);
  }

  public async remove(username: string): Promise<void> {
    await this.admin.del(this.people.get(username)!);
  }

  public add(dn: string, attributes: Attribute[]): Promise<void> {
    return this.admin.add(dn, attributes);
  }

  /** Deletes an entry that refers to another server, instead of asking that server to. */
  public deleteReferral(dn: string): Promise<void> {
    return this.admin.del(dn, new Control('2.16.840.1.113730.3.4.2'));
  }
}
