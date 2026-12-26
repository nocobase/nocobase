import type { ApiClient } from '@nocobase/app-client';

export interface TaskCounts {
  readonly pending: number;
  /** The viewer's own documents waiting for their changes; absent on servers without it. */
  readonly toRevise?: number;
  readonly ccUnread: number;
  readonly [box: string]: number | undefined;
}

/** What the badges read on every page of the application, apart from the center's other requests (`lib/api.ts`). */
export async function fetchTaskCounts(client: ApiClient): Promise<TaskCounts> {
  const response = await client.request<{ readonly data: TaskCounts }>({
    path: 'approvalFlows/tasks/counts',
  });
  return response.data;
}
