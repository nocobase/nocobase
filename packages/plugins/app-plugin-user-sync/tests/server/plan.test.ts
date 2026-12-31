import { describe, expect, it } from 'vitest';

import { buildPlan } from '../../server/plan/build.js';
import {
  DepartmentNameTakenError,
  DepartmentPlacementError,
  planDepartments,
  type DepartmentPlanInput,
} from '../../server/plan/departments.js';
import {
  checkSnapshot,
  DEPARTMENT_LIMIT,
  USER_LIMIT,
} from '../../server/plan/snapshot.js';
import type {
  AccountBase,
  AccountLink,
  Choice,
  DepartmentChoice,
  DirectoryBase,
  PlanEntry,
  PlanInput,
  PlanUser,
} from '../../server/plan/types.js';

const account = (
  id: string,
  change: Partial<AccountBase> = {},
): AccountBase => ({
  id,
  name: id,
  username: id.toLowerCase(),
  email: `${id.toLowerCase()}@example.com`,
  disabled: false,
  deleted: false,
  service: false,
  unrestricted: false,
  boundIds: [],
  links: [],
  assignments: [],
  ...change,
});
const link = (
  sourceId: string,
  change: Partial<AccountLink> = {},
): AccountLink => ({
  sourceId,
  externalId: 'x-1',
  linkedAt: '2026-01-01T00:00:00.000Z',
  state: 'active',
  owned: false,
  assignmentIds: [],
  primaryDepartmentId: null,
  ...change,
});

interface Person extends Partial<PlanUser> {
  /** Accounts this one leads to. */
  readonly known?: AccountBase;
  readonly byUsername?: AccountBase;
  readonly byEmail?: AccountBase;
  readonly choice?: Choice;
  readonly alwaysIgnored?: boolean;
  readonly missing?: boolean;
}
const entry = (
  {
    known,
    byUsername,
    byEmail,
    choice,
    alwaysIgnored,
    missing,
    ...user
  }: Person,
  index: number,
): PlanEntry => {
  const externalId = user.externalId ?? `e-${index + 1}`;
  return {
    externalId,
    user: missing
      ? null
      : {
          externalId,
          name: `Person ${index + 1}`,
          username: `person${index + 1}`,
          email: `person${index + 1}@example.com`,
          disabled: false,
          departments: null,
          primaryDepartmentId: null,
          ...user,
        },
    base: {
      boundTo: null,
      mappedTo: known?.id ?? null,
      byUsername: byUsername?.id ?? null,
      byEmail: byEmail?.id ?? null,
      accounts: [
        ...new Map(
          [known, byUsername, byEmail].flatMap((found) =>
            found ? [[found.id, found]] : [],
          ),
        ).values(),
      ],
    },
    choice: choice ?? null,
    alwaysIgnored: alwaysIgnored ?? false,
  };
};
type Settings = Partial<Omit<PlanInput['settings'], 'policy'>> &
  Partial<PlanInput['settings']['policy']>;
const plan = (
  people: readonly Person[],
  {
    settings: {
      linkByUsername = true,
      linkByEmail = true,
      createAccounts = true,
      ...policy
    } = {},
    ...input
  }: Partial<Omit<PlanInput, 'settings' | 'users'>> & {
    settings?: Settings;
  } = {},
) =>
  buildPlan({
    sourceId: 'ad',
    sourceName: 'Company AD',
    providerId: 'ad',
    settings: {
      linkByUsername,
      linkByEmail,
      createAccounts,
      policy: {
        updateName: true,
        updateEmail: true,
        permissionSets: [],
        ...policy,
      },
      departments: null,
    },
    departments: null,
    complete: true,
    sources: {
      ad: { name: 'Company AD', syncUsers: true, syncDepartments: true },
      plant: { name: 'Plant', syncUsers: true, syncDepartments: true },
    },
    now: '2026-06-01T00:00:00.000Z',
    ...input,
    users: people.map(entry),
  });
const codes = (item: { notes: readonly { code: string }[] }) =>
  item.notes.map(({ code }) => code);

