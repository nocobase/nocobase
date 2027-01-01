// User sync against real directory servers: a head office on Active Directory and a plant on OpenLDAP, in one
// application whose people also sign in with them. `pnpm test:integration` starts the servers.
import { readFileSync } from 'node:fs';

import { authorizationToken } from '@nocobase/app-plugin-authorization/server';
import { createTestApp, type TestApp } from '@nocobase/app-testing/server';
import { Attribute } from 'ldapts';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { createLdapTestServer, ORIGIN } from '../helpers/app.js';
import {
  activeDirectoryEnvironment,
  configureOpenLdap,
  openLdapEnvironment,
  runId,
} from '../helpers/directories.js';
import { memoryStoreProvider } from '../helpers/memory-store.js';
import { Organization, type Person } from '../helpers/organization.js';
import { NOTHING_TO_DO, SyncClient } from '../helpers/user-sync.js';

const activeDirectory = activeDirectoryEnvironment();
const openLdap = openLdapEnvironment();

const PLACE = {
  enabled: true,
  parentId: null as string | null,
  createDepartment: false,
  departmentName: null as string | null,
};
const SETTINGS = '/authentication/settings/authenticators';

interface UserRow {
  readonly id: string;
  readonly name: string;
  readonly username: string | null;
  readonly email: string;
}

