/**
 * The document's activity (ui.md 4.4): one line per thing that happened in the last run — the submission, each
 * person's action on a node, comments — in time order and joined by a rail, then the node being handled
 * now, the nodes still ahead and the end. Earlier runs fold into one line each.
 */
import {
  useHistory,
  useValueLabel,
  type History,
} from '../extensions/history.js';
import { useApprovalSlots } from '../extensions/slots.js';
import { OPEN_DOCUMENT_STATES } from '../../shared/document-status.js';
import type { TimelineRow, ValueKind } from '../extensions/slots.js';
import { cn } from 'cn';
import { UserScopeTrace } from '@nocobase/app-plugin-users/client';
import { ChevronRight } from 'lucide-react';
import { useState, type ReactElement, type ReactNode } from 'react';

import { asRecord, eventChanges } from '#lib/document-history';
import { groupNodes } from '#lib/container-steps';
import { formatPeople, formatValue, formatWaited } from '#lib/format';
import { buttons as actionRegistry, actionLabel } from '../action-buttons.js';
import { useApprovalFlowsTranslation, type Translate } from '#lib/i18n';
import type {
  ApprovalAssigneeTrace,
  ApprovalDocument,
  ApprovalEventView,
  ApprovalNodeView,
  ApprovalTaskView,
  ApprovalUserRef,
} from '../../shared/views.js';
import { FieldHistoryValue, SubtableHistory } from './field-history-value.js';
import { People, Time } from './person-name.js';

/** A line of the activity; a container's has the lines of its child steps under it. */
type Row = TimelineRow & { readonly children?: readonly Row[] };

type ValueLabel = (kind: ValueKind, value: string) => string;

/** Events shown on their own; node work shows through the node's tasks. */
const LOOSE_EVENTS = new Set([
  'submit',
  'resubmit',
  'extension',
  'comment',
  'read',
  'unread',
  'withdraw',
  'cancel',
  'terminate',
]);

const ACTED = new Set([
  'approved',
  'rejected',
  'returned',
  'done',
  'transferred',
]);

const FAILED_TASKS = new Set(['rejected', 'returned']);

/** Whether the task was handled, with the statuses an extension's actions close a task with. */
const acted = (history: History | undefined, status: string): boolean =>
  ACTED.has(status) || history?.taskStatuses[status] !== undefined;
const FAILED_EVENTS = new Set([
  'withdraw',
  'cancel',
  'terminate',
  'reject',
  'return',
]);
const NOTE_EVENTS = new Set(['extension', 'comment']);

type Tone = 'done' | 'failed' | 'active' | 'note' | 'todo';

function Dot({ tone }: { tone: Tone }): ReactElement {
  return (
    <span
      aria-hidden
      className={cn(
        'mt-1 size-3 shrink-0 rounded-full border-2',
        tone === 'done' && 'border-(--status-success) bg-(--status-success)',
        tone === 'failed' && 'border-destructive bg-destructive',
        tone === 'active' &&
          'border-(--status-warning) bg-(--status-warning) ring-4 ring-(--status-warning-background)',
        tone === 'note' && 'border-muted-foreground/50 bg-background',
        tone === 'todo' && 'border-muted-foreground/30 bg-background',
      )}
    />
  );
}