describe('matching accounts', () => {
  const ada = account('ada', { name: 'Ada' });

  it.each([
    ['both', { byUsername: ada, byEmail: ada }],
    ['username', { byUsername: ada }],
    ['email', { byEmail: ada }],
  ] as const)(
    'links the same name with the same %s without asking',
    (by, found) => {
      // Surrounding spaces and case do not make a name another one.
      const [item] = plan([{ name: ' ADA', ...found }]);
      expect(item).toMatchObject({
        result: 'link',
        review: null,
        notes: [{ code: 'LINKED_AUTO', params: { by } }],
        plan: { action: 'link', accountId: 'ada', auto: true },
      });
    },
  );

  it.each<[string, Person, Settings]>([
    ['another name', { name: 'Adam', byUsername: ada }, {}],
    ['no name in the source', { name: null, byUsername: ada }, {}],
    [
      'a disabled account',
      { name: 'Ada', byEmail: { ...ada, disabled: true } },
      {},
    ],
    [
      'linking by username turned off',
      { name: 'Ada', byUsername: ada },
      { linkByUsername: false },
    ],
    [
      'both ways of linking turned off',
      { name: 'Ada', byUsername: ada, byEmail: ada },
      { linkByUsername: false, linkByEmail: false },
    ],
    [
      'an account for the username and another for the email',
      { name: 'Ada', byUsername: ada, byEmail: account('eve') },
      {},
    ],
  ])(
    'asks about %s, and ignores it without an answer',
    (_, person, settings) => {
      const [item] = plan([person], { settings });
      expect(item).toMatchObject({
        result: 'ignore',
        notes: [{ code: 'IGNORED_ONCE' }],
        plan: { action: 'none' },
      });
      expect(item.review).not.toBeNull();
    },
  );

  it('asks about two users of the source that match one account, and links neither in bulk', () => {
    const items = plan([
      { name: 'Ada', byEmail: ada },
      { name: 'Ada', byEmail: ada },
    ]);
    expect(items.map(({ review }) => review)).toEqual([
      expect.objectContaining({ shared: true, bulkLinkable: false }),
      expect.objectContaining({ shared: true, bulkLinkable: false }),
    ]);
  });

  it('links in bulk by email, also with another name, but not by username alone', () => {
    const bulk = (person: Person) => plan([person])[0].review?.bulkLinkable;
    expect(bulk({ name: 'Adam', byEmail: ada })).toBe(true);
    expect(bulk({ name: 'Adam', byUsername: ada, byEmail: ada })).toBe(true);
    expect(bulk({ name: 'Adam', byUsername: ada })).toBe(false);
    expect(bulk({ byUsername: ada, byEmail: account('eve') })).toBe(false);
    expect(bulk({ byEmail: { ...ada, disabled: true } })).toBe(false);
  });

  it.each<[string, Partial<AccountBase>]>([
    ['deleted', { deleted: true }],
    ['service', { service: true }],
    ['unrestricted', { unrestricted: true }],
    ['linkedOther', { boundIds: ['someone'] }],
    ['linkedOther', { links: [link('ad', { externalId: 'someone' })] }],
  ])('does not offer an account that is %s', (blocked, change) => {
    const [item] = plan([
      { name: 'Ada', byEmail: account('ada', { name: 'Ada', ...change }) },
    ]);
    expect(item.review?.candidates).toEqual([
      { accountId: 'ada', match: 'email', blocked },
    ]);
  });

  it('keeps the name of the account when the source has none, and uses the username for a new one', () => {
    const [linked, created] = plan([
      {
        name: null,
        byUsername: ada,
        choice: { action: 'link', targetId: 'ada' },
      },
      { name: null, username: 'grace' },
    ]);
    expect(linked.plan.profile).toEqual({ email: 'person1@example.com' });
    expect(created.plan.create).toMatchObject({ name: 'grace' });
  });

  it('leaves out who is always ignored, also when their account is known or new', () => {
    const items = plan([
      { alwaysIgnored: true, byEmail: ada },
      { alwaysIgnored: true, email: 'shared@example.com' },
      { email: 'shared@example.com' },
    ]);
    expect(items.map(codes)).toEqual([
      ['IGNORED_ALWAYS'],
      ['IGNORED_ALWAYS'],
      // The one that is ignored does not claim the address.
      [],
    ]);
    expect(items[0].review).toBeNull();
  });

  it('skips who is disabled in the source and has no account', () => {
    expect(plan([{ disabled: true, byEmail: ada }])[0]).toMatchObject({
      result: null,
      review: null,
    });
  });
});

