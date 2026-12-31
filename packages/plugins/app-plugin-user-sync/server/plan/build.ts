import type { ItemChange, ItemNote, ItemResult } from '../../shared/runs.js';
import {
  planMembership,
  skippedDepartments,
  type PlannedMembership,
} from './memberships.js';
import { placeholderEmail, usernameOf } from './placeholder-email.js';
import type {
  AccountBase,
  PlanEntry,
  PlanInput,
  PlannedItem,
  PlanUser,
  ReviewCandidate,
  UserPlan,
  UserReview,
} from './types.js';

const isPlaceholder = (email: string): boolean =>
  email.trim().toLowerCase().endsWith('.invalid');

const NOTHING: UserPlan = {
  action: 'none',
  accountId: null,
  owns: false,
  auto: false,
};

type Match =
  /** Known by the external ID: synced before, or bound by signing in. */
  | { readonly kind: 'known'; readonly account: AccountBase }
  | { readonly kind: 'new' }
  | {
      readonly kind: 'matched';
      readonly review: UserReview;
      /** The account that is linked without asking. */
      readonly auto: ReviewCandidate | null;
    }
  /** Disabled in the source and without an account: nothing to do and nothing to say. */
  | { readonly kind: 'skipped' };

/**
 * Works out what a sync will do, from what was read and what it was compared with. It reads nothing else, so the same
 * input always leads to the same preview. The items keep the order of `input.users`.
 */
export function buildPlan(input: PlanInput): PlannedItem[] {
  const matches = matchUsers(input);
  const creating = new Set<number>();
  matches.forEach((match, index) => {
    const { alwaysIgnored, choice } = input.users[index];
    if (alwaysIgnored) return;
    if (
      match.kind === 'matched'
        ? !match.auto && choice?.action === 'create'
        : match.kind === 'new'
    )
      creating.add(index);
  });
  const claims = claimedValues(input, matches, creating);
  return withVacantLeaders(
    input,
    input.users.map((entry, index) =>
      planOne(input, entry, matches[index], creating.has(index), claims),
    ),
  );
}

/** Tells with everyone who leaves a department that it has no leader left once all of them have moved. */
function withVacantLeaders(
  { departments }: PlanInput,
  items: PlannedItem[],
): PlannedItem[] {
  if (!departments) return items;
  const left = new Map<string, Set<string>>();
  for (const { plan } of items)
    for (const id of plan.membership?.leaves ?? [])
      left.set(id, (left.get(id) ?? new Set()).add(plan.accountId!));
  const vacant = (id: string, accountId: string): boolean => {
    const leaders = departments.leaders[id] ?? [];
    return (
      leaders.includes(accountId) &&
      leaders.every((leader) => left.get(id)?.has(leader))
    );
  };
  return items.map((item) => {
    const names = (item.plan.membership?.leaves ?? [])
      .filter((id) => vacant(id, item.plan.accountId!))
      .flatMap((id) => departments.after.get(id)?.name ?? []);
    return names.length
      ? { ...item, notes: [...item.notes, leaderVacant(names)] }
      : item;
  });
}

export const leaderVacant = (names: readonly string[]): ItemNote => ({
  code: 'LEADER_VACANT',
  params: { departments: names.join(', ') },
});

/** Whether the account may be linked to a user of the source, and why not. */
export function linkBlocked(
  account: AccountBase,
  sourceId: string,
  externalId: string,
): ReviewCandidate['blocked'] {
  if (account.deleted) return 'deleted';
  if (account.service) return 'service';
  if (account.unrestricted) return 'unrestricted';
  if (
    account.boundIds.some((id) => id !== externalId) ||
    account.links.some(
      (link) => link.sourceId === sourceId && link.externalId !== externalId,
    )
  )
    return 'linkedOther';
  return null;
}

/** Compared without surrounding spaces and case. Without a name in the source nobody can be recognized. */
export function sameName(user: PlanUser, account: AccountBase): boolean {
  return (
    user.name !== null &&
    user.name.trim().toLowerCase() === account.name.trim().toLowerCase()
  );
}

