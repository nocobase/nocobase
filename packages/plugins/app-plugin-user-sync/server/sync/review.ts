import type { ApiError } from '@nocobase/app-server/router';

import type {
  DepartmentChoiceInput,
  ReviewAccount,
  ReviewAction,
  ReviewDepartment,
  ItemKind,
  ReviewUser,
  RunReview,
  UserChoice,
} from '../../shared/runs.js';
import { ownershipOf } from '../plan/build.js';
import { DEPARTMENT_NAME_LENGTH, nameKey } from '../plan/departments.js';
import type {
  AccountBase,
  Choice,
  DepartmentChoice,
  DepartmentsPlan,
  UserReview,
} from '../plan/types.js';
import { serverText, userSyncError, type RequestText } from '../text.js';
import type {
  DepartmentItem,
  ItemData,
  ReviewBase,
  RunRow,
  UserItem,
} from './rows.js';

/** The users that have to be reviewed, with what can be chosen for each. */
export function reviewOf(
  run: RunRow,
  base: ReviewBase,
  items: readonly UserItem[],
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
  items: readonly UserItem[],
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
  if (problems.size) throw choiceInvalid(text, 'user', [...problems]);
  return chosen;
}

/** Names the items by position; a department and a user can have the same one. */
export const choiceInvalid = (
  text: RequestText,
  kind: ItemKind,
  items: readonly number[],
): ApiError =>
  userSyncError(text, {
    status: 'INVALID_ARGUMENT',
    reason: 'USER_SYNC_CHOICE_INVALID',
    text: 'errors.choiceInvalid',
    metadata: { kind, items },
  });

/**
 * The departments that have to be reviewed, and which names are taken where they go. `plan` is the plan of `items`
 * without any choice.
 */
export function departmentReviewOf(
  text: RequestText,
  base: ReviewBase,
  items: readonly DepartmentItem[],
  plan: DepartmentsPlan,
): Pick<RunReview, 'departments' | 'levels'> {
  const { directory } = base;
  if (!directory) return { departments: [], levels: [] };
  const names = new Map(
    directory.departments.map(({ id, name }) => [id, name]),
  );
  const synced = new Set(Object.values(directory.mapped));
  const below = new Map<string, DepartmentItem[]>();
  for (const item of items) {
    const parentId = item.data?.department?.parentId;
    if (parentId) below.set(parentId, [...(below.get(parentId) ?? []), item]);
  }
  const levels = new Map<string, Set<string>>();
  const siblings = new Map<string | null, string[]>();
  for (const { name, parentId } of plan.after.values())
    siblings.set(parentId, [...(siblings.get(parentId) ?? []), nameKey(name)]);

  const departments = items.flatMap((item): ReviewDepartment[] => {
    const { data } = item;
    const review = data?.review;
    if (!data?.department || !review) return [];
    const { parentId } = data.department;
    const parentKey =
      parentId === null ? plan.root : (plan.targets.get(parentId) ?? null);
    const place = parentKey ?? `?${parentId ?? ''}`;
    let taken = levels.get(place);
    if (!taken) {
      taken = new Set(
        parentKey === null && parentId ? [] : siblings.get(parentKey),
      );
      levels.set(place, taken);
    }
    const sourceName = plan.sourceNames.get(item.externalId) ?? '';
    taken.add(nameKey(sourceName));
    const existingName = names.get(review.existingId) ?? '';
    const children: ReviewDepartment['children'][number][] = [];
    const visit = (externalId: string): void => {
      for (const child of below.get(externalId) ?? []) {
        // Reviewed on their own, or left out whatever is chosen here.
        if (
          child.data!.review ||
          child.data!.alwaysIgnored ||
          child.result === 'error'
        )
          continue;
        children.push({
          externalId: child.externalId,
          name: plan.sourceNames.get(child.externalId) ?? '',
          parentId: externalId,
        });
        visit(child.externalId);
      }
    };
    visit(item.externalId);
    return [
      {
        position: item.position,
        externalId: item.externalId,
        parentId,
        name: sourceName,
        parentPath: item.path ?? [],
        existing: {
          id: review.existingId,
          name: existingName,
          memberCount: directory.members[review.existingId] ?? 0,
          sourceName: review.owner,
          wasSynced: synced.has(review.existingId),
        },
        canRename: review.owner === null,
        stays: data.plan.key !== null,
        suggestedName: '',
        level: [...levels.keys()].indexOf(place),
        children,
        preset:
          data.preset &&
          (data.preset.action !== 'rename' || review.owner === null)
            ? data.preset
            : null,
      },
    ];
  });
  const taken = [...levels.values()];
  const suggested = taken.map((names) => new Set(names));
  return {
    levels: taken.map((names) => [...names]),
    departments: departments.map((department) => {
      const suggestedName = freeName(
        text,
        department.existing.name,
        suggested[department.level],
      );
      suggested[department.level].add(nameKey(suggestedName));
      return { ...department, suggestedName };
    }),
  };
}

/** Such as "Sales (old)", with a number once that is taken. */
function freeName(
  text: RequestText,
  name: string,
  taken: ReadonlySet<string>,
): string {
  for (let number = 1; ; number += 1) {
    const suffix =
      number === 1
        ? text(serverText('review.renamed'))
        : text(serverText('review.renamedAgain'), { number });
    const free = name.slice(0, DEPARTMENT_NAME_LENGTH - suffix.length) + suffix;
    if (!taken.has(nameKey(free))) return free;
  }
}

/** Whether each choice may be made at all; planning them tells which names cannot be used. */
export function checkDepartmentChoices(
  text: RequestText,
  items: readonly DepartmentItem[],
  choices: readonly DepartmentChoiceInput[],
): ReadonlyMap<number, DepartmentChoice> {
  const byPosition = new Map(items.map((item) => [item.position, item]));
  const chosen = new Map<number, DepartmentChoice>();
  const problems = new Set<number>();
  for (const { item, action, newName } of choices) {
    const review = byPosition.get(item)?.data?.review;
    if (
      chosen.has(item) ||
      !review ||
      (action === 'rename' && review.owner !== null)
    )
      problems.add(item);
    else
      chosen.set(item, {
        action,
        newName: action === 'rename' ? (newName ?? '').trim() : null,
      });
  }
  if (problems.size) throw choiceInvalid(text, 'department', [...problems]);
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