describe('new accounts', () => {
  it('gives an email several new users share to none of them, and says who the others are', () => {
    const items = plan([
      { name: 'Ada', email: 'team@example.com' },
      { name: 'Grace', email: 'team@example.com' },
    ]);
    expect(items.map(({ notes }) => notes)).toEqual([
      [{ code: 'EMAIL_SHARED', params: { names: 'Grace' } }],
      [{ code: 'EMAIL_SHARED', params: { names: 'Ada' } }],
    ]);
    const emails = items.map((item) => item.plan.create?.email);
    expect(new Set(emails).size).toBe(2);
    for (const email of emails) expect(email).toMatch(/\.invalid$/u);
  });

  it.each<[string, Person, string | null, readonly object[]]>([
    [
      'taken',
      {
        username: 'ada',
        byUsername: account('ada'),
        choice: { action: 'create', targetId: null },
      },
      null,
      [{ code: 'USERNAME_EMPTY', params: { reason: 'taken' } }],
    ],
    [
      'against the rules',
      { username: 'a b' },
      null,
      [{ code: 'USERNAME_EMPTY', params: { reason: 'invalid' } }],
    ],
    ['usable', { username: 'Ada.L' }, 'ada.l', []],
  ])('handles a username that is %s', (_, person, username, notes) => {
    const [item] = plan([person]);
    expect(item.plan.create?.username).toBe(username);
    expect(item.notes).toEqual(notes);
  });

  it('uses a placeholder for an email that is missing or taken', () => {
    const [none, taken] = plan([
      { email: null },
      {
        byEmail: account('ada'),
        choice: { action: 'create', targetId: null },
      },
    ]);
    expect([codes(none), codes(taken)]).toEqual([
      ['EMAIL_MISSING'],
      ['EMAIL_TAKEN'],
    ]);
  });

  it('creates none while that is turned off', () => {
    expect(
      plan([{}], { settings: { createAccounts: false } })[0],
    ).toMatchObject({ result: 'ignore', notes: [{ code: 'CREATE_DISABLED' }] });
  });
});

describe('accounts synced before', () => {
  const mine = [link('ad', { owned: true })];

  it('has nothing to do when nothing changed', () => {
    const known = account('ada', { links: mine });
    expect(
      plan([{ known, name: 'ada', username: 'other', email: known.email }])[0],
    ).toMatchObject({ result: null, notes: [], plan: { action: 'none' } });
  });

  it('replaces a placeholder by the email of the source, never the username', () => {
    const known = account('ada', { email: 'x@ad.invalid', links: mine });
    const [item] = plan(
      [{ known, name: 'ada', username: 'renamed', email: 'ada@example.com' }],
      { settings: { updateEmail: false } },
    );
    expect(item).toMatchObject({
      result: 'update',
      changes: [{ field: 'email', from: null, to: 'ada@example.com' }],
      plan: { profile: { email: 'ada@example.com' } },
    });
    expect(item.plan.profile).not.toHaveProperty('username');
  });

  it.each([false, true])(
    'reports a blocked placeholder replacement with updateEmail=%s',
    (updateEmail) => {
      const known = account('ada', { email: 'x@ad.invalid', links: mine });
      const byEmail = account('taken');
      const [item] = plan(
        [{ known, name: 'ada', email: byEmail.email, byEmail }],
        { settings: { updateEmail } },
      );
      expect(item).toMatchObject({
        result: 'reminder',
        notes: [{ code: 'EMAIL_KEPT' }],
        changes: [],
      });
      expect(item.plan.profile).toBeUndefined();
    },
  );

  it('keeps an email whose new value belongs to someone else, as a reminder', () => {
    const known = account('ada', { links: mine });
    expect(
      plan([
        {
          known,
          name: 'ada',
          email: 'eve@example.com',
          byEmail: account('eve'),
        },
      ])[0],
    ).toMatchObject({
      result: 'reminder',
      notes: [{ code: 'EMAIL_KEPT' }],
      changes: [],
    });
  });

  it.each<[string, Partial<AccountBase>, Person, string | null]>([
    ['disabled in the source only', {}, { disabled: true }, 'SOURCE_DISABLED'],
    ['disabled in both', { disabled: true }, { disabled: true }, null],
    ['disabled here only', { disabled: true }, {}, 'LOCAL_DISABLED'],
    ['deleted here', { deleted: true }, {}, 'LOCAL_DELETED'],
    ['gone from the source', {}, { missing: true }, 'SOURCE_MISSING'],
    [
      'gone from the source and disabled here',
      { disabled: true },
      { missing: true },
      null,
    ],
    [
      'gone from the source but active in another one',
      { links: [...mine, link('plant')] },
      { missing: true },
      null,
    ],
    [
      'gone from both sources',
      { links: [...mine, link('plant', { state: 'missing' })] },
      { missing: true },
      'SOURCE_MISSING',
    ],
  ])(
    'reminds of someone %s, and changes nothing',
    (_, change, person, code) => {
      const known = account('ada', { links: mine, ...change });
      const [item] = plan([
        { known, name: 'ada', email: known.email, ...person },
      ]);
      expect(item.result).toBe(code && 'reminder');
      expect(codes(item)).toEqual(code ? [code] : []);
      expect(item.plan.action).toBe('none');
    },
  );
});