export type Ownership =
  /** This source updates the account already, or is the first one to. */
  | 'self'
  /** Taken over from a source that no longer can. */
  | 'taken'
  /** Another source updates it. */
  | { readonly by: string }
  /** Nobody does for now: an incomplete read must not decide who comes next. */
  | 'nobody';

/** Which source updates the name and the email of an account once this sync is done. */
export function ownershipOf(
  input: Pick<PlanInput, 'sourceId' | 'sources' | 'complete' | 'now'>,
  account: AccountBase,
): Ownership {
  const { sourceId, sources } = input;
  const existing = account.links.filter((link) =>
    Object.hasOwn(sources, link.sourceId),
  );
  const owner = existing.find(({ owned }) => owned);
  if (owner?.sourceId === sourceId) return 'self';
  const usable = (link: (typeof existing)[number]): boolean =>
    sources[link.sourceId].syncUsers && link.state !== 'missing';
  if (owner && usable(owner)) return { by: sources[owner.sourceId].name };
  if (existing.length === 0) return 'self';
  if (!input.complete) return 'nobody';
  const own = existing.find((link) => link.sourceId === sourceId);
  const linkedAt = own?.linkedAt ?? input.now;
  const earlier = existing
    .filter((link) => link.sourceId !== sourceId && usable(link))
    .sort((left, right) => (left.linkedAt < right.linkedAt ? -1 : 1))
    .find((link) => link.linkedAt < linkedAt);
  return earlier ? { by: sources[earlier.sourceId].name } : 'taken';
}

function matchUsers(input: PlanInput): Match[] {
  // How many users of the source lead to an account by username or email.
  const claimants = new Map<string, number>();
  const known = input.users.map(({ base }) =>
    accountOf(base.accounts, base.mappedTo ?? base.boundTo),
  );
  input.users.forEach(({ user, base }, index) => {
    if (!user || user.disabled || known[index]) return;
    for (const id of new Set([base.byUsername, base.byEmail]))
      if (id) claimants.set(id, (claimants.get(id) ?? 0) + 1);
  });
  return input.users.map((entry, index): Match => {
    const account = known[index];
    if (account) return { kind: 'known', account };
    if (!entry.user || entry.user.disabled) return { kind: 'skipped' };
    const candidates = candidatesOf(input, entry);
    if (candidates.length === 0) return { kind: 'new' };
    return matched(input.settings, entry, entry.user, candidates, claimants);
  });
}

function matched(
  settings: PlanInput['settings'],
  { base }: PlanEntry,
  user: PlanUser,
  candidates: readonly ReviewCandidate[],
  claimants: ReadonlyMap<string, number>,
): Match {
  const shared = candidates.some(
    ({ accountId }) => (claimants.get(accountId) ?? 0) > 1,
  );
  const only = candidates.length === 1 ? candidates[0] : undefined;
  const account = only && accountOf(base.accounts, only.accountId);
  const linkable = !!account && !only.blocked && !account.disabled && !shared;
  const same = !!account && sameName(user, account);
  const enabled =
    !!only &&
    ((only.match !== 'email' && settings.linkByUsername) ||
      (only.match !== 'username' && settings.linkByEmail));
  return {
    kind: 'matched',
    review: {
      candidates,
      shared,
      noName: user.name === null,
      nameDiffers:
        user.name !== null &&
        candidates.every(({ accountId }) => {
          const candidate = accountOf(base.accounts, accountId);
          return !candidate || !sameName(user, candidate);
        }),
      bulkLinkable: linkable && only.match !== 'username',
    },
    auto: linkable && same && enabled ? only : null,
  };
}

function candidatesOf(
  { sourceId }: PlanInput,
  { base, externalId }: PlanEntry,
): ReviewCandidate[] {
  const { byUsername, byEmail } = base;
  const found: [string, ReviewCandidate['match']][] =
    byUsername && byUsername === byEmail
      ? [[byUsername, 'both']]
      : [
          ...(byUsername ? ([[byUsername, 'username']] as const) : []),
          ...(byEmail ? ([[byEmail, 'email']] as const) : []),
        ].map(([id, match]) => [id, match]);
  return found.flatMap(([accountId, match]) => {
    const account = accountOf(base.accounts, accountId);
    return account
      ? [
          {
            accountId,
            match,
            blocked: linkBlocked(account, sourceId, externalId),
          },
        ]
      : [];
  });
}

