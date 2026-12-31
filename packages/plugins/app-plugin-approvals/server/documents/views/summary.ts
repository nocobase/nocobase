import { chunked } from '../../batches.js';
import type { DatabaseConnection } from '@nocobase/db';
import { COLLECTIONS } from '../../../shared/names.js';
import type { DocumentFields } from '../lifecycle.js';
import type { FlowModel } from '../../compiler/index.js';
import {
  documentSummary,
  visibleTitle,
  visibleReference,
  modelText,
} from '../../engine/engine.js';
import {
  OPEN_TASK_STATUSES,
  type EventRow,
  type TaskRow,
} from '../../engine/rows.js';
import { fieldAccess } from '../fields.js';
import { modelDisplay } from '../display.js';
import { modelFields } from '../../../shared/definition/model.js';
import { userRefs, type ApprovalUserRef } from '../users.js';
import type {
  ApprovalDocumentSummary,
  ApprovalSummaryFieldDisplay,
} from '../../../shared/views.js';
import {
  type Id,
  type Row,
  type ListDocument,
  type ListRun,
  iso,
  fail,
  revisionCauseOf,
} from './shared.js';
import type { ViewContext } from './context.js';
import { nodeName } from './presentation.js';

/**
 * For the documents management lists (ui.md 5.15): who holds the open tasks of each run and when it last changed,
 * in two queries for the whole page.
 */
export async function activity(
  ctx: ViewContext,
  runIds: readonly string[],
): Promise<
  Map<
    string,
    {
      assignees: ApprovalUserRef[];
      lastActionAt: string | null;
      unassigned: boolean;
    }
  >
> {
  const result = new Map<
    string,
    {
      assignees: ApprovalUserRef[];
      lastActionAt: string | null;
      unassigned: boolean;
    }
  >();
  if (runIds.length === 0) return result;
  const db = ctx.db();
  const tasks: TaskRow[] = [];
  const lastAction = new Map<string, Date | string>();
  for (const batch of chunked(runIds)) {
    tasks.push(
      ...(await db.repository<TaskRow>(COLLECTIONS.tasks).findMany({
        filter: (f) =>
          f.and([
            f.or(batch.map((id) => f.number('runId').eq(id))),
            f.or(
              OPEN_TASK_STATUSES.map((status) => f.string('status').eq(status)),
            ),
            f.string('kind').ne('cc'),
          ]),
        sort: (s) => s.field('id').asc(),
      })),
    );
    const eventRows = await db
      .repository<EventRow>(COLLECTIONS.events)
      .groupBy({
        by: ['runId'],
        filter: (f) => f.or(batch.map((id) => f.number('runId').eq(id))),
        aggregate: (a) => ({ at: a.max('at') }),
      });
    for (const row of eventRows) {
      if (row.at !== null && row.at !== undefined)
        lastAction.set(String(row.runId), row.at);
    }
  }
  const refs = await userRefs(
    db,
    tasks.map((task) => task.assigneeId),
  );
  for (const id of runIds) {
    const assignees: ApprovalUserRef[] = [];
    let unassigned = false;
    for (const task of tasks) {
      if (String(task.runId) !== id) continue;
      if (task.status === 'unassigned') unassigned = true;
      if (!task.assigneeId) continue;
      const ref = refs.get(task.assigneeId);
      if (ref && !assignees.some((entry) => entry.id === ref.id))
        assignees.push(ref);
    }
    const last = lastAction.get(id);
    result.set(id, {
      assignees,
      lastActionAt: last ? iso(last) : null,
      unassigned,
    });
  }
  return result;
}