describe('which source updates an account', () => {
  const both = (change: Partial<AccountLink> = {}) =>
    account('roger', {
      links: [
        link('ad', { linkedAt: '2026-02-01T00:00:00.000Z' }),
        link('plant', { owned: true, ...change }),
      ],
    });
  const person = (known: AccountBase): Person => ({ known, name: 'Roger New' });

  it('leaves the profile to the first source', () => {
    expect(plan([person(both())])[0]).toMatchObject({
      result: null,
      plan: { owns: false },
    });
    expect(
      plan([
        {
          name: 'roger',
          byEmail: account('roger', {
            links: [link('plant', { owned: true })],
          }),
        },
      ])[0],
    ).toMatchObject({
      result: 'link',
      notes: [
        { code: 'LINKED_AUTO' },
        { code: 'PROFILE_KEPT', params: { sourceName: 'Plant' } },
      ],
      changes: [{ field: 'account' }],
    });
  });

  it.each<[string, AccountBase, Partial<PlanInput>]>([
    [
      'was deleted',
      both(),
      {
        sources: {
          ad: { name: 'Company AD', syncUsers: true, syncDepartments: true },
        },
      },
    ],
    ['no longer has the person', both({ state: 'missing' }), {}],
    [
      'no longer syncs users',
      both(),
      {
        sources: {
          ad: { name: 'Company AD', syncUsers: true, syncDepartments: true },
          plant: { name: 'Plant', syncUsers: false, syncDepartments: true },
        },
      },
    ],
  ])(
    'takes over from a source that %s, after a complete read',
    (_, known, input) => {
      const [item] = plan([person(known)], input);
      expect(item).toMatchObject({
        result: 'update',
        notes: [
          { code: 'PROFILE_TAKEN', params: { sourceName: 'Company AD' } },
        ],
        plan: { owns: true, profile: { name: 'Roger New' } },
      });
      // Someone who was not read may be the reason, so an incomplete read must not decide.
      if (input.sources && !('plant' in input.sources)) return;
      expect(
        plan([person(known)], { ...input, complete: false })[0],
      ).toMatchObject({ result: null, plan: { owns: false } });
    },
  );
});

/** Departments as `id: [name, parentId]`. */
type Units = Readonly<Record<string, readonly [string, (string | null)?]>>;
const planUnits = (
  source: Units,
  here: Units,
  {
    base,
    choices = {},
    always = [],
    ...input
  }: Partial<Omit<DepartmentPlanInput, 'base' | 'departments'>> & {
    readonly base?: Partial<DirectoryBase>;
    readonly choices?: Readonly<Record<string, DepartmentChoice>>;
    readonly always?: readonly string[];
  } = {},
) => {
  const mapped = base?.mapped ?? {};
  const ids = [
    ...Object.keys(source),
    ...Object.keys(mapped).filter((id) => !Object.hasOwn(source, id)),
  ];
  const result = planDepartments({
    placement: { parentId: null, containerName: null },
    complete: true,
    ...input,
    base: {
      departments: Object.entries(here).map(([id, [name, parentId]]) => ({
        id,
        name,
        parentId: parentId ?? null,
      })),
      mapped,
      containerId: null,
      owners: {},
      leaders: {},
      members: {},
      ...base,
    },
    departments: ids.map((externalId) => {
      const found = Object.hasOwn(source, externalId)
        ? source[externalId]
        : undefined;
      return {
        externalId,
        department: found
          ? {
              externalId,
              name: found[0],
              parentId: found[1] ?? null,
              path: null,
            }
          : null,
        alwaysIgnored: always.includes(externalId),
        choice: choices[externalId] ?? null,
      };
    }),
  });
  return {
    ...result,
    of: Object.fromEntries(
      result.items.map((item, index) => [ids[index], item]),
    ),
  };
};
const rename = (newName: string): DepartmentChoice => ({
  action: 'rename',
  newName,
});

