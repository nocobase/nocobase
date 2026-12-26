import type { ApiClient } from '@nocobase/app-client';

/** The signed-in person's unread count: the one Mail request made outside the Mail pages, for the navigation badge. */
export async function requestMailUnreadCount(
  client: ApiClient,
): Promise<number> {
  const response = await client.request<{ readonly data: number }>({
    path: 'mail/messages/countUnread',
  });
  return response.data;
}
