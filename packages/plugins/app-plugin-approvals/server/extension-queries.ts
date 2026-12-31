import type { DatabaseConnection, Repository, SelectQuery } from '@nocobase/db';
import { COLLECTIONS } from '../shared/names.js';
import type { EventRow, NodeRunRow, RunRow, TaskRow } from './engine/rows.js';

type Reader<T extends object> = Pick<Repository<T>, 'findMany' | 'findOne'>;
export function taskQuery(db: DatabaseConnection): SelectQuery {
  return db.query.selectFrom(COLLECTIONS.tasks + ' as t');
}
export function runningTasks(db: DatabaseConnection): SelectQuery {
  return taskQuery(db)
    .innerJoin(COLLECTIONS.runs + ' as r', 'r.id', 't.runId')
    .where('r.status', '=', 'running');
}
export function readTasks(db: DatabaseConnection): Reader<TaskRow> {
  return db.repository<TaskRow>(COLLECTIONS.tasks);
}
export function readRuns(db: DatabaseConnection): Reader<RunRow> {
  return db.repository<RunRow>(COLLECTIONS.runs);
}
export function readNodes(db: DatabaseConnection): Reader<NodeRunRow> {
  return db.repository<NodeRunRow>(COLLECTIONS.nodeRuns);
}
export function effectRunQuery(db: DatabaseConnection): SelectQuery {
  return db.query.selectFrom(COLLECTIONS.effectRuns + ' as e');
}
export function readEffects<T extends object>(
  db: DatabaseConnection,
): Reader<T> {
  return db.repository<T>(COLLECTIONS.effectRuns);
}
export function effectAuditTarget(id: string): {
  collection: string;
  key: string;
} {
  return { collection: COLLECTIONS.effectRuns, key: id };
}
export async function enqueueEffect(
  db: DatabaseConnection,
  values: {
    transitionId: string;
    lifecycle: string;
    recordId: string;
    effect: string;
    stayBound: boolean;
    status: string;
    attempts: number;
    maxAttempts: number;
    createdAt: Date;
    updatedAt: Date;
    payload: object;
  },
): Promise<string> {
  const { record } = await db
    .repository<{ id: string }, Record<string, unknown>>(COLLECTIONS.effectRuns)
    .createOne({ values: { ...values } });
  return String(record.id);
}
export async function latestTransition(
  db: DatabaseConnection,
  lifecycle: string,
  recordId: string,
): Promise<string | undefined> {
  const transition = await db
    .repository<{ id: string; lifecycle: string; recordId: string }>(
      COLLECTIONS.transitions,
    )
    .findOne({
      filter: { lifecycle, recordId },
      sort: (s) => s.field('id').desc(),
    });
  return transition?.id;
}
export async function appendEvent(
  db: DatabaseConnection,
  values: Pick<EventRow, 'at' | 'runId' | 'action' | 'data'>,
): Promise<void> {
  await db
    .repository<EventRow>(COLLECTIONS.events)
    .createOne({ values: { ...values } });
}
interface Receipt<T> {
  runId: number;
  requestId: string;
  operation: string;
  response: T;
  createdAt: Date;
}
export async function replayRequest<T>(
  db: DatabaseConnection,
  filter: { runId: number; requestId: string },
): Promise<Receipt<T> | null | undefined> {
  return db.repository<Receipt<T>>(COLLECTIONS.requests).findOne({ filter });
}
export async function rememberRequest(
  db: DatabaseConnection,
  values: Receipt<object>,
): Promise<void> {
  await db
    .repository<Receipt<object>>(COLLECTIONS.requests)
    .createOne({ values: { ...values } });
}