describe('departments', () => {
  it('go below the parent of the settings, or a department created for the source', () => {
    const source: Units = { rd: ['R&D'], web: ['Web', 'rd'] };
    const top = planUnits(source, { hq: ['HQ'] });
    expect(top.of.web).toMatchObject({ result: 'create', path: ['R&D'] });
    const below = planUnits(
      source,
      { hq: ['HQ'] },
      { placement: { parentId: 'hq', containerName: 'Plant' } },
    );
    expect(below).toMatchObject({ container: 'Plant', root: '+' });
    expect(below.of.web.path).toEqual(['HQ', 'Plant', 'R&D']);
    // Found again by its ID after it was renamed. Another one with its name is never used instead.
    const planned = (here: Units, containerId: string | null) =>
      planUnits(source, here, {
        placement: { parentId: 'hq', containerName: 'Plant' },
        base: { containerId },
      });
    expect(planned({ hq: ['HQ'], c: ['Renamed'] }, 'c')).toMatchObject({
      container: null,
      root: 'c',
    });
    for (const containerId of [null, 'gone'])
      expect(() =>
        planned({ hq: ['HQ'], c: ['plant', 'hq'] }, containerId),
      ).toThrow(DepartmentNameTakenError);
  });

  it('are refused a place when the parent is gone, or below one of them', () => {
    const placement = { parentId: 'hq', containerName: null };
    expect(() => planUnits({ rd: ['R&D'] }, {}, { placement })).toThrow(
      DepartmentPlacementError,
    );
    expect(() =>
      planUnits(
        { rd: ['R&D'] },
        { x: ['R&D'], hq: ['HQ', 'x'] },
        { placement, base: { mapped: { rd: 'x' } } },
      ),
    ).toThrow(DepartmentPlacementError);
  });

  it('may swap their names without a review', () => {
    const { of } = planUnits(
      { a: ['Two'], b: ['One'] },
      { x: ['One'], y: ['Two'] },
      { base: { mapped: { a: 'x', b: 'y' } } },
    );
    expect(of.a).toMatchObject({
      result: 'update',
      review: null,
      changes: [{ field: 'name', from: 'One', to: 'Two' }],
    });
    expect(of.b.review).toBeNull();
  });

  it('are reviewed when a department in the same place has the name, whatever its case', () => {
    const source: Units = {
      m: ['Marketing '],
      brand: ['Brand', 'm'],
      ab: ['A/B'],
      other: ['Support'],
    };
    const here: Units = {
      x: ['marketing'],
      y: ['Brand', 'x'],
      z: ['A／B'],
      hq: ['HQ'],
      w: ['Support', 'hq'],
    };
    const undecided = planUnits(source, here);
    expect(
      Object.entries(undecided.of).map(([id, { review, result }]) => [
        id,
        review?.existingId ?? null,
        result,
      ]),
    ).toEqual([
      ['m', 'x', 'ignore'],
      // Follows the one above and is not counted.
      ['brand', null, null],
      ['ab', 'z', 'ignore'],
      ['other', null, 'create'],
    ]);
    expect(codes(undecided.of.brand)).toEqual(['PARENT_SKIPPED']);

    const renamed = planUnits(source, here, {
      choices: { m: rename('Marketing (old)') },
      base: { members: { x: 3 } },
    });
    expect(renamed.of.m).toMatchObject({
      result: 'create',
      // The same review, whatever is chosen.
      review: { existingId: 'x', owner: null },
      notes: [
        {
          code: 'DEPARTMENT_RENAMED',
          params: {
            oldName: 'marketing',
            newName: 'Marketing (old)',
            memberCount: '3',
          },
        },
      ],
      plan: { rename: { id: 'x', newName: 'Marketing (old)' } },
    });
    expect(renamed.of.brand).toMatchObject({
      result: 'create',
      path: ['Marketing'],
    });
    expect(renamed.after.get('y')!.parentId).toBe('x');
  });

  it('cannot take a new name that is empty, too long, has a slash or is taken', () => {
    const source: Units = { a: ['A'], b: ['B'] };
    const here: Units = { x: ['A'], y: ['B'], z: ['Free'] };
    const invalid = (a: string, b = 'B (old)') =>
      planUnits(source, here, { choices: { a: rename(a), b: rename(b) } })
        .invalidNames;
    expect(invalid('A (old)')).toEqual([]);
    for (const name of [' ', 'x'.repeat(101), 'A/B', 'free', 'a'])
      expect([name, invalid(name)]).toEqual([name, [0]]);
    expect(invalid('Same', ' same ')).toEqual([0, 1]);
  });

  it('leave a department of another source alone', () => {
    const { of } = planUnits(
      { a: ['Production'] },
      { x: ['Production'] },
      {
        base: { owners: { x: 'Company AD' } },
        choices: { a: rename('Production 2') },
      },
    );
    expect(of.a).toMatchObject({
      result: 'ignore',
      review: { owner: 'Company AD' },
    });
  });

  it('keep their name, their place and what is below when they are ignored', () => {
    const { of, targets } = planUnits(
      { a: ['Sales'], known: ['Shop', 'a'], added: ['Web shop', 'a'] },
      { x: ['Old sales'], y: ['Shop', 'x'], z: ['Sales'] },
      { base: { mapped: { a: 'x', known: 'y' } } },
    );
    expect(codes(of.a)).toEqual(['IGNORED_ONCE', 'DEPARTMENT_STAY']);
    expect(of.a.plan.name).toBe('Old sales');
    expect(of.known).toMatchObject({ result: null, path: ['Old sales'] });
    // Memberships go on where the department was synced before.
    expect([...targets]).toEqual([
      ['a', 'x'],
      ['known', 'y'],
    ]);
  });

  it('are errors with a name nobody can store, together with what is below', () => {
    const { of, targets } = planUnits(
      {
        long: ['x'.repeat(101)],
        below: ['Below', 'long'],
        one: ['Same'],
        two: ['same'],
      },
      {},
    );
    for (const id of ['long', 'one', 'two'])
      expect(of[id]).toMatchObject({
        result: 'error',
        notes: [{ code: 'DEPARTMENT_NAME_INVALID' }],
      });
    expect(of.below.result).toBeNull();
    expect(targets.size).toBe(0);
  });

  it('come back to where the source has them, and are created again once deleted', () => {
    const { of } = planUnits(
      { a: ['A'], gone: ['Gone'] },
      { x: ['A', 'hq'], hq: ['HQ'] },
      { base: { mapped: { a: 'x', gone: 'deleted' }, lastRoot: null } },
    );
    expect(of.a).toMatchObject({
      result: 'update',
      changes: [{ field: 'parent', from: 'HQ', to: null }],
    });
    expect(codes(of.a)).toEqual(['DEPARTMENT_MOVED_BACK']);
    expect(of.gone.result).toBe('create');
    expect(codes(of.gone)).toEqual(['DEPARTMENT_RECREATED']);
    // Moved because of the settings instead.
    expect(
      codes(
        planUnits(
          { a: ['A'] },
          { x: ['A'], hq: ['HQ'] },
          {
            placement: { parentId: 'hq', containerName: null },
            base: { mapped: { a: 'x' }, lastRoot: null },
          },
        ).of.a,
      ),
    ).toEqual([]);
  });

  it('are only reported once they left the source, after a complete read', () => {
    const missing = (complete: boolean) =>
      planUnits({}, { x: ['A'] }, { complete, base: { mapped: { a: 'x' } } }).of
        .a.result;
    expect([missing(true), missing(false)]).toEqual(['reminder', null]);
  });
});

