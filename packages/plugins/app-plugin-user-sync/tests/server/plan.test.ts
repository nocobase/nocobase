import { describe, expect, it } from 'vitest';

import { buildPlan } from '../../server/plan/build.js';
import { checkSnapshot, USER_LIMIT } from '../../server/plan/snapshot.js';
import type {
  AccountBase,
  AccountLink,
  Choice,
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
    },
    complete: true,
    sources: {
      ad: { name: 'Company AD', syncUsers: true },
      plant: { name: 'Plant', syncUsers: true },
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
      { sources: { ad: { name: 'Company AD', syncUsers: true } } },
    ],
    ['no longer has the person', both({ state: 'missing' }), {}],
    [
      'no longer syncs users',
      both(),
      {
        sources: {
          ad: { name: 'Company AD', syncUsers: true },
          plant: { name: 'Plant', syncUsers: false },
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

describe('checking what a source returns', () => {
  const user = (id: unknown) => ({ id, name: 'Ada' }) as never;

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
    expect(() => checkSnapshot(snapshot as never)).toThrow(
      expect.objectContaining({ code: 'INVALID_DATA' }),
    );
  });

  it('refuses more users than one sync can take', () => {
    const users = Array.from({ length: USER_LIMIT + 1 }, (_, index) =>
      user(String(index)),
    );
    expect(() => checkSnapshot({ users, issues: [] })).toThrow(
      expect.objectContaining({ code: 'INCOMPLETE' }),
    );
  });

  it('leaves out single values that cannot be stored, and knows whether anyone is missing', () => {
    expect(
      checkSnapshot({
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
      }),
    ).toEqual({
      users: [
        {
          externalId: '1',
          name: 'Ada',
          username: null,
          email: 'ada@example.com',
          disabled: false,
        },
        {
          externalId: '2',
          name: null,
          username: null,
          email: null,
          disabled: true,
        },
      ],
      issues: [{ item: 'cn=broken', code: 'UNREADABLE' }],
      complete: false,
    });
  });
});