interface Claims {
  readonly usernames: ReadonlyMap<string, number>;
  /** Who wants an address nobody has yet, by position in the input. */
  readonly emails: ReadonlyMap<string, readonly number[]>;
}

/** The usernames and emails several users of this sync want at once; none of them gets one. */
function claimedValues(
  input: PlanInput,
  matches: readonly Match[],
  creating: ReadonlySet<number>,
): Claims {
  const usernames = new Map<string, number>();
  const emails = new Map<string, number[]>();
  input.users.forEach((entry, index) => {
    const { user } = entry;
    if (!user || entry.alwaysIgnored) return;
    if (creating.has(index)) {
      const username = usernameOf(user.username);
      if (username) usernames.set(username, (usernames.get(username) ?? 0) + 1);
    }
    const account = accountToUpdate(entry, matches[index]);
    const wants =
      user.email &&
      (creating.has(index) ||
        (account && wantsEmail(input, account, user.email)));
    if (wants && user.email)
      emails.set(user.email, [...(emails.get(user.email) ?? []), index]);
  });
  return { usernames, emails };
}

/** The account whose profile may be updated, if any. */
function accountToUpdate(
  { base, choice }: PlanEntry,
  match: Match,
): AccountBase | undefined {
  if (match.kind === 'known') return match.account;
  if (match.kind !== 'matched') return undefined;
  if (match.auto) return accountOf(base.accounts, match.auto.accountId);
  return choice?.action === 'link'
    ? accountOf(base.accounts, choice.targetId)
    : undefined;
}

function wantsEmail(
  input: PlanInput,
  account: AccountBase,
  email: string,
): boolean {
  const ownership = ownershipOf(input, account);
  return (
    !account.disabled &&
    !account.deleted &&
    (ownership === 'self' || ownership === 'taken') &&
    account.email.toLowerCase() !== email &&
    (input.settings.policy.updateEmail || isPlaceholder(account.email))
  );
}

function planOne(
  input: PlanInput,
  entry: PlanEntry,
  match: Match,
  creating: boolean,
  claims: Claims,
): PlannedItem {
  const { user, choice, alwaysIgnored } = entry;
  if (!user) return missing(input, entry);
  if (match.kind === 'skipped') return item(null, NOTHING);
  if (alwaysIgnored)
    return item('ignore', NOTHING, [{ code: 'IGNORED_ALWAYS' }]);
  if (match.kind === 'known')
    return update(input, entry, match.account, claims);
  if (match.kind === 'new')
    return input.settings.createAccounts
      ? create(input, entry, user, claims)
      : item('ignore', NOTHING, [{ code: 'CREATE_DISABLED' }]);

  const { review, auto } = match;
  if (auto)
    return link(input, entry, auto, claims, {
      code: 'LINKED_AUTO',
      params: {
        by:
          auto.match === 'both' && !input.settings.linkByUsername
            ? 'email'
            : auto.match === 'both' && !input.settings.linkByEmail
              ? 'username'
              : auto.match,
      },
    });
  if (creating) return { ...create(input, entry, user, claims), review };
  const candidate =
    choice?.action === 'link'
      ? review.candidates.find(({ accountId }) => accountId === choice.targetId)
      : undefined;
  if (candidate) return { ...link(input, entry, candidate, claims), review };
  return {
    ...item('ignore', NOTHING, [
      {
        code:
          choice?.action === 'ignoreAlways' ? 'IGNORED_ALWAYS' : 'IGNORED_ONCE',
      },
    ]),
    review,
  };
}

/** Someone synced before who is no longer in the source. The account is kept; only the administrator is told. */
function missing(input: PlanInput, { base }: PlanEntry): PlannedItem {
  const account = accountOf(base.accounts, base.mappedTo);
  const remind =
    account &&
    !account.disabled &&
    !account.deleted &&
    !activeElsewhere(input, account);
  return remind
    ? item('reminder', NOTHING, [{ code: 'SOURCE_MISSING' }])
    : item(null, NOTHING);
}