describe('who belongs to a department', () => {
  const units = (base: Partial<DirectoryBase> = {}) =>
    planUnits(
      { web: ['Web'], ops: ['Ops'], skipped: ['Sales'] },
      { w: ['Web'], o: ['Ops'], p: ['Product'], s: ['Sales'] },
      { base: { mapped: { web: 'w', ops: 'o' }, ...base } },
    );
  const at = (
    id: string,
    departmentId: string,
    change: Partial<AccountBase['assignments'][number]> = {},
  ) => ({
    id,
    departmentId,
    primary: false,
    leader: false,
    startedAt: '2026-01-01T00:00:00.000Z',
    ...change,
  });
  const inWeb = { departments: ['web'], primaryDepartmentId: 'web' };
  const moved = (person: Person, input: Parameters<typeof plan>[1] = {}) => {
    const [item] = plan([person], {
      departments: units(),
      settings: { updateName: false, updateEmail: false },
      ...input,
    });
    return item;
  };

  it('follows the source and keeps what was added by hand', () => {
    const ada = account('ada', {
      assignments: [at('1', 'o'), at('2', 'p', { primary: true })],
      links: [link('ad', { owned: true, assignmentIds: ['1'] })],
    });
    const item = moved({ known: ada, ...inWeb });
    expect(item).toMatchObject({
      result: 'update',
      plan: {
        action: 'none',
        membership: { add: ['w'], remove: ['1'], primary: 'w' },
      },
      changes: [
        { field: 'primaryDepartment', from: 'Product', to: 'Web' },
        { field: 'department', from: 'Ops', to: null },
      ],
      notes: [{ code: 'MEMBERSHIP_KEPT', params: { departments: 'Product' } }],
    });
  });

  it('falls back to another source, then to the earliest one added by hand, then to none', () => {
    const synced = at('1', 'w', { primary: true });
    const none = { departments: [], primaryDepartmentId: null };
    const own = link('ad', {
      owned: true,
      assignmentIds: ['1'],
      primaryDepartmentId: 'w',
    });
    const primaryOf = (change: Partial<AccountBase>) =>
      moved({
        known: account('ada', { links: [own], ...change }),
        ...none,
      }).plan.membership?.primary;
    const byHand = [
      at('2', 'p', { startedAt: '2026-01-03T00:00:00.000Z' }),
      at('3', 's', { startedAt: '2026-01-02T00:00:00.000Z' }),
    ];
    expect(primaryOf({ assignments: [synced] })).toBeNull();
    expect(primaryOf({ assignments: [synced, ...byHand] })).toBe('s');
    expect(
      primaryOf({
        assignments: [synced, at('4', 'o'), ...byHand],
        links: [
          own,
          link('plant', { assignmentIds: ['4'], primaryDepartmentId: 'o' }),
        ],
      }),
    ).toBe('o');
  });

  it('leaves everything as it is when a department was not read or is not synced', () => {
    const known = account('ada', {
      assignments: [at('1', 'p', { primary: true })],
      links: [link('ad', { owned: true })],
    });
    expect(moved({ known }).result).toBeNull();
    expect(
      moved({
        known,
        departments: ['skipped'],
        primaryDepartmentId: 'skipped',
      }),
    ).toMatchObject({ result: null, plan: { owns: true } });
    expect(
      moved({ departments: ['skipped'], primaryDepartmentId: 'skipped' }),
    ).toMatchObject({
      result: 'create',
      notes: [{ code: 'DEPARTMENT_SKIPPED', params: { departments: 'Sales' } }],
    });
  });

  it('lets the source that updates the account name the primary department', () => {
    const plant = link('plant', {
      owned: true,
      assignmentIds: ['1'],
      primaryDepartmentId: 'o',
    });
    const known = account('ada', {
      assignments: [at('1', 'o', { primary: true })],
      links: [plant],
    });
    expect(moved({ byEmail: known, name: 'ada', ...inWeb })).toMatchObject({
      result: 'link',
      notes: [
        { code: 'LINKED_AUTO' },
        {
          code: 'PROFILE_KEPT',
          params: { sourceName: 'Plant', withDepartment: 'true' },
        },
      ],
      plan: { membership: { add: ['w'], primary: 'o' } },
    });
    // Gone from the other source: a complete read takes over, an incomplete one keeps the primary department.
    const lost = account('ada', {
      assignments: known.assignments,
      links: [
        { ...plant, state: 'missing' },
        link('ad', { linkedAt: '2026-02-01T00:00:00.000Z' }),
      ],
    });
    expect(moved({ known: lost, ...inWeb })).toMatchObject({
      notes: [{ code: 'PROFILE_TAKEN', params: { withDepartment: 'true' } }],
      plan: { membership: { primary: 'w' } },
    });
    expect(moved({ known: lost, ...inWeb }, { complete: false })).toMatchObject(
      {
        notes: [],
        plan: { membership: { add: ['w'], primary: 'o' } },
      },
    );
  });

  it('only remembers the primary department when the membership is there already', () => {
    const item = moved({
      known: account('ada', {
        assignments: [at('1', 'w', { primary: true })],
        links: [link('ad', { owned: true })],
      }),
      ...inWeb,
    });
    expect(item).toMatchObject({
      result: null,
      plan: {
        membership: { changes: false, marker: { departmentId: 'w' } },
      },
    });
  });

  it('says which department has no leader left', () => {
    const leader = (id: string) =>
      account(id, {
        assignments: [at(`${id}-1`, 'o', { primary: true, leader: true })],
        links: [link('ad', { owned: true, assignmentIds: [`${id}-1`] })],
      });
    const [ada, grace] = [leader('ada'), leader('grace')];
    const departments = units({ leaders: { o: ['ada', 'grace'] } });
    const vacant = (people: readonly Person[]) =>
      plan(people, { departments }).map((item) =>
        codes(item).includes('LEADER_VACANT'),
      );
    const stays = { departments: ['ops'], primaryDepartmentId: 'ops' };
    expect(
      vacant([
        { known: ada, ...inWeb },
        { known: grace, ...stays },
      ]),
    ).toEqual([false, false]);
    expect(
      vacant([
        { known: ada, ...inWeb },
        { known: grace, ...inWeb },
      ]),
    ).toEqual([true, true]);
  });
});