describe.skipIf(!activeDirectory || !openLdap)('user sync', () => {
  const run = runId();
  let office: Organization;
  let plant: Organization;
  let app: TestApp;
  let sync: SyncClient;

  const officeConnection = () => ({
    directoryType: 'activeDirectory',
    url: [activeDirectory!.ldapsUrl],
    bindDn: activeDirectory!.adminDn,
    bindPassword: activeDirectory!.adminPassword,
    tls: { ca: readFileSync(activeDirectory!.caFile, 'utf8') },
    attributes: { id: 'objectGUID' },
  });
  const plantConnection = () => ({
    directoryType: 'openldap',
    url: [openLdap!.url],
    bindDn: openLdap!.adminDn,
    bindPassword: openLdap!.adminPassword,
    tls: { ca: readFileSync(openLdap!.caFile, 'utf8') },
    attributes: { id: 'entryUUID' },
  });
  const addSource = async (name: 'office' | 'plant', change: object = {}) =>
    sync.addSource(name, {
      authenticator: name,
      options: await sync.defaults(name),
      ...change,
    });
  const both = async () => ({
    company: await addSource('office'),
    factory: await addSource('plant'),
  });
  const signIn = async (
    authenticator: string,
    credentials: Person,
  ): Promise<string> => {
    const response = await app.request(`/auth/sign-in/ldap/${authenticator}`, {
      method: 'POST',
      headers: { origin: ORIGIN, 'content-type': 'application/json' },
      body: JSON.stringify(credentials),
    });
    expect(response.status).toBe(200);
    return ((await response.json()) as { user: { id: string } }).user.id;
  };
  const users = (username: string) =>
    sync.select<UserRow>('user', { username });
  const userOf = async (username: string): Promise<UserRow> => {
    const found = await users(username);
    expect(found).toHaveLength(1);
    return found[0]!;
  };
  const accountsOf = async (userId: string) =>
    (await sync.select<{ providerId: string }>('account', { userId }))
      .map(({ providerId }) => providerId)
      .sort();
  const setsOf = async (userId: string) =>
    (
      await app.application.container
        .resolve(authorizationToken)
        .permissionSets.listAssignments()
    )
      .filter(({ subject }) => subject.id === userId)
      .map(({ permissionSet }) => permissionSet);
  const changeUser = (id: string, values: Record<string, unknown>) =>
    app.connection.query
      .updateTable('user')
      .set(values)
      .where('id', '=', id)
      .execute();
  const codes = (item: { notes: readonly { code: string }[] } | undefined) =>
    item?.notes.map(({ code }) => code);

  beforeAll(async () => {
    office = new Organization(
      activeDirectory!,
      `OU=nocobase-sync-${run},${activeDirectory!.baseDn}`,
    );
    plant = new Organization(
      openLdap!,
      `ou=nocobase-sync-${run},${openLdap!.baseDn}`,
    );
    await Promise.all([office.open(), plant.open()]);
    const policy = {
      syncName: true,
      syncEmail: true,
      defaultPermissionSets: ['member', 'staff'],
    };
    app = await createTestApp({
      createServer: createLdapTestServer(
        (application) => {
          application.addServiceProvider(memoryStoreProvider());
          application.config.mergeDefaults({
            auth: {
              authenticators: {
                office: {
                  type: 'ldap',
                  ...officeConnection(),
                  userSearch: { base: office.base },
                  users: policy,
                },
                plant: {
                  type: 'ldap',
                  ...plantConnection(),
                  userSearch: { base: plant.base },
                  users: { ...policy, defaultPermissionSets: ['member'] },
                },
              },
            },
          });
        },
        { authPlugins: () => [], userSync: true },
      ),
    });
    await app.application.container
      .resolve(authorizationToken)
      .permissionSets.create({ key: 'staff', title: 'Staff', grants: [] });
    sync = await SyncClient.signIn(app);
  }, 120_000);

  afterAll(async () => {
    try {
      await app?.close();
    } finally {
      await Promise.all([office?.close(), plant?.close()]);
    }
  }, 60_000);

  beforeEach(async () => {
    const { body } = await sync.send('GET', '/userSync/sources');
    for (const { id } of body.data)
      await sync.send('DELETE', `/userSync/sources/${id}`);
    for (const table of ['departmentAssignments', 'departments'])
      await app.connection.query.deleteFrom(table).allowAllRows().execute();
    const administrator = (
      await sync.select<UserRow>('user', { username: 'nocobase' })
    )[0]!.id;
    for (const [table, field] of [
      ['account', 'userId'],
      ['user', 'id'],
    ] as const)
      await app.connection.query
        .deleteFrom(table)
        .where(field, '!=', administrator)
        .execute();
    await Promise.all([office.clear(), plant.clear()]);
  });

  it('reads Active Directory: nested units, people in none, disabled people and the identifier of a sign-in', async () => {
    await office.units('Sales', 'Sales/Retail', 'IT');
    await office.person('ada', {
      name: 'Ada Lovelace',
      mail: 'ada@corp.test',
      unit: 'Sales/Retail',
    });
    await office.person('grace', { unit: 'IT' });
    await office.person('tim');
    await office.person('left', { unit: 'Sales', disabled: true });
    const id = await signIn('office', office.credentials('ada'));

    const source = await addSource('office');
    expect(await sync.sync(source)).toMatchObject({
      result: 'success',
      complete: true,
      usersRead: 4,
      departmentsRead: 3,
      counts: { created: 5, linked: 0 },
    });
    expect(Object.keys(await sync.departments()).sort()).toEqual([
      'IT',
      'Sales',
      'Sales/Retail',
    ]);
    expect(await sync.departmentsOf(id)).toEqual(['*Sales/Retail']);
    expect(await sync.departmentsOf((await userOf('grace')).id)).toEqual([
      '*IT',
    ]);
    expect(await sync.departmentsOf((await userOf('tim')).id)).toEqual([]);
    expect(await users('left')).toEqual([]);
    expect(await sync.sync(source)).toMatchObject(NOTHING_TO_DO);

    await office.set('ada', 'userAccountControl', '514');
    expect(await sync.sync(source)).toMatchObject({
      users: { 'Ada Lovelace': { notes: [{ code: 'SOURCE_DISABLED' }] } },
    });
  });

  it('reads more people than one page holds from both servers', async () => {
    // Active Directory answers at most 1,000 without pages; a page holds 500.
    const counts = { office: 1_010, plant: 510 };
    const fill = async (organization: Organization, count: number) => {
      const names = Array.from({ length: count }, (_, index) => `p${index}`);
      while (names.length)
        await Promise.all(
          names
            .splice(0, 50)
            .map((name) => organization.person(name, { disabled: true })),
        );
    };
    await Promise.all([fill(office, counts.office), fill(plant, counts.plant)]);
    const { company, factory } = await both();
    expect(await sync.sync(company)).toMatchObject({
      result: 'success',
      complete: true,
      usersRead: counts.office,
    });
    expect(await sync.sync(factory, { users: 'ignoreOnce' })).toMatchObject({
      result: 'success',
      complete: true,
      usersRead: counts.plant,
    });
  }, 120_000);

  it('syncs the whole domain without reporting the partitions of every Active Directory', async () => {
    await office.person('ada', { mail: 'ada@corp.test' });
    const source = await addSource('office', {
      options: {
        baseDn: activeDirectory!.baseDn,
        userFilter: '(|(sAMAccountName=ada)(sAMAccountName=Administrator))',
      },
    });
    expect(await sync.sync(source)).toMatchObject({
      result: 'success',
      complete: true,
      issues: [],
      usersRead: 2,
    });
    expect(Object.keys(await sync.departments())).toContain(
      'Domain Controllers',
    );
    // In `CN=Users`, which is no department.
    const { id } = await userOf('administrator');
    expect(await sync.departmentsOf(id)).toEqual([]);
  });

  it('names a part another server holds, and neither takes anybody for missing nor hands them over', async () => {
    const text = (type: string, ...values: string[]) =>
      new Attribute({ type, values });
    await plant.person('ada');
    await office.person('ada', { name: 'Ada of the office' });
    const source = await addSource('plant');
    const other = await addSource('office');
    await sync.sync(source);
    await sync.sync(other);
    await plant.remove('ada');
    const referral = `ou=Elsewhere,${plant.base}`;
    await plant.add(referral, [
      text('objectClass', 'referral', 'extensibleObject'),
      text('ou', 'Elsewhere'),
      text('ref', `ldap://other.example.test/${referral}`),
    ]);
    try {
      expect(await sync.sync(source)).toMatchObject({
        complete: false,
        issues: [
          {
            item: expect.stringMatching(/^ou=Elsewhere,/iu),
            code: 'UNREADABLE',
          },
        ],
        users: {},
      });
      await sync.sync(other);
      expect((await userOf('ada')).name).toBe('ada');
    } finally {
      await plant.deleteReferral(referral);
    }
    expect(await sync.sync(source)).toMatchObject({ complete: true });
    await sync.sync(other);
    expect((await userOf('ada')).name).toBe('Ada of the office');
  });

  it('says why a directory cannot be read, and writes nothing', async () => {
    const source = await addSource('plant');
    await plant.person('ada');
    const failing = async (options: object) => {
      expect(await sync.updateSource(source.id, { options })).toMatchObject({
        status: 200,
      });
      return sync.sync(source);
    };
    expect(
      await failing({
        baseDn: `ou=missing,${plant.base}`,
        userFilter: '(uid=*)',
      }),
    ).toMatchObject({
      phase: 'readFailed',
      error: {
        code: 'CONFIG_INVALID',
        message: expect.stringContaining('The base DN does not exist'),
      },
    });
    expect(await users('ada')).toEqual([]);
    expect(
      await sync.updateSource(source.id, {
        options: { baseDn: 'nowhere', userFilter: '(uid=*' },
      }),
    ).toMatchObject({ status: 400 });
  });

  it('reads as a service account that may only read, and stops at the limit the server sets it', async () => {
    const reader = 'reader';
    const people = Array.from({ length: 12 }, (_, index) => `p${index}`);
    await plant.units('Open');
    await plant.person(reader);
    for (const name of people) await plant.person(name, { unit: 'Open' });
    const by = `by dn.exact="uid=${reader},${plant.base}"`;
    const allowed = await configureOpenLdap(openLdap!, {
      olcAccess: [`{0}to dn.subtree="${plant.base}" ${by} read by * break`],
    });
    try {
      const { password } = plant.credentials(reader);
      const source = await addSource('plant', {
        connectionMode: 'standalone',
        authenticator: null,
        connection: {
          ...plantConnection(),
          bindDn: `uid=${reader},${plant.base}`,
          bindPassword: password,
        },
        options: await sync.defaults('plant'),
      });
      expect(await sync.sync(source)).toMatchObject({
        result: 'success',
        usersRead: people.length + 1,
        departmentsRead: 1,
      });
      const limited = await configureOpenLdap(openLdap!, {
        olcLimits: [
          `{0}dn.exact="uid=${reader},${plant.base}" size.soft=5 size.hard=5 size.prtotal=5`,
        ],
      });
      try {
        const failed = await sync.sync(source);
        expect(failed).toMatchObject({ phase: 'readFailed', users: {} });
        expect(JSON.stringify(failed.error)).toMatch(/limit/iu);
      } finally {
        await limited.undo();
      }
    } finally {
      await allowed.undo();
    }
  });

  it('tests a connection of its own, and keeps its password for the server it was entered for', async () => {
    const connection = plantConnection();
    const test = (change: object, sourceId?: string) =>
      sync.send('POST', '/userSync/sources/testConnection', {
        sourceType: 'ldap',
        connection: { ...connection, ...change },
        ...(sourceId ? { sourceId } : {}),
      });
    expect(await test({})).toMatchObject({ status: 204 });
    for (const [change, message] of [
      [{ url: ['ldap://127.0.0.1:1'] }, 'refused the connection'],
      [{ tls: undefined }, 'StartTLS failed'],
      [{ bindPassword: 'wrong-password' }, 'refused the service account'],
    ] as const) {
      const answer = await test(change);
      expect(answer.status).toBe(400);
      expect(answer.body.error.message).toContain(message);
      expect(answer.text).not.toContain('wrong-password');
      expect(answer.text).not.toContain(connection.bindPassword);
    }

    await plant.person('ada');
    const source = await addSource('plant', {
      connectionMode: 'standalone',
      authenticator: null,
      connection,
      options: { baseDn: plant.base, userFilter: '(uid=*)' },
    });
    const shown = await sync.send('GET', `/userSync/sources/${source.id}`);
    expect(shown.body.data.connection.bindPassword).toEqual({ set: true });
    expect(shown.text).not.toContain(connection.bindPassword);
    const { bindPassword: _password, ...kept } = connection;
    expect(
      await sync.updateSource(source.id, { connection: kept }),
    ).toMatchObject({ status: 200 });
    expect(await sync.sync(source)).toMatchObject({ usersRead: 1 });
    // Another server would receive the saved password.
    const moved = { ...kept, url: ['ldap://127.0.0.1:1'] };
    const required = {
      status: 400,
      body: { error: { reason: 'USER_SYNC_SECRET_REQUIRED' } },
    };
    expect(
      await sync.updateSource(source.id, { connection: moved }),
    ).toMatchObject(required);
    expect(
      await test({ ...moved, bindPassword: undefined }, source.id),
    ).toMatchObject(required);
  });

  it('finds its people again when a connection of its own is replaced by an authenticator', async () => {
    await office.person('ada', { mail: 'ada@corp.test' });
    await office.person('grace');
    await office.person('tim');
    const own = await addSource('office', {
      connectionMode: 'standalone',
      authenticator: null,
      connection: officeConnection(),
      options: await sync.defaults('office'),
      departments: { ...PLACE, enabled: false },
    });
    expect(await sync.sync(own)).toMatchObject({ counts: { created: 3 } });
    const ids = {
      ada: (await userOf('ada')).id,
      grace: (await userOf('grace')).id,
      tim: (await userOf('tim')).id,
    };
    // Neither has an email, and one of them gets the username back in time.
    await changeUser(ids.grace, { username: null });
    await changeUser(ids.tim, { username: null });
    await sync.send('DELETE', `/userSync/sources/${own.id}`);
    await changeUser(ids.grace, { username: 'grace' });

    const linked = await addSource('office', {
      departments: { ...PLACE, enabled: false },
    });
    expect(await sync.sync(linked)).toMatchObject({
      users: {
        ada: { result: 'link' },
        grace: { result: 'link' },
        tim: { result: 'create' },
      },
    });
    expect(await signIn('office', office.credentials('ada'))).toBe(ids.ada);
    expect(await signIn('office', office.credentials('grace'))).toBe(ids.grace);
    expect(await signIn('office', office.credentials('tim'))).not.toBe(ids.tim);
  });

  it('keeps the departments of two directories apart', async () => {
    await office.units('Production');
    await plant.units('Production', 'Production/Line 1');
    await plant.person('roger', { unit: 'Production/Line 1' });
    const { company, factory } = await both();
    await sync.sync(company);
    const before = await sync.departments();
    expect(await sync.sync(factory)).toMatchObject({
      departments: { Production: { result: 'ignore' } },
    });
    expect(await sync.departments()).toEqual(before);

    const { body } = await sync.send('POST', '/departments', {
      name: 'Group',
      parentId: null,
    });
    await sync.updateSource(factory.id, {
      departments: {
        ...PLACE,
        parentId: body.data.id,
        createDepartment: true,
        departmentName: 'Suzhou',
      },
    });
    await sync.sync(factory);
    expect(Object.keys(await sync.departments()).sort()).toEqual([
      'Group',
      'Group/Suzhou',
      'Group/Suzhou/Production',
      'Group/Suzhou/Production/Line 1',
      'Production',
    ]);
    expect(await sync.departmentsOf((await userOf('roger')).id)).toEqual([
      '*Group/Suzhou/Production/Line 1',
    ]);
    expect(await sync.sync(company)).toMatchObject(NOTHING_TO_DO);
  });

  it('may take a name over once the other directory is deleted', async () => {
    await office.units('Production');
    await plant.units('Production', 'Production/Line 1');
    const { company, factory } = await both();
    await sync.sync(company);
    await sync.sync(factory);
    await sync.send('DELETE', `/userSync/sources/${company.id}`);
    expect(await sync.sync(factory, { departments: 'rename' })).toMatchObject({
      result: 'success',
    });
    const paths = Object.keys(await sync.departments());
    expect(paths).toHaveLength(3);
    expect(paths).toEqual(
      expect.arrayContaining(['Production', 'Production/Line 1']),
    );
  });

  it('hands a person over only once the first directory surely lost them', async () => {
    await office.units('Staff', 'Staff/Sales');
    await plant.units('Plant');
    await office.person('roger', { name: 'Roger', unit: 'Staff/Sales' });
    await plant.person('roger', { name: 'Roger of the plant', unit: 'Plant' });
    const options = {
      ...(await sync.defaults('office')),
      baseDn: office.dn('Staff'),
    };
    const company = await addSource('office', { options });
    const factory = await addSource('plant');
    await sync.sync(company);
    const { id } = await userOf('roger');
    expect(
      codes((await sync.sync(factory)).users['Roger of the plant']),
    ).toContain('PROFILE_KEPT');
    expect(await userOf('roger')).toMatchObject({ id, name: 'Roger' });
    expect(await sync.departmentsOf(id)).toEqual(['*Sales', 'Plant']);

    // Not readable is not gone.
    await office.move('roger');
    await sync.updateSource(company.id, {
      options: { ...options, baseDn: `OU=gone,${office.base}` },
    });
    await sync.sync(company);
    await sync.sync(factory);
    expect(await userOf('roger')).toMatchObject({ id, name: 'Roger' });

    await sync.updateSource(company.id, { options });
    expect(await sync.sync(company)).toMatchObject({ complete: true });
    expect(
      codes((await sync.sync(factory)).users['Roger of the plant']),
    ).toContain('PROFILE_TAKEN');
    expect(await userOf('roger')).toMatchObject({
      id,
      name: 'Roger of the plant',
    });
    // Somebody who is missing is only pointed out, so the old department stays.
    expect(await sync.departmentsOf(id)).toEqual(['*Plant', 'Sales']);

    // Coming back does not take the person over again.
    await office.move('roger', 'Staff/Sales');
    await sync.sync(company);
    expect(await userOf('roger')).toMatchObject({
      id,
      name: 'Roger of the plant',
    });
    expect(await sync.departmentsOf(id)).toEqual(['*Plant', 'Sales']);
  });

  it('hands a person over when the first directory is deleted, and not back when it is added again', async () => {
    await office.units('Sales');
    await plant.units('Plant');
    await office.person('roger', { name: 'Roger', unit: 'Sales' });
    await plant.person('roger', { name: 'Roger of the plant', unit: 'Plant' });
    const { company, factory } = await both();
    await sync.sync(company);
    await sync.sync(factory);
    const { id } = await userOf('roger');
    await sync.send('DELETE', `/userSync/sources/${company.id}`);
    expect(
      codes((await sync.sync(factory)).users['Roger of the plant']),
    ).toContain('PROFILE_TAKEN');
    expect(await sync.departmentsOf(id)).toEqual(['*Plant', 'Sales']);

    const again = await addSource('office');
    await sync.sync(again, { departments: 'rename' });
    await sync.sync(factory);
    expect(await userOf('roger')).toMatchObject({
      id,
      name: 'Roger of the plant',
    });
    expect((await sync.departmentsOf(id))[0]).toBe('*Plant');
  });

  it('takes the primary department from the directory that syncs departments', async () => {
    await office.units('Sales');
    await plant.units('Plant');
    await office.person('roger', { name: 'Roger', unit: 'Sales' });
    await plant.person('roger', { name: 'Roger P.', unit: 'Plant' });
    const company = await addSource('office', {
      departments: { ...PLACE, enabled: false },
    });
    const factory = await addSource('plant');
    await sync.sync(company);
    await sync.sync(factory);
    const { id, name } = await userOf('roger');
    expect(name).toBe('Roger');
    expect(await sync.departmentsOf(id)).toEqual(['*Plant']);

    await sync.updateSource(company.id, { departments: PLACE });
    await sync.sync(company);
    expect(await sync.departmentsOf(id)).toEqual(['*Sales', 'Plant']);
    await sync.sync(factory);
    for (const source of [company, factory])
      expect(await sync.sync(source)).toMatchObject(NOTHING_TO_DO);
    expect(await sync.departmentsOf(id)).toEqual(['*Sales', 'Plant']);
  });

  it('keeps one email however often two directories take turns, and restores it after a sign-in', async () => {
    await office.person('roger', { mail: 'roger@corp.test' });
    await plant.person('roger', { mail: 'roger@plant.test' });
    const { company, factory } = await both();
    for (let round = 0; round < 2; round += 1)
      for (const source of [company, factory]) {
        await sync.sync(source);
        expect((await userOf('roger')).email).toBe('roger@corp.test');
      }
    const { id } = await userOf('roger');
    expect(await accountsOf(id)).toEqual(['office', 'plant']);

    expect(await signIn('plant', plant.credentials('roger'))).toBe(id);
    expect((await userOf('roger')).email).toBe('roger@plant.test');
    expect(await sync.sync(company)).toMatchObject({
      users: { roger: { result: 'update' } },
    });
    expect((await userOf('roger')).email).toBe('roger@corp.test');
  });

  it('links the people of a new directory that replaces an old one', async () => {
    await office.units('Sales');
    await office.person('ada', { mail: 'ada@corp.test', unit: 'Sales' });
    const old = await addSource('office');
    await sync.sync(old);
    const { id } = await userOf('ada');
    await sync.send('DELETE', `/userSync/sources/${old.id}`);

    await plant.units('Sales');
    await plant.person('ada', { mail: 'ada@corp.test', unit: 'Sales' });
    const next = await addSource('plant');
    expect(await sync.sync(next, { departments: 'rename' })).toMatchObject({
      users: { ada: { result: 'link' } },
      departments: { Sales: { result: 'create' } },
    });
    expect((await userOf('ada')).id).toBe(id);
  });

  it('reminds of a person only once no directory has them any more', async () => {
    await office.person('ada', { mail: 'ada@corp.test' });
    await plant.person('ada', { mail: 'ada@corp.test' });
    const { company, factory } = await both();
    await sync.sync(company);
    await sync.sync(factory);
    await office.remove('ada');
    expect((await sync.sync(company)).users).toEqual({});
    await plant.remove('ada');
    expect((await sync.sync(factory)).users).toMatchObject({
      ada: { notes: [{ code: 'SOURCE_MISSING' }] },
    });
    expect(await users('ada')).toHaveLength(1);
  });

  it('comes to the same account whether somebody signs in or is synced first', async () => {
    await office.person('ada', { name: 'Ada', mail: 'ada@corp.test' });
    await office.person('grace', { name: 'Grace', mail: 'grace@corp.test' });
    await plant.person('tim', { name: 'Tim', mail: 'tim@plant.test' });
    await plant.person('eve', { name: 'Eve', mail: 'eve@plant.test' });
    const { company, factory } = await both();
    const ada = await signIn('office', office.credentials('ada'));
    const eve = await signIn('plant', plant.credentials('eve'));
    expect((await setsOf(ada)).sort()).toEqual(['member', 'staff']);
    expect(await setsOf(eve)).toEqual(['member']);
    expect(await sync.sync(company)).toMatchObject({
      result: 'success',
      users: { Grace: { result: 'create' } },
    });
    expect(await sync.sync(factory)).toMatchObject({
      result: 'success',
      users: { Tim: { result: 'create' } },
    });
    const grace = await signIn('office', office.credentials('grace'));
    const tim = await signIn('plant', plant.credentials('tim'));
    for (const [id, username, name, provider] of [
      [ada, 'ada', 'Ada', 'office'],
      [grace, 'grace', 'Grace', 'office'],
      [eve, 'eve', 'Eve', 'plant'],
      [tim, 'tim', 'Tim', 'plant'],
    ] as const) {
      const directory = provider === 'office' ? office : plant;
      expect(await signIn(provider, directory.credentials(username))).toBe(id);
      expect(await userOf(username)).toMatchObject({ id, name });
      expect(await accountsOf(id)).toEqual([provider]);
      expect((await setsOf(id)).sort()).toEqual(
        provider === 'office' ? ['member', 'staff'] : ['member'],
      );
    }
  });

  it('leaves somebody alone who signs in for the first time after the preview', async () => {
    await office.units('Sales');
    await office.person('ada', { mail: 'ada@corp.test', unit: 'Sales' });
    const source = await addSource('office');
    let id = '';
    expect(
      await sync.sync(source, {
        beforeConfirm: async () => {
          id = await signIn('office', office.credentials('ada'));
        },
      }),
    ).toMatchObject({
      result: 'partial',
      users: {
        ada: { result: 'error', notes: [{ code: 'CHANGED_SINCE_REVIEW' }] },
      },
    });
    expect((await userOf('ada')).id).toBe(id);
    expect(await accountsOf(id)).toEqual(['office']);
    expect(await setsOf(id)).toEqual(['member', 'staff']);
    expect(await sync.departmentsOf(id)).toEqual([]);
    await sync.sync(source);
    expect(await sync.departmentsOf(id)).toEqual(['*Sales']);
  });

  it('cannot be synced after the external ID attribute of its authenticator changed, until that is undone', async () => {
    await office.person('ada');
    const source = await addSource('office');
    await sync.sync(source);
    const change = async (id: string, confirm: boolean) =>
      sync.send('PATCH', `${SETTINGS}/office`, {
        revision: (
          app.application.config as unknown as {
            revisions(): { store: string };
          }
        ).revisions().store,
        values: { attributes: { id } },
        ...(confirm ? { confirmIdentityChange: true } : {}),
      });
    const asked = await change('entryUUID', false);
    expect(asked).toMatchObject({
      status: 400,
      body: {
        error: {
          reason: 'AUTHENTICATION_IDENTITY_CHANGE_CONFIRM_REQUIRED',
          metadata: { linkedAccountCount: 1 },
        },
      },
    });
    expect(await sync.source(source.id)).toMatchObject({ problems: [] });

    expect(await change('entryUUID', true)).toMatchObject({ status: 200 });
    expect(await sync.source(source.id)).toMatchObject({
      problems: ['identityChanged'],
    });
    expect(await sync.start(source.id)).toMatchObject({ status: 400 });
    expect(await change('objectGUID', true)).toMatchObject({ status: 200 });
    expect(await sync.sync(source)).toMatchObject(NOTHING_TO_DO);
  });
});