function Rows({ rows }: { rows: readonly Row[] }): ReactElement {
  return (
    <ol>
      {rows.map((row, index) => (
        <li key={row.key} className='flex gap-3' {...row.data}>
          <div className='flex flex-col items-center'>
            <Dot tone={row.tone} />
            {index < rows.length - 1 ? (
              <span
                aria-hidden
                className='-mb-1 mt-1 w-px flex-1 bg-foreground/20'
              />
            ) : null}
          </div>
          <div
            className={cn(
              'min-w-0 flex-1 text-sm',
              index < rows.length - 1 && 'pb-5',
            )}
          >
            <div className='flex items-baseline gap-x-2'>
              <div className='flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-0.5'>
                <span
                  className={cn(
                    'font-medium',
                    row.tone === 'todo' && 'font-normal text-muted-foreground',
                  )}
                >
                  {row.title}
                </span>
                {row.action ? (
                  <span className='text-muted-foreground'>{row.action}</span>
                ) : null}
                {row.badge}
              </div>
              {row.time ? (
                <span className='ml-auto shrink-0 text-xs text-muted-foreground'>
                  <Time value={row.time} />
                </span>
              ) : null}
            </div>
            {row.sub ? (
              <div className='mt-0.5 text-xs text-muted-foreground'>
                {row.sub}
              </div>
            ) : null}
            {row.fields}
            {row.comment ? (
              <p className='mt-1.5 rounded-md bg-muted px-2.5 py-1.5 break-words whitespace-pre-wrap'>
                {row.comment}
              </p>
            ) : null}
            {row.children?.length ? (
              <div className='mt-3' data-slot='approval-substeps'>
                <Rows rows={row.children} />
              </div>
            ) : null}
          </div>
        </li>
      ))}
    </ol>
  );
}

function Tag({
  children,
  title,
  className,
}: {
  children: ReactNode;
  title?: string;
  className?: string;
}): ReactElement {
  return (
    <span
      title={title}
      className={cn(
        'rounded bg-muted px-1 text-xs text-muted-foreground',
        className,
      )}
    >
      {children}
    </span>
  );
}

/** How long a task has waited: «3 minutes», «2 hours», «1 day». */
function taskRow(
  history: History | undefined,
  t: Translate,
  label: ValueLabel,
  task: ApprovalTaskView,
  transfer?: ApprovalEventView,
): Row {
  const status = label('taskStatus', task.status);
  const to = userRef(transfer?.data['toUser']);
  const byOther = Boolean(
    transfer?.actor && task.assignee && transfer.actor.id !== task.assignee.id,
  );
  const action = !to
    ? status
    : byOther
      ? t('center.event.transferFromTo', {
          from: task.assignee?.nickname ?? '',
          to: to.nickname,
        })
      : t('center.event.transferTo', { name: to.nickname });
  const details = history?.taskDetails(task, transfer, action);
  return {
    key: `task-${task.id}`,
    tone:
      FAILED_TASKS.has(task.status) ||
      history?.taskStatuses[task.status] === 'failed'
        ? 'failed'
        : 'done',
    title: (
      <People
        people={[byOther && transfer?.actor ? transfer.actor : task.assignee]}
      />
    ),
    action: details?.action ?? action,
    badge: task.auto ? (
      <Tag title={label('auto', task.auto)}>{t('center.auto.label')}</Tag>
    ) : (
      details?.badge
    ),
    time: task.actedAt,
    sub: task.nodeName,
    comment: task.comment,
    data: { 'data-task': task.id, 'data-node': task.nodeKey },
  };
}

