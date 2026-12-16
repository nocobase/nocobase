import type { UserAdministrationService } from '@nocobase/app-plugin-authentication';
import {
  describeMembershipChanges,
  OrganizationIndex,
  type MembershipSnapshot,
  type MembershipWarning,
  type OrganizationModel,
} from '../../shared/index.js';
import type { MembershipTexts } from '../membership-texts.js';
import { findUsers } from './queries.js';

async function nicknames(
  users: UserAdministrationService,
  ids: Iterable<string>,
): Promise<(id: string) => string> {
  const found = new Map(
    (await findUsers(users, ids)).map((user) => [user.id, user.nickname]),
  );
  return (id) => found.get(id) ?? id;
}

function warningText(
  warning: MembershipWarning,
  index: OrganizationIndex,
  name: (id: string) => string,
  texts: MembershipTexts,
): string {
  switch (warning.type) {
    case 'headReplaced':
      return texts.headReplaced(
        index.departments.get(warning.departmentId)?.name ?? '',
        name(warning.userId),
      );
    case 'noHead':
      return texts.noHead(
        index.departments.get(warning.departmentId)?.name ?? '',
      );
    case 'noDepartment':
      return texts.noDepartment(name(warning.userId));
  }
}

/** One sentence per change to the person's departments, then the warnings it brings. */
export async function describeUserDepartmentsChange(
  before: MembershipSnapshot,
  model: OrganizationModel,
  users: UserAdministrationService,
  texts: MembershipTexts,
): Promise<{ changes: string[]; warnings: string[] }> {
  const { changes, warnings } = describeMembershipChanges(before, model);
  const index = new OrganizationIndex(model);
  const path = (id: string) => index.path(id).join(' / ');
  const name = await nicknames(
    users,
    warnings.flatMap((row) => ('userId' in row ? [row.userId] : [])),
  );
  return {
    changes: changes.map((change) => {
      switch (change.type) {
        case 'join':
          return texts.join(
            path(change.departmentId),
            change.isMain,
            change.isHead,
          );
        case 'leave':
          return texts.leave(path(change.departmentId));
        case 'main':
          return texts.main(path(change.departmentId));
        case 'head':
          return texts.head(path(change.departmentId), change.isHead);
      }
    }),
    warnings: warnings.map((row) => warningText(row, index, name, texts)),
  };
}

/** One sentence per selected person, skipped people included, then the warnings the move brings. */
export async function describeTransfer(
  before: MembershipSnapshot,
  model: OrganizationModel,
  users: UserAdministrationService,
  texts: MembershipTexts,
  {
    userIds,
    departmentId,
    previousMain,
    skipped,
  }: {
    userIds: readonly string[];
    departmentId: string;
    previousMain: 'end' | 'keep';
    skipped: readonly string[];
  },
): Promise<{ changes: string[]; warnings: string[] }> {
  const { warnings } = describeMembershipChanges(before, model);
  const index = new OrganizationIndex(model);
  const department = (id: string) => index.departments.get(id)?.name ?? '';
  const name = await nicknames(users, [
    ...userIds,
    ...warnings.flatMap((row) => ('userId' in row ? [row.userId] : [])),
  ]);
  const skip = new Set(skipped);
  return {
    changes: [...new Set(userIds)].map((userId) => {
      if (skip.has(userId)) return texts.skipped(name(userId));
      const main = [...(before.users.get(userId) ?? [])].find(
        ([, row]) => row.isMain,
      )?.[0];
      return texts.transfer(
        name(userId),
        main === undefined ? null : department(main),
        department(departmentId),
        previousMain,
      );
    }),
    warnings: warnings.map((row) => warningText(row, index, name, texts)),
  };
}
