/** The approval center's page paths (ui.md section 2); notifications, messages and agents link to them, so they stay. */
import type { TaskBox } from '../shared/views.js';

export type CenterBox = Exclude<TaskBox, 'unassigned'> | 'mine';

/** The todo center's sources, each its own fixed path under `/approvals`; unassigned tasks live in approval management. */
export const CENTER_BOXES: readonly CenterBox[] = [
  'pending',
  'done',
  'mine',
  'cc',
];

export const CENTER_PATH = '/approvals';

export const tasksPath = (box: CenterBox): string => `${CENTER_PATH}/${box}`;

export const startPath = (key?: string): string =>
  key ? `${CENTER_PATH}/new/${encodeURIComponent(key)}` : `${CENTER_PATH}/new`;

/** A document's page by its numeric id, which never collides with the fixed segments above. */
export const documentPagePath = (documentId: string): string =>
  `${CENTER_PATH}/${encodeURIComponent(documentId)}`;

export const CENTER_ROUTE_ID = '@nocobase/app-plugin-approvals:approvals';
export const START_ROUTE_ID = '@nocobase/app-plugin-approvals:approvals-new';
export const ADMIN_ROUTE_ID = '@nocobase/app-plugin-approvals:approvals-admin';
