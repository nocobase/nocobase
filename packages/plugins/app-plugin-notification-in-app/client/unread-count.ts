import type { ApiClient } from '@nocobase/app-client';

export const MESSAGES_PATH = 'notificationInApp/messages';

/** Apart from the inbox's other requests (`api.ts`), since the header reads it on every page of the application. */
export async function fetchUnreadCount(
  client: ApiClient,
  signal?: AbortSignal,
): Promise<number> {
  const response = await client.request<{
    readonly data: { readonly count: number };
  }>({
    path: `${MESSAGES_PATH}/unreadCount`,
    signal,
  });
  return response.data.count;
}
