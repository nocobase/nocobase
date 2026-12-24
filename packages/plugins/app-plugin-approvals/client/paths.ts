/** The approval center's page paths (ui.md section 2); notifications, messages and agents link to them, so they stay. */
import type { TaskBox } from '../shared/views.js';

export type CenterBox = Exclude<TaskBox, 'unassigned'> | 'mine';

/** The todo center's sources, each its own fixed path under `/approvals`; unassigned tasks live in approval management. */
export const CENTER_BOXES: readonly CenterBox[] = [
  'pending',
  'mine',
  'done',
  'cc',
];

export const CENTER_PATH = '/approvals';

export const tasksPath = (box: CenterBox): string => `${CENTER_PATH}/${box}`;

/** One approval of a source, whose own path `path` is. */
export const flowPath = (path: string, approvalKey: string): string =>
  `${path}?approval=${encodeURIComponent(approvalKey)}`;

/** One tab of a source. */
export const boxTabPath = (box: CenterBox, status: string): string =>
  `${tasksPath(box)}?${new URLSearchParams({ status }).toString()}`;

/** A source with one document selected, beside its list on a wide screen. */
export const selectedPath = (
  box: CenterBox,
  documentId: string,
  status?: string,
): string =>
  `${tasksPath(box)}?${new URLSearchParams({ ...(status ? { status } : {}), item: documentId }).toString()}`;

export const startPath = (key?: string): string =>
  key ? `${CENTER_PATH}/new/${encodeURIComponent(key)}` : `${CENTER_PATH}/new`;

/** A document's page by its numeric id, which never collides with the fixed segments above. */
export const documentPagePath = (documentId: string): string =>
  `${CENTER_PATH}/${encodeURIComponent(documentId)}`;

export const CENTER_ROUTE_ID = '@nocobase/app-plugin-approvals:approvals';
