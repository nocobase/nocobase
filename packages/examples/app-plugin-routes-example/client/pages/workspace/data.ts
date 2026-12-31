/** The boxes of the example request desk, each a page of its sidebar. */
export const WORKSPACE_BOXES = ['inbox', 'mine', 'done'] as const;
export type WorkspaceBox = (typeof WORKSPACE_BOXES)[number];

/** The route ID of the request desk, whose independent sidebar the shell shows. */
export const WORKSPACE_ROUTE_ID =
  '@nocobase/app-plugin-routes-example:workspace';

/** The locale key of each box's title, the same key its route's navigation title uses. */
export const BOX_TITLES: Readonly<
  Record<WorkspaceBox, 'workspaceInbox' | 'workspaceMine' | 'workspaceDone'>
> = {
  inbox: 'workspaceInbox',
  mine: 'workspaceMine',
  done: 'workspaceDone',
};

export interface WorkspaceRequest {
  readonly id: number;
  readonly box: WorkspaceBox;
}

/** Fixed sample requests, so the example needs no table of its own. */
export const WORKSPACE_REQUESTS: readonly WorkspaceRequest[] = [
  { id: 101, box: 'inbox' },
  { id: 102, box: 'inbox' },
  { id: 103, box: 'inbox' },
  { id: 201, box: 'mine' },
  { id: 202, box: 'mine' },
  { id: 301, box: 'done' },
];

export function isWorkspaceBox(value: unknown): value is WorkspaceBox {
  return WORKSPACE_BOXES.includes(value as WorkspaceBox);
}