function create(
  input: PlanInput,
  { externalId, base }: PlanEntry,
  user: PlanUser,
  claims: Claims,
): PlannedItem {
  const notes: ItemNote[] = [];
  let username = usernameOf(user.username);
  const emptied = !user.username
    ? null
    : !username
      ? 'invalid'
      : base.byUsername
        ? 'taken'
        : (claims.usernames.get(username) ?? 0) > 1
          ? 'shared'
          : null;
  if (emptied) {
    username = null;
    notes.push({ code: 'USERNAME_EMPTY', params: { reason: emptied } });
  }
  let { email } = user;
  const sharing = (email ? claims.emails.get(email) : undefined) ?? [];
  if (!email) notes.push({ code: 'EMAIL_MISSING' });
  else if (base.byEmail) notes.push({ code: 'EMAIL_TAKEN' });
  else if (sharing.length > 1)
    notes.push({
      code: 'EMAIL_SHARED',
      params: { names: namesOfOthers(input, sharing, externalId) },
    });
  if (notes.some(({ code }) => code.startsWith('EMAIL_'))) email = null;
  const membership = planMembership(input, user, null, 'own');
  return item(
    'create',
    {
      action: 'create',
      accountId: null,
      create: {
        name: user.name ?? user.username ?? externalId,
        username,
        email: email ?? placeholderEmail(input.providerId, user),
      },
      owns: true,
      auto: false,
      ...(membership ? { membership: membership.plan } : {}),
    },
    [...notes, ...skippedNotes(input, user)],
    membership?.changes,
  );
}

function link(
  input: PlanInput,
  entry: PlanEntry,
  { accountId }: ReviewCandidate,
  claims: Claims,
  reason?: ItemNote,
): PlannedItem {
  const account = accountOf(entry.base.accounts, accountId)!;
  const profile = profileOf(input, entry, account, claims);
  return item(
    'link',
    {
      action: 'link',
      accountId,
      ...profile.plan,
      auto: reason !== undefined,
    },
    [
      ...(reason ? [reason] : []),
      ...profile.notes,
      ...(account.disabled
        ? [{ code: 'LINKED_DISABLED' } as const]
        : skippedNotes(input, entry.user!)),
    ],
    [
      {
        field: 'account',
        from: null,
        to: account.username ?? account.name,
      },
      ...profile.changes,
    ],
  );
}

function update(
  input: PlanInput,
  entry: PlanEntry,
  account: AccountBase,
  claims: Claims,
): PlannedItem {
  const disabled = entry.user?.disabled === true;
  const seen: UserPlan = { ...NOTHING, accountId: account.id };
  if (account.deleted || account.disabled)
    // Stopped on both sides is no difference.
    return disabled
      ? item(null, seen)
      : item('reminder', seen, [
          { code: account.deleted ? 'LOCAL_DELETED' : 'LOCAL_DISABLED' },
        ]);
  const { plan, notes, changes } = profileOf(input, entry, account, claims);
  const taken = notes.some(({ code }) => code === 'PROFILE_TAKEN');
  const reminders: ItemNote[] = [
    ...notes.filter(({ code }) => code === 'EMAIL_KEPT'),
    ...(disabled && !activeElsewhere(input, account)
      ? [{ code: 'SOURCE_DISABLED' } as const]
      : []),
  ];
  const writesAccount = plan.profile !== undefined || taken;
  if (!writesAccount && !plan.membership?.changes)
    return item(
      reminders.length ? 'reminder' : null,
      { ...seen, ...plan },
      reminders,
    );
  return item(
    'update',
    {
      // Departments are written in a step of their own.
      action: writesAccount ? 'update' : 'none',
      accountId: account.id,
      auto: false,
      ...plan,
    },
    [
      ...notes.filter(
        ({ code }) => code === 'PROFILE_TAKEN' || code === 'MEMBERSHIP_KEPT',
      ),
      ...(entry.user ? skippedNotes(input, entry.user) : []),
      ...reminders,
    ],
    changes,
  );
}

