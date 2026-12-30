import { userAdministrationServiceToken } from '@nocobase/app-plugin-authentication';
import type { ServiceContainer } from '@nocobase/service-provider';

import type { NotificationDeliveryLogEntry } from '@nocobase/notification';
import { maskRecipientKey } from '@nocobase/notification';

/** The message families whose deliveries are filed under the recipient's user id. */
const USER_RECIPIENT_TYPES: ReadonlySet<string> = new Set(['in-app']);

/**
 * Adds `recipientName` to entries whose recipient is an application user, such as in-app messages, so the delivery log
 * shows a name rather than a user id. One lookup for the page; without the user directory the entries are unchanged.
 */
export async function withRecipientNames<
  T extends NotificationDeliveryLogEntry,
>(
  container: ServiceContainer,
  entries: readonly T[],
): Promise<readonly (T & { readonly recipientName?: string })[]> {
  const userIds = [
    ...new Set(
      entries
        .filter(
          ({ delivery }) =>
            USER_RECIPIENT_TYPES.has(delivery.channelType) &&
            delivery.recipientKey,
        )
        .map(({ delivery }) => delivery.recipientKey!),
    ),
  ];
  const names = await userNames(container, userIds);
  return entries.map((entry) => {
    const name =
      USER_RECIPIENT_TYPES.has(entry.delivery.channelType) &&
      entry.delivery.recipientKey
        ? names.get(entry.delivery.recipientKey)
        : undefined;
    return name ? { ...entry, recipientName: name } : entry;
  });
}

/** The names of the users with `userIds`, by id, in one lookup; empty without the user directory. */
export async function userNames(
  container: ServiceContainer,
  userIds: readonly string[],
): Promise<ReadonlyMap<string, string>> {
  if (!userIds.length || !container.has(userAdministrationServiceToken))
    return new Map();
  let items: readonly {
    readonly id: string;
    readonly name: string;
    readonly username?: string;
    readonly email: string;
  }[];
  try {
    ({ items } = await container
      .resolve(userAdministrationServiceToken)
      .list({ userIds, kind: 'all', pageSize: userIds.length }));
  } catch {
    // A name is a convenience: the log still lists the user id.
    return new Map();
  }
  return new Map(
    // An account without a name falls back to its username, then its masked email: the log never shows a whole address.
    items.map((user) => [
      user.id,
      user.name || user.username || maskRecipientKey(user.email),
    ]),
  );
}