function eventRow(
  history: History | undefined,
  t: Translate,
  label: ValueLabel,
  language: string,
  event: ApprovalEventView,
  document: ApprovalDocument,
  nodeTypes: readonly import('../extensions/slots.js').ApprovalClientNodeType[],
  events: readonly ApprovalEventView[],
): Row | null {
  const comment =
    typeof event.data['comment'] === 'string'
      ? event.data['comment']
      : typeof event.data['reason'] === 'string'
        ? event.data['reason']
        : null;
  const plugin =
    event.action === 'extension' &&
    nodeTypes.find((item) => item.type === event.data['nodeType']);
  if (plugin) {
    const recorded = events.filter(
      (item) =>
        item.action === 'extension' &&
        item.runId === event.runId &&
        item.nodeKey === event.nodeKey,
    );
    const last =
      recorded
        .filter((item) => item.data['nodeRunId'] === event.data['nodeRunId'])
        .at(-1)?.id === event.id;
    // A step returned to earlier and reached again has a node per visit; only the last event is of the latest.
    const latest =
      event.runId === document.run?.id && recorded.at(-1)?.id === event.id;
    const row = plugin.timelineRow?.({
      document,
      event,
      last,
      view: event.pluginView,
      ...(latest
        ? {
            node: document.run?.nodes
              .filter(
                (node) => node.key === event.nodeKey && node.status !== 'todo',
              )
              .at(-1),
          }
        : {}),
    });
    return row === null
      ? null
      : {
          title: event.nodeName || plugin.name,
          tone: 'note',
          comment,
          sub: row
            ? undefined
            : (plugin.activity?.(event, document) ?? plugin.name),
          ...row,
          key: 'event-' + event.id,
          time: event.at,
        };
  }
  const extra = history?.eventRow(event, document);
  if (extra) return extra;
  const key =
    event.action === 'extension' && typeof event.data['key'] === 'string'
      ? event.data['key']
      : undefined;
  const button = key ? actionRegistry.get(key) : undefined;
  const Activity = button?.activity;
  return {
    key: `event-${event.id}`,
    tone:
      history?.events[event.action] ??
      (FAILED_EVENTS.has(event.action)
        ? 'failed'
        : NOTE_EVENTS.has(event.action)
          ? 'note'
          : 'done'),
    title: event.actor ? (
      <People people={[event.actor]} />
    ) : (
      t('center.flow.system')
    ),
    action:
      event.action === 'terminate' && event.data['hooksSkipped'] === true
        ? t('center.op.terminate.skipped')
        : key
          ? button
            ? actionLabel(button, language)
            : key
          : event.action === 'branch' && event.data['branch'] === null
            ? t('center.event.emptyBranch')
            : label('event', event.action),
    time: event.at,
    sub: Activity ? (
      <Activity event={event} document={document} />
    ) : (
      event.nodeName
    ),
    comment,
    data: { 'data-event': event.action },
  };
}

const tracesOf = (
  event: ApprovalEventView,
): readonly ApprovalAssigneeTrace[] =>
  event.action === 'resolve' && Array.isArray(event.data['traces'])
    ? (event.data['traces'] as ApprovalAssigneeTrace[])
    : [];

/** How a step's people were found when it was reached: from the applicant, through the departments, to the people. */
function resolvedRow(
  label: ValueLabel,
  event: ApprovalEventView,
  document: ApprovalDocument,
): Row {
  return {
    key: `event-${event.id}`,
    tone: 'note',
    title: event.nodeName,
    action: label('event', event.action),
    time: event.at,
    fields: (
      <div className='mt-0.5 grid gap-0.5 break-words text-xs'>
        {tracesOf(event).map((trace) => (
          <UserScopeTrace
            key={trace.condition}
            subject={document.initiator?.nickname}
            steps={trace.steps}
            users={trace.users}
            total={trace.total}
          />
        ))}
      </div>
    ),
    data: { 'data-event': event.action },
  };
}