/** Load the snapshots for the page only. Each document may contribute more than one task. */
export async function listDocuments(
  db: DatabaseConnection,
  documentIds: readonly Id[],
): Promise<Map<string, ListDocument>> {
  if (documentIds.length === 0) return new Map();
  const ids = [...new Set(documentIds.map(String))];
  const rows: Pick<DocumentFields, 'id' | 'refKey' | 'data'>[] = [];
  for (const batch of chunked(ids)) {
    rows.push(
      ...(await db
        .repository<Pick<DocumentFields, 'id' | 'refKey' | 'data'>>(
          COLLECTIONS.documents,
        )
        .findMany({
          filter: (f) => f.or(batch.map((id) => f.number('id').eq(id))),
          select: (s) => s.fields('id', 'refKey', 'data'),
        })),
    );
  }
  return new Map(
    rows.map(({ id, refKey, data }) => [
      String(id),
      { id, refKey, values: JSON.parse(data) as Row },
    ]),
  );
}

/** A list item: the summary keeps the fields the `columns` show (ui.md 4.3), with their titles. */
export function summaryOf(
  ctx: ViewContext,
  run: ListRun,
  document: ListDocument | undefined,
  model: FlowModel,
  refs: ReadonlyMap<string, ApprovalUserRef>,
  versionNo: number,
  columns: readonly string[],
  locale?: string,
): ApprovalDocumentSummary {
  if (!document)
    fail('DOCUMENT_NOT_FOUND', 'There is no such document.', {
      documentId: String(run.documentId),
    });
  return {
    id: String(document.id),
    refKey: visibleReference(model, document.refKey, document.values),
    documentNo: run.documentNo ?? null,
    approvalKey: run.approvalKey,
    name: modelText(model, model.approval.name, locale),
    icon: model.approval.icon ?? 'file-check',
    title: visibleTitle(
      model,
      run,
      run.documentId,
      locale,
      ctx.options.defaultLocale ?? 'en-US',
    ),
    ...summaryFields(model, document.values, columns, locale),
    status: run.status,
    ...revisionCauseOf(run),
    initiator: refs.get(run.initiatorId) ?? null,
    versionNo,
    currentNodeKey: run.currentNodeKey,
    currentNodeName: run.currentNodeKey
      ? nodeName(model, run.currentNodeKey, locale)
      : null,
    startedAt: iso(run.startedAt),
    endedAt: iso(run.endedAt),
  };
}

export function summaryFields(
  model: FlowModel,
  values: Row,
  columns: readonly string[],
  locale: string | undefined,
): Pick<
  ApprovalDocumentSummary,
  'summary' | 'summaryTitles' | 'summaryDisplay'
> {
  const visible = fieldAccess(model, columns);
  const fields = modelFields(model.documentModel);
  const display = modelDisplay(model, locale);
  const summary: Record<string, unknown> = {};
  const summaryTitles: Record<string, string> = {};
  const summaryDisplay: Record<string, ApprovalSummaryFieldDisplay> = {};
  for (const [name, value] of Object.entries(documentSummary(model, values))) {
    if (!visible.has(name)) continue;
    const field = fields.find((item) => item.name === name);
    const shown = field ? display(field) : undefined;
    // An enum's value reads as its option text in the list.
    summary[name] =
      typeof value === 'string' && shown?.labels?.[value] !== undefined
        ? shown.labels[value]
        : value;
    summaryTitles[name] = shown?.title ?? name;
    // The list formats the value as the document page does: grouped numbers, money with its currency, local times.
    if (field)
      summaryDisplay[name] = {
        interface: field.type,
        ...(field.grouping === undefined ? {} : { grouping: field.grouping }),
        ...(shown
          ? {
              widget: shown.widget,
              ...(shown.decimals === undefined
                ? {}
                : { decimals: shown.decimals }),
              ...(shown.currency ? { currency: shown.currency } : {}),
              ...(shown.unit ? { unit: shown.unit } : {}),
              ...(shown.trueLabel ? { trueLabel: shown.trueLabel } : {}),
              ...(shown.falseLabel ? { falseLabel: shown.falseLabel } : {}),
            }
          : {}),
      };
  }
  return { summary, summaryTitles, summaryDisplay };
}
