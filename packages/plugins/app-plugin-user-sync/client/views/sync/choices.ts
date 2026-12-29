import type {
  ReviewAccount,
  ReviewAction,
  ReviewUser,
  UserChoice,
} from '../../../shared/runs.js';

export interface ReviewChoice {
  readonly action: ReviewAction;
  /** The account to link to. */
  readonly targetId?: string;
}

/** What was chosen, by the position of the user. A user without a choice is ignored this time. */
export type Choices = ReadonlyMap<number, ReviewChoice>;

export const IGNORE_ONCE: ReviewChoice = { action: 'ignoreOnce' };

/** The accounts a user can be linked to. */
export const linkable = ({
  candidates,
}: ReviewUser): readonly ReviewAccount[] =>
  candidates.filter(({ blocked }) => blocked === null);

/** The choice the user of the same review made before, when it did not succeed. */
export function presetChoices(users: readonly ReviewUser[]): Choices {
  return new Map(
    users.flatMap(({ position, preset }) =>
      preset
        ? [
            [
              position,
              {
                action: preset.action,
                ...(preset.targetId ? { targetId: preset.targetId } : {}),
              },
            ],
          ]
        : [],
    ),
  );
}

/** What is sent: only what differs from ignoring, and the account only when there is more than one. */
export function choicesToSend(
  users: readonly ReviewUser[],
  choices: Choices,
): UserChoice[] {
  return users.flatMap((user) => {
    const choice = choices.get(user.position);
    if (!choice || choice.action === 'ignoreOnce') return [];
    return [
      {
        item: user.position,
        action: choice.action,
        ...(choice.action === 'link' && linkable(user).length > 1
          ? { targetId: choice.targetId }
          : {}),
      },
    ];
  });
}

/** Which user each account was chosen for; one account is one person of a source. */
export function chosenAccounts(choices: Choices): ReadonlyMap<string, number> {
  return new Map(
    [...choices].flatMap(([position, { targetId }]) =>
      targetId ? [[targetId, position]] : [],
    ),
  );
}

export type ReviewFilter = 'all' | 'manual' | 'chosen';

/** The users a search and a filter leave, over every page. */
export function filterReview(
  users: readonly ReviewUser[],
  choices: Choices,
  search: string,
  filter: ReviewFilter,
): readonly ReviewUser[] {
  const text = search.trim().toLocaleLowerCase();
  return users.filter((user) => {
    if (filter === 'manual' && user.bulkLinkable) return false;
    if (filter === 'chosen' && !choices.has(user.position)) return false;
    return (
      !text ||
      [user, ...user.candidates].some((person) =>
        [person.name, person.username, person.email].some((value) =>
          value?.toLocaleLowerCase().includes(text),
        ),
      )
    );
  });
}