function skippedNotes(input: PlanInput, user: PlanUser): ItemNote[] {
  const names = skippedDepartments(input, user);
  return names.length
    ? [
        {
          code: 'DEPARTMENT_SKIPPED',
          params: { departments: names.join(', ') },
        },
      ]
    : [];
}

function profileOf(
  input: PlanInput,
  { user, base }: PlanEntry,
  account: AccountBase,
  claims: Claims,
): {
  readonly plan: Pick<UserPlan, 'profile' | 'owns' | 'membership'>;
  readonly notes: readonly ItemNote[];
  readonly changes: readonly ItemChange[];
} {
  const ownership = ownershipOf(input, account);
  const owns = ownership === 'self' || ownership === 'taken';
  const membership: PlannedMembership | null =
    user && !account.disabled && !account.deleted && !account.service
      ? planMembership(
          input,
          user,
          account,
          owns ? 'own' : ownership === 'nobody' ? 'keep' : 'other',
        )
      : null;
  const named = !!membership && !!user?.primaryDepartmentId;
  const notes: ItemNote[] = [];
  if (typeof ownership === 'object')
    notes.push({
      code: 'PROFILE_KEPT',
      params: {
        sourceName: ownership.by,
        ...(named && !membership.isPrimarySource
          ? { withDepartment: 'true' }
          : {}),
      },
    });
  if (ownership === 'taken')
    notes.push({
      code: 'PROFILE_TAKEN',
      params: {
        sourceName: input.sourceName,
        ...(named && membership.isPrimarySource
          ? { withDepartment: 'true' }
          : {}),
      },
    });
  notes.push(...(membership?.notes ?? []));
  const planned = {
    owns,
    ...(membership ? { membership: membership.plan } : {}),
  };
  const moves = membership?.changes ?? [];
  if (!owns || !user || account.disabled || account.deleted)
    return { plan: planned, notes, changes: moves };

  const { policy } = input.settings;
  const changes: ItemChange[] = [];
  const profile: { name?: string; email?: string } = {};
  if (policy.updateName && user.name && user.name !== account.name) {
    profile.name = user.name;
    changes.push({ field: 'name', from: account.name, to: user.name });
  }
  if (user.email && wantsEmail(input, account, user.email)) {
    const takenByAnother = base.byEmail && base.byEmail !== account.id;
    const free =
      !takenByAnother && (claims.emails.get(user.email)?.length ?? 0) <= 1;
    if (free) {
      profile.email = user.email;
      changes.push({
        field: 'email',
        // A placeholder means nothing to a reader; the pages show it as one.
        from: isPlaceholder(account.email) ? null : account.email,
        to: user.email,
      });
    } else if (policy.updateEmail || takenByAnother)
      notes.push({ code: 'EMAIL_KEPT' });
  }
  return {
    plan: { ...planned, ...(changes.length ? { profile } : {}) },
    notes,
    changes: [...changes, ...moves],
  };
}

/** Whether the person can still be found, and is not disabled, in another source. */
function activeElsewhere(input: PlanInput, account: AccountBase): boolean {
  return account.links.some(
    (link) =>
      link.sourceId !== input.sourceId &&
      link.state === 'active' &&
      Object.hasOwn(input.sources, link.sourceId),
  );
}

function namesOfOthers(
  { users }: PlanInput,
  positions: readonly number[],
  externalId: string,
): string {
  const names = positions
    .map((position) => users[position])
    .filter((entry) => entry.externalId !== externalId)
    .map(({ user, externalId: id }) => user?.name ?? user?.username ?? id);
  // One address can be shared by a whole department.
  return names.length > 3
    ? `${names.slice(0, 3).join(', ')}, … (${names.length})`
    : names.join(', ');
}

function accountOf(
  accounts: readonly AccountBase[],
  id: string | null,
): AccountBase | undefined {
  return id ? accounts.find((account) => account.id === id) : undefined;
}

function item(
  result: ItemResult | null,
  plan: UserPlan,
  notes: readonly ItemNote[] = [],
  changes: readonly ItemChange[] = [],
): PlannedItem {
  return { result, plan, notes, changes, review: null };
}
