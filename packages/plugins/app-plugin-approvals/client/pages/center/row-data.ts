/** What an approval center list knows of one of its rows: a task, a copy or a document of one's own. */
import type { ReactNode } from 'react';

import type {
  ApprovalDocumentSummary,
  ApprovalTaskListItem,
} from '../../../shared/views.js';
import type {
  ApprovalClientSlots,
  TaskSummary,
} from '../../extensions/slots.js';
import type { DocumentLinkState } from './shared.js';

export interface CenterRowData {
  /** The task's id, or the document's in "Started by me": one document can stand in a list twice. */
  readonly key: string;
  readonly taskId?: string;
  /** The task's step, when it is one of several a container opens at once: a person can have a task at each. */
  readonly step?: string;
  readonly document: ApprovalDocumentSummary;
  readonly time: string | null;
  readonly unread: boolean;
  readonly mine: boolean;
  readonly badges: readonly ReactNode[];
  readonly actingFor?: string;
  /** An extension's status in place of the document's. */
  readonly status?: TaskSummary['status'];
  readonly batch?: ApprovalTaskListItem['batch'];
  readonly ui?: ApprovalTaskListItem['ui'];
  /** Opens the document with an operation's dialog, such as naming someone for a vacant seat. */
  readonly open?: Pick<DocumentLinkState, 'op' | 'taskId'>;
}

export function taskRow(
  item: ApprovalTaskListItem,
  box: string,
  summaries: ApprovalClientSlots['taskSummaries'],
): CenterRowData {
  const { task, document } = item;
  // Every extension's badges show; the first that names an operation, a person or a status answers.
  const extras = summaries.flatMap((summarize) => summarize(item, box) ?? []);
  const open = extras.find((extra) => extra.open)?.open;
  const actingFor = extras.find((extra) => extra.actingFor)?.actingFor;
  const status = extras.find((extra) => extra.status)?.status;
  const closed = box === 'done' || extras.some((extra) => extra.closed);
  return {
    key: task.id,
    taskId: task.id,
    document,
    time: closed ? (task.actedAt ?? task.createdAt) : task.createdAt,
    unread: box === 'cc' && task.status === 'unread',
    mine: false,
    badges: extras.flatMap((extra) => extra.badges).filter(Boolean),
    ui: item.ui,
    ...(item.containerKey ? { step: task.nodeName } : {}),
    ...(item.batch ? { batch: item.batch } : {}),
    ...(actingFor ? { actingFor } : {}),
    ...(status ? { status } : {}),
    ...(open ? { open } : {}),
  };
}

export const documentRow = (
  document: ApprovalDocumentSummary,
  documentBadges: ApprovalClientSlots['documentBadges'],
): CenterRowData => ({
  key: document.id,
  document,
  // The list is in submission order; a draft has no time.
  time: document.startedAt,
  unread: false,
  mine: true,
  badges: documentBadges.map((badge) => badge(document)).filter(Boolean),
});
