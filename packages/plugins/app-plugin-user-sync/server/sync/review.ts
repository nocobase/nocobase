import type {
  ReviewAccount,
  ReviewAction,
  ReviewUser,
  UserChoice,
} from '../../shared/runs.js';
import { ownershipOf } from '../plan/build.js';
import type { AccountBase, Choice, UserReview } from '../plan/types.js';
import { userSyncError, type RequestText } from '../text.js';
import type { ItemData, ItemRow, ReviewBase, RunRow } from './rows.js';

/** The users that have to be reviewed, with what can be chosen for each. */
export function reviewOf(
  run: RunRow,
  base: ReviewBase,
  items: readonly ItemRow[],
): ReviewUser[] {
  return items.flatMap(({ position, externalId, data }) => {
    const review = data?.review;
    if (!data?.user || !review) return [];
    const { user } = data;
    const actions = actionsOf(run, review);
    const { preset } = data;
    return [
      {
        position,
        externalId,
        name: user.name,
        username: user.username,
        email: user.email,
        candidates: review.candidates.flatMap(
          ({ accountId, match, blocked }) => {
            const account = data.base.accounts.find(
              ({ id }) => id === accountId,
            );
            return account
              ? [
                  {
                    ...accountView(account),
                    match,
                    blocked,
                    owner: ownerOf(run, base, account),
                  },
                ]
              : [];
          },
        ),
        nameDiffers: review.nameDiffers,
        shared: review.shared,
        actions,
        bulkLinkable: review.bulkLinkable,
        preset:
          preset &&
          actions.includes(preset.action) &&
          (preset.action !== 'link' ||
            linkable(review).some(
              ({ accountId }) => accountId === preset.targetId,
            ))
            ? preset
            : null,
      },
    ];
  });
}

/**
 * Turns what the page sent into choices, by position. The page follows the same rules, but only what is checked here
 * counts. Names every item with a problem, so that the page can show them.
 */
export function checkChoices(
  text: RequestText,
  run: RunRow,
  items: readonly ItemRow[],
  choices: readonly UserChoice[],
): ReadonlyMap<number, Choice> {
  const byPosition = new Map(items.map((item) => [item.position, item]));
  const chosen = new Map<number, Choice>();
  const problems = new Set<number>();
  const targets = new Map<string, number>();
  for (const { item, action, targetId } of choices) {
    const data: ItemData | null | undefined = byPosition.get(item)?.data;
    const review = data?.review;
    if (
      chosen.has(item) ||
      !review ||
      !actionsOf(run, review).includes(action)
    ) {
      problems.add(item);
      continue;
    }
    if (action !== 'link') {
      chosen.set(item, { action, targetId: null });
      continue;
    }
    const accounts = linkable(review);
    const target =
      targetId === undefined && accounts.length === 1
        ? accounts[0]
        : accounts.find(({ accountId }) => accountId === targetId);
    if (!target) {
      problems.add(item);
      continue;
    }
    // One account is one person of a source.
    const other = targets.get(target.accountId);
    if (other !== undefined) problems.add(other).add(item);
    targets.set(target.accountId, item);
    chosen.set(item, { action, targetId: target.accountId });
  }
  if (problems.size)
    throw userSyncError(text, {
      status: 'INVALID_ARGUMENT',
      reason: 'USER_SYNC_CHOICE_INVALID',
      text: 'errors.choiceInvalid',
      metadata: { items: [...problems] },
    });
  return chosen;
}

function actionsOf(run: RunRow, review: UserReview): ReviewAction[] {
  return [
    ...(linkable(review).length ? (['link'] as const) : []),
    ...(run.settings.plan.createAccounts ? (['create'] as const) : []),
    'ignoreOnce',
    'ignoreAlways',
  ];
}

const linkable = ({ candidates }: UserReview): UserReview['candidates'] =>
  candidates.filter(({ blocked }) => blocked === null);

function accountView({
  id,
  name,
  username,
  email,
  disabled,
}: AccountBase): Omit<ReviewAccount, 'match' | 'blocked' | 'owner'> {
  return {
    id,
    name,
    username,
    email: email.toLowerCase().endsWith('.invalid') ? null : email,
    disabled,
  };
}

function ownerOf(
  run: RunRow,
  { sources }: ReviewBase,
  account: AccountBase,
): ReviewAccount['owner'] {
  const ownership = ownershipOf(
    {
      sourceId: run.sourceId,
      sources,
      complete: run.complete,
      now: new Date(run.startedAt).toISOString(),
    },
    account,
  );
  if (typeof ownership === 'object')
    return { name: ownership.by, after: 'kept' };
  return ownership === 'taken'
    ? { name: run.sourceName, after: 'taken' }
    : null;
}