describe('checking what a source returns', () => {
  const user = (id: unknown, change: object = {}) =>
    ({ id, name: 'Ada', ...change }) as never;
  const unit = (id: string, parentId: string | null = null) => ({
    id,
    name: id,
    parentId,
  });
  const USERS = { users: true, departments: false };
  const BOTH = { users: true, departments: true };

  it.each<[string, unknown]>([
    ['no users', { issues: [] }],
    ['no issues', { users: [] }],
    [
      'departments nobody asked for',
      { users: [], departments: [], issues: [] },
    ],
    ['an ID twice', { users: [user('1'), user('1')], issues: [] }],
    ['an empty ID', { users: [user(' ')], issues: [] }],
    ['a number as an ID', { users: [user(1)], issues: [] }],
    ['an ID that is too long', { users: [user('x'.repeat(321))], issues: [] }],
  ])('refuses %s', (_, snapshot) => {
    expect(() => checkSnapshot(snapshot as never, USERS)).toThrow(
      expect.objectContaining({ code: 'INVALID_DATA' }),
    );
  });

  it('refuses more users than one sync can take', () => {
    const users = Array.from({ length: USER_LIMIT + 1 }, (_, index) =>
      user(String(index)),
    );
    expect(() => checkSnapshot({ users, issues: [] }, USERS)).toThrow(
      expect.objectContaining({ code: 'INCOMPLETE' }),
    );
  });

  it('leaves out single values that cannot be stored, and knows whether anyone is missing', () => {
    expect(
      checkSnapshot(
        {
          users: [
            {
              id: '1',
              name: ' Ada ',
              username: 'x'.repeat(256),
              email: 'Ada@Example.com',
            },
            { id: '2', name: '', email: 'not an email', disabled: true },
          ],
          issues: [{ item: 'cn=broken', code: 'UNREADABLE' }],
        },
        USERS,
      ),
    ).toEqual({
      departments: [],
      users: [
        {
          externalId: '1',
          name: 'Ada',
          username: null,
          email: 'ada@example.com',
          disabled: false,
          departments: null,
          primaryDepartmentId: null,
        },
        {
          externalId: '2',
          name: null,
          username: null,
          email: null,
          disabled: true,
          departments: null,
          primaryDepartmentId: null,
        },
      ],
      issues: [{ item: 'cn=broken', code: 'UNREADABLE' }],
      complete: false,
    });
  });

  it.each<[string, unknown]>([
    ['no departments', { users: [] }],
    ['a parent that is missing', { users: [], departments: [unit('a', 'b')] }],
    [
      'departments that go round in a circle',
      { users: [], departments: [unit('a', 'b'), unit('b', 'a')] },
    ],
    ['a department twice', { users: [], departments: [unit('a'), unit('a')] }],
    [
      'a user in an unknown department',
      {
        users: [
          user('1', { departments: [{ id: 'b' }], primaryDepartmentId: 'b' }),
        ],
        departments: [unit('a')],
      },
    ],
    [
      'a user without a primary department',
      {
        users: [user('1', { departments: [{ id: 'a' }] })],
        departments: [unit('a')],
      },
    ],
  ])('refuses %s', (_, snapshot) => {
    expect(() =>
      checkSnapshot({ issues: [], ...(snapshot as object) }, BOTH),
    ).toThrow(expect.objectContaining({ code: 'INVALID_DATA' }));
  });

  it('refuses more departments than one sync can take', () => {
    const departments = Array.from(
      { length: DEPARTMENT_LIMIT + 1 },
      (_, index) => unit(String(index)),
    );
    expect(() =>
      checkSnapshot({ users: [], departments, issues: [] }, BOTH),
    ).toThrow(expect.objectContaining({ code: 'INCOMPLETE' }));
  });

  it('tells having no department from departments that were not read', () => {
    const { users } = checkSnapshot(
      {
        users: [user('1'), user('2', { departments: [] })],
        departments: [],
        issues: [],
      },
      BOTH,
    );
    expect(users.map(({ departments }) => departments)).toEqual([null, []]);
  });
});