function EventFields({
  document,
  event,
}: {
  document: ApprovalDocument;
  event: ApprovalEventView;
}): ReactElement | null {
  const { t } = useApprovalFlowsTranslation();
  const changes = Object.entries(eventChanges(event)).filter(
    ([, change]) => event.action !== 'submit' || change.computed,
  );
  const snapshot =
    asRecord(event.data['initialValues']) ??
    (event.runId === document.run?.id &&
    ['submit', 'resubmit'].includes(event.action)
      ? document.initialValues
      : null);
  const format = (name: string, value: unknown) => {
    const field = document.fields.find((field) => field.name === name);
    return field ? (
      <FieldHistoryValue field={field} value={value} documentId={document.id} />
    ) : (
      formatValue(t, value)
    );
  };
  const label = (name: string) =>
    document.fields.find((field) => field.name === name)?.title ?? name;
  if (!changes.length && !snapshot) return null;
  return (
    <div className='mt-1.5 space-y-2 break-words text-xs'>
      {snapshot && Object.keys(snapshot).length > 0 ? (
        <details className='rounded-md border px-2 py-1.5'>
          <summary className='cursor-pointer'>
            {t('center.flow.initialValues')}
          </summary>
          <dl className='mt-1.5 grid gap-1'>
            {Object.entries(snapshot).map(([name, value]) => (
              <div key={name} className='flex flex-wrap gap-x-2'>
                <dt className='text-muted-foreground'>{label(name)}</dt>
                <dd>{format(name, value)}</dd>
              </div>
            ))}
          </dl>
        </details>
      ) : null}
      {changes.length ? (
        <ul className='grid gap-1 rounded-md border px-2 py-1.5'>
          {changes.map(([name, change]) => {
            const field = document.fields.find((field) => field.name === name);
            return (
              <li
                className='flex flex-wrap items-baseline gap-x-1.5'
                key={name}
              >
                <span className='font-medium'>{label(name)}</span>
                {field?.columns?.length ? (
                  <SubtableHistory
                    field={field}
                    from={change.from}
                    to={change.to}
                    documentId={document.id}
                  />
                ) : (
                  <>
                    <span className='text-muted-foreground'>
                      {format(name, change.from)}
                    </span>
                    <span aria-hidden>→</span>
                    <span>{format(name, change.to)}</span>
                  </>
                )}
                {change.computed ? (
                  <Tag>{t('center.flow.computed')}</Tag>
                ) : null}
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}

/** A cc node is one line: whom it went to. */
const isCc = (node: ApprovalNodeView): boolean =>
  node.type === 'cc' ||
  (node.tasks.length > 0 && node.tasks.every((task) => task.kind === 'cc'));

function ccRow(t: Translate, node: ApprovalNodeView, at: string): Row {
  const people = node.tasks.length
    ? node.tasks.map((task) => task.assignee)
    : (node.assignees ?? []);
  return {
    key: `cc-${node.key}`,
    tone: 'done',
    title: node.name,
    action: people.length
      ? t('center.flow.ccTo', { people: formatPeople(t, people).text })
      : undefined,
    time: at,
    data: { 'data-node': node.key, 'data-node-status': node.status },
  };
}

/** The node being handled now: whom it waits for, and since when. */
function activeRow(
  history: History | undefined,
  t: Translate,
  node: ApprovalNodeView,
): Row {
  const waiting = node.tasks.filter(
    (task) =>
      task.kind !== 'cc' &&
      (task.status === 'pending' || task.status === 'waiting'),
  );
  const unassigned = node.tasks.some((task) => task.status === 'unassigned');
  const since = waiting
    .filter((task) => task.status === 'pending')
    .map((task) => task.workStartedAt ?? task.createdAt)
    .sort()[0];
  const seats = history?.seatLines(node.tasks) ?? [];
  const bySeat = seats.length > 0;
  const waitingText = waiting.length
    ? [
        t('center.flow.waitingFor', {
          people: formatPeople(
            t,
            history?.seatPeople(waiting) ??
              waiting.map((task) => task.assignee),
          ).text,
        }),
        since
          ? t('center.wait.label', { duration: formatWaited(t, since) })
          : '',
      ]
        .filter(Boolean)
        .join(t('center.flow.separator'))
    : '';
  return {
    key: `active-${node.key}`,
    tone: 'active',
    title: node.name,
    badge: (
      <Tag className='bg-(--status-warning-background) text-(--status-warning)'>
        {t('center.flow.inProgress')}
      </Tag>
    ),
    sub:
      unassigned || waitingText ? (
        <>
          {unassigned ? (
            <span className='text-destructive'>
              {history?.vacantCaption(node.tasks) ??
                t('center.flow.unassigned')}
            </span>
          ) : null}
          {unassigned && waitingText ? t('center.flow.separator') : null}
          {waitingText || null}
        </>
      ) : undefined,
    ...(bySeat
      ? {
          fields: (
            <ul
              className='mt-1.5 grid gap-0.5 text-xs'
              data-slot='approval-seats'
            >
              {seats.map((seat) => (
                <li
                  key={seat.key}
                  data-seat={seat.key}
                  className={seat.vacant ? 'text-destructive' : undefined}
                >
                  {seat.text}
                </li>
              ))}
            </ul>
          ),
        }
      : {}),
    data: { 'data-node': node.key, 'data-node-status': node.status },
  };
}

function todoRow(t: Translate, node: ApprovalNodeView): Row {
  return {
    key: `todo-${node.key}`,
    tone: 'todo',
    title: node.name,
    sub: node.assignees?.length ? (
      <People people={node.assignees} />
    ) : (
      t('center.path.later')
    ),
    data: { 'data-node': node.key, 'data-node-status': node.status },
  };
}

/** A container's child that the container ended before its people decided. */
function cutShortRow(t: Translate, node: ApprovalNodeView): Row {
  const people = node.tasks.flatMap((task) =>
    task.status === 'cancelled' && task.assignee ? [task.assignee] : [],
  );
  return {
    key: `stopped-${node.id ?? node.key}`,
    tone: 'note',
    title: node.name,
    action: t('center.steps.stopped'),
    sub: people.length ? <People people={people} /> : undefined,
    data: { 'data-node': node.key, 'data-node-status': node.status },
  };
}

/** A visit of a container in the current round, with what happened inside it. */
interface ContainerVisit {
  readonly node: ApprovalNodeView;
  readonly nodes: readonly ApprovalNodeView[];
  readonly happened: { readonly at: string; readonly row: Row }[];
  /** The event its line reads from, once it ended by itself. */
  readonly heading: ApprovalEventView | undefined;
}

export function FlowTimeline({
  document,
  events,
}: {
  document: ApprovalDocument;
  events: readonly ApprovalEventView[];
}): ReactElement {
  const history = useHistory();
  const label = useValueLabel();
  const { t, i18n } = useApprovalFlowsTranslation();
  const { nodeTypes } = useApprovalSlots();
  const [openRuns, setOpenRuns] = useState<ReadonlySet<number>>(
    () => new Set(),
  );
  const run = document.run;
  if (!run)
    return (
      <p className='text-sm text-muted-foreground'>
        {t('center.flow.notStarted')}
      </p>
    );
  const earlier = new Map<number, ApprovalEventView[]>();
  for (const event of events)
    if (event.runSeq < run.seq)
      earlier.set(event.runSeq, [...(earlier.get(event.runSeq) ?? []), event]);

  const decisions = new Map(
    events.flatMap((event) =>
      event.runSeq === run.seq &&
      event.taskId &&
      Object.keys(eventChanges(event)).length
        ? [[event.taskId, event] as const]
        : [],
    ),
  );
  const shownDecisions = new Set<string>();
  // What already happened, in time order; the submission always first.
  const happened: { at: string; first: boolean; row: Row }[] = [];
  let previous = run.startedAt;
  const groups = groupNodes(run.nodes);
  const visits = new Map<ApprovalNodeView, ContainerVisit>(
    groups.flatMap(({ item: node, children: nodes }) =>
      nodes.length && node.status !== 'todo'
        ? [
            [
              node,
              {
                node,
                nodes,
                happened: [],
                heading:
                  node.status === 'done'
                    ? events
                        .filter(
                          (event) =>
                            event.action === 'extension' &&
                            event.data['nodeRunId'] === node.id,
                        )
                        .at(-1)
                    : undefined,
              },
            ] as const,
          ]
        : [],
    ),
  );
  /** The visit an event of a child step, or of the container itself, belongs to. */
  const visitOf = (event: ApprovalEventView): ContainerVisit | undefined => {
    const own = [...visits.values()].filter(({ node, nodes }) =>
      event.taskId
        ? nodes.some((child) =>
            child.tasks.some((task) => task.id === event.taskId),
          )
        : event.data['nodeRunId'] === node.id ||
          nodes.some((child) => child.key === event.nodeKey),
    );
    // Without a task the event only names its step: the visit under way when it happened.
    return (
      own
        .filter(({ nodes }) =>
          nodes.some((child) =>
            child.tasks.some((task) => task.createdAt <= event.at),
          ),
        )
        .at(-1) ?? own[0]
    );
  };
  /** What people did at a step, and what they changed with it. */
  const actedRows = (node: ApprovalNodeView): { at: string; row: Row }[] => {
    const rows: { at: string; row: Row }[] = [];
    for (const task of node.tasks) {
      if (task.kind === 'cc' || !acted(history, task.status) || !task.actedAt)
        continue;
      const event = decisions.get(task.id);
      if (event) shownDecisions.add(event.id);
      // A move shows on the task it moved, so its event is not listed again on its own.
      const moved =
        task.status === 'transferred'
          ? events.find(
              (item) =>
                (item.action === 'transfer' ||
                  history?.moves.has(item.action)) &&
                item.taskId === task.id,
            )
          : undefined;
      if (moved) shownDecisions.add(moved.id);
      rows.push({
        at: task.actedAt,
        row: {
          ...taskRow(history, t, label, task, moved),
          ...(event
            ? { fields: <EventFields document={document} event={event} /> }
            : {}),
        },
      });
    }
    return rows;
  };
  for (const { item: node } of groups) {
    if (node.status === 'todo') continue;
    const visit = visits.get(node);
    if (visit) {
      visit.happened.push(...visit.nodes.flatMap(actedRows));
      const last = visit.happened
        .map(({ at }) => at)
        .sort()
        .at(-1);
      if (last && last > previous) previous = last;
      continue;
    }
    if (isCc(node)) {
      if (node.status === 'skipped') continue;
      // A cc without tasks keeps its place after the node before it.
      const at = node.tasks.map((task) => task.createdAt).sort()[0] ?? previous;
      happened.push({ at, first: false, row: ccRow(t, node, at) });
      continue;
    }
    const rows = actedRows(node);
    happened.push(...rows.map((row) => ({ ...row, first: false })));
    for (const { at } of rows) if (at > previous) previous = at;
  }
  const historyRow = (event: ApprovalEventView): Row | null => {
    if (tracesOf(event).length) return resolvedRow(label, event, document);
    const row = eventRow(
      history,
      t,
      label,
      i18n.language,
      event,
      document,
      nodeTypes,
      events,
    );
    return (
      row && {
        ...row,
        fields: <EventFields document={document} event={event} />,
      }
    );
  };
  const headings = new Set(
    [...visits.values()].flatMap(({ heading }) => heading?.id ?? []),
  );
  for (const event of events) {
    if (event.runSeq !== run.seq || headings.has(event.id)) continue;
    if (
      !tracesOf(event).length &&
      ((history?.moves.has(event.action) && shownDecisions.has(event.id)) ||
        !(
          history?.events[event.action] ||
          LOOSE_EVENTS.has(event.action) ||
          (!shownDecisions.has(event.id) &&
            Object.keys(eventChanges(event)).length > 0)
        ))
    )
      continue;
    const row = historyRow(event);
    const visit = visitOf(event);
    if (row && visit) visit.happened.push({ at: event.at, row });
    else if (row)
      happened.push({
        at: event.at,
        first: event.action === 'submit' || event.action === 'resubmit',
        row,
      });
  }
  const insideOf = ({ nodes, happened: inside }: ContainerVisit): Row[] => [
    ...inside.sort((a, b) => a.at.localeCompare(b.at)).map((item) => item.row),
    ...nodes
      .filter((node) => node.status === 'active')
      .map((node) => activeRow(history, t, node)),
    ...nodes
      .filter(
        (node) =>
          node.status === 'stopped' &&
          !node.tasks.some((task) => task.status === 'returned'),
      )
      .map((node) => cutShortRow(t, node)),
  ];
  const activeRowOf = (node: ApprovalNodeView): Row => {
    const plugin = nodeTypes.find((item) => item.type === node.type);
    const row = node.unavailable
      ? undefined
      : plugin?.timelineRow?.({
          document,
          node,
          view: node.pluginView,
          last: true,
        });
    return plugin || node.unavailable
      ? {
          title: node.name || plugin?.name,
          tone: 'active',
          sub: node.unavailable
            ? t('center.unavailableNode', { type: node.type })
            : row
              ? undefined
              : (plugin?.step?.(node) ?? plugin?.description),
          ...row,
          key: 'active-' + node.key,
          data: { 'data-node': node.key, 'data-node-status': node.status },
          children: visits.has(node) ? insideOf(visits.get(node)!) : [],
        }
      : activeRow(history, t, node);
  };
  for (const visit of visits.values()) {
    const { node, nodes, heading } = visit;
    if (node.status === 'active') continue;
    const plugin = nodeTypes.find((item) => item.type === node.type);
    const cutShort = node.status === 'stopped';
    // A container somebody returned from, or that ended with the round, recorded nothing of its own.
    const row =
      heading && !cutShort
        ? historyRow(heading)
        : plugin?.timelineRow?.({
            document,
            node,
            view: node.pluginView,
            last: true,
          });
    const at =
      heading?.at ??
      visit.happened
        .map((item) => item.at)
        .sort()
        .at(-1) ??
      nodes
        .flatMap((child) => child.tasks.map((task) => task.createdAt))
        .sort()[0] ??
      previous;
    happened.push({
      at,
      first: false,
      row: {
        title: node.name || plugin?.name,
        tone: cutShort ? 'note' : 'done',
        ...(cutShort ? { action: t('center.steps.stopped') } : {}),
        time: at,
        ...row,
        key: `container-${node.id ?? node.key}`,
        data: { 'data-node': node.key, 'data-node-status': node.status },
        children: insideOf(visit),
      },
    });
  }
  happened.sort(
    (a, b) => Number(b.first) - Number(a.first) || a.at.localeCompare(b.at),
  );

  const final = !OPEN_DOCUMENT_STATES.includes(document.status);
  const rows: Row[] = [
    ...happened.map((item) => item.row),
    ...groups
      .filter(({ item }) => item.status === 'active' && !isCc(item))
      .map(({ item: node }) => activeRowOf(node)),
    // Withdrawn or returned: the applicant has it now.
    ...(document.status === 'returned'
      ? [
          {
            key: 'returned',
            tone: 'active' as const,
            title: document.initiator ? (
              <People people={[document.initiator]} />
            ) : (
              t('center.flow.applicant')
            ),
            badge: (
              <Tag className='bg-(--status-warning-background) text-(--status-warning)'>
                {t('center.flow.editing')}
              </Tag>
            ),
            sub: t('center.flow.editingHint'),
          },
        ]
      : []),
    ...groups
      .filter(({ item }) => item.status === 'todo')
      .map(({ item, children }) => ({
        ...todoRow(t, item),
        children: children.map((child) => todoRow(t, child)),
      })),
    {
      key: 'end',
      tone: final
        ? document.status === 'approved'
          ? 'done'
          : 'failed'
        : 'todo',
      title: t('center.flow.end'),
      ...(final
        ? {
            action: t(`center.status.${document.status}`),
            time: run.endedAt,
          }
        : {}),
    },
  ];

  return (
    <div className='space-y-4'>
      {[...earlier.entries()]
        .sort(([a], [b]) => a - b)
        .map(([seq, list]) => (
          <div key={seq} className='rounded-md border border-dashed'>
            <button
              type='button'
              className='flex w-full items-center gap-2 px-3 py-2 text-left text-xs text-muted-foreground'
              aria-expanded={openRuns.has(seq)}
              onClick={() =>
                setOpenRuns((current) => {
                  const next = new Set(current);
                  if (next.has(seq)) next.delete(seq);
                  else next.add(seq);
                  return next;
                })
              }
            >
              <ChevronRight
                aria-hidden
                className={cn(
                  'size-4 transition-transform',
                  openRuns.has(seq) && 'rotate-90',
                )}
              />
              {t(
                list.some((event) => event.action === 'withdraw')
                  ? 'center.flow.earlierRunWithdrawn'
                  : 'center.flow.earlierRun',
                { seq },
              )}
            </button>
            {openRuns.has(seq) ? (
              <div className='px-3 pb-3'>
                <Rows rows={list.flatMap((event) => historyRow(event) ?? [])} />
              </div>
            ) : null}
          </div>
        ))}
      <Rows rows={rows} />
    </div>
  );
}

function userRef(value: unknown): ApprovalUserRef | null {
  return value &&
    typeof value === 'object' &&
    typeof (value as { nickname?: unknown }).nickname === 'string'
    ? (value as ApprovalUserRef)
    : null;
}
