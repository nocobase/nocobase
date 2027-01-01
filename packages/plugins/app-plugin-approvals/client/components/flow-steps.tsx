/**
 * The document's progress at a glance (ui.md 4.4): the submission, each node of the last run, then the end, one below
 * the other. Each step says who did what and when, or whom it waits for.
 */
import {
  useHistory,
  useValueLabel,
  type History,
} from '../extensions/history.js';
import { useApprovalSlots } from '../extensions/slots.js';
import { cn } from 'cn';
import { Check, CornerUpLeft, X } from 'lucide-react';
import type { ReactElement, ReactNode } from 'react';

import { Time } from './person-name.js';
import { groupNodes } from '#lib/container-steps';
import { formatPeople } from '#lib/format';
import { useApprovalFlowsTranslation } from '#lib/i18n';
import { OPEN_DOCUMENT_STATES } from '../../shared/document-status.js';
import type {
  ApprovalDocument,
  ApprovalNodeView,
  ApprovalTaskView,
} from '../../shared/views.js';

/** `planned` is a step of a flow that has not been submitted: numbered like one to come, but read in full. */
type Tone =
  'done' | 'active' | 'todo' | 'planned' | 'failed' | 'returned' | 'skipped';

export interface Step {
  readonly key: string;
  readonly name: string;
  /** After the name, such as the step's type. */
  readonly kind?: string;
  readonly tone: Tone;
  /** The visit, for a round that went back and passes the same step again. */
  readonly id?: string | undefined;
  readonly caption: ReactNode;
  readonly time?: string | null;
  /** The steps inside this one, without numbers of their own. */
  readonly children?: readonly Step[];
}

const ACTED = new Set([
  'approved',
  'rejected',
  'returned',
  'done',
  'transferred',
]);

/** How a node whose last action sent the document back or ended it shows. */
function endedTone(task: ApprovalTaskView | undefined): Tone | null {
  if (task?.status === 'rejected') return 'failed';
  if (task?.status === 'returned') return 'returned';
  return null;
}

/** How a container that did not succeed shows. */
const CONTAINER_TONES: Record<NonNullable<ApprovalNodeView['ended']>, Tone> = {
  rejected: 'failed',
  cancelled: 'failed',
  returned: 'returned',
  skipped: 'skipped',
};

const ENDED_WELL = new Set(['approved']);

function lastActed(
  node: ApprovalNodeView,
  history: History | undefined,
): ApprovalTaskView | undefined {
  return node.tasks
    .filter(
      (task) =>
        task.kind !== 'cc' &&
        (ACTED.has(task.status) ||
          history?.taskStatuses[task.status] !== undefined),
    )
    .sort((a, b) => (a.actedAt ?? '').localeCompare(b.actedAt ?? ''))
    .at(-1);
}

export function FlowSteps({
  document,
}: {
  document: ApprovalDocument;
}): ReactElement | null {
  const { t } = useApprovalFlowsTranslation();
  const { nodeTypes } = useApprovalSlots();
  const history = useHistory();
  const label = useValueLabel();
  const run = document.run;
  if (!run) return null;
  const join = (parts: readonly (string | null | undefined)[]) =>
    parts.filter(Boolean).join(t('center.flow.separator'));
  // A branch nobody named has no name of its own; it is still a step people can see was taken.
  const stepName = (node: { readonly name: string; readonly type: string }) =>
    node.name || (node.type === 'branch' ? t('center.steps.branch') : '');
  const stepOf = (node: ApprovalNodeView): Step => {
    if (node.status === 'skipped' || node.status === 'stopped') {
      return {
        key: node.key,
        name: stepName(node),
        tone: 'skipped',
        caption: t(`center.steps.${node.status}`),
      };
    }
    const plugin = nodeTypes.find((item) => item.type === node.type);
    if (plugin || node.unavailable) {
      return {
        key: node.key,
        name: node.name || plugin?.name || node.type,
        tone: node.ended ? CONTAINER_TONES[node.ended] : node.status,
        caption: node.unavailable
          ? t('center.unavailableNode', { type: node.type })
          : (plugin?.step?.(node) ??
            node.description ??
            plugin?.description ??
            ''),
      };
    }
    if (node.status === 'todo') {
      return {
        key: node.key,
        name: stepName(node),
        tone: 'todo',
        caption: node.deferred
          ? t('center.path.deferred')
          : node.assignees?.length
            ? formatPeople(t, node.assignees).text
            : '',
      };
    }
    const acted = lastActed(node, history);
    if (node.status === 'active') {
      const waiting = node.tasks.filter(
        (task) =>
          task.kind !== 'cc' &&
          (task.status === 'pending' || task.status === 'waiting'),
      );
      const unassigned = node.tasks.some(
        (task) => task.status === 'unassigned',
      );
      return {
        key: node.key,
        name: stepName(node),
        tone: endedTone(acted) ?? 'active',
        // A vacant seat and seats still being handled can coexist; the step names both.
        caption:
          join([
            unassigned
              ? (history?.vacantCaption(node.tasks) ??
                t('center.flow.unassigned'))
              : '',
            waiting.length
              ? t('center.flow.waitingFor', {
                  people: formatPeople(
                    t,
                    history?.seatPeople(waiting) ??
                      waiting.map((task) => task.assignee),
                  ).text,
                })
              : '',
          ]) || t('center.flow.inProgress'),
      };
    }
    return {
      key: node.key,
      name: stepName(node),
      tone: endedTone(acted) ?? 'done',
      caption: acted
        ? t('center.flow.personStatus', {
            name:
              history?.signerName(acted) ??
              acted.assignee?.nickname ??
              t('center.flow.system'),
            status: label('taskStatus', acted.status),
          })
        : '',
      time: acted?.actedAt ?? null,
    };
  };
  const steps: Step[] = [
    {
      key: '__start',
      name: t('center.steps.submit'),
      tone: 'done',
      caption: document.initiator?.nickname ?? '',
      time: run.startedAt,
    },
  ];
  for (const { item, children } of groupNodes(run.nodes))
    steps.push({
      ...stepOf(item),
      id: item.id,
      ...(children.length
        ? {
            children: children.map((child) => ({
              ...stepOf(child),
              id: child.id,
            })),
          }
        : {}),
    });
  const final = !OPEN_DOCUMENT_STATES.includes(document.status);
  steps.push({
    key: '__end',
    name: t('center.flow.end'),
    tone: final
      ? ENDED_WELL.has(document.status)
        ? 'done'
        : 'failed'
      : 'todo',
    caption: final ? t(`center.status.${document.status}`) : '',
    time: final ? run.endedAt : null,
  });
  return <StepRail steps={steps} label={t('center.steps.label')} />;
}

/** Steps one below the other, joined by a line. */
export function StepRail({
  steps,
  label,
}: {
  steps: readonly Step[];
  label: string;
}): ReactElement {
  return (
    <ol className='flex flex-col' aria-label={label} data-slot='approval-steps'>
      {steps.map((step, index) => (
        <li
          key={step.id ?? step.key}
          className='flex gap-3'
          data-step={step.key}
          data-tone={step.tone}
        >
          <div className='flex flex-col items-center'>
            <StepDot tone={step.tone} index={index} />
            {index < steps.length - 1 ? (
              <span
                aria-hidden
                className={cn(
                  'my-1 min-h-4 w-px flex-1 bg-border',
                  ['todo', 'active', 'planned'].includes(step.tone) &&
                    'border-l border-dashed border-border bg-transparent',
                )}
              />
            ) : null}
          </div>
          <div
            className={cn(
              'min-w-0 flex-1 pt-0.5 text-sm',
              index < steps.length - 1 && 'pb-4',
            )}
          >
            <StepText step={step} />
            {step.children?.length ? (
              <ul className='mt-2.5 grid gap-2.5' data-slot='approval-substeps'>
                {step.children.map((child) => (
                  <li
                    key={child.id ?? child.key}
                    className='flex gap-2'
                    data-step={child.key}
                    data-tone={child.tone}
                  >
                    <StepDot tone={child.tone} />
                    <div className='min-w-0 flex-1'>
                      <StepText step={child} />
                    </div>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        </li>
      ))}
    </ol>
  );
}

/** What a step's line says: its name and kind, when, and who. */
function StepText({ step }: { step: Step }): ReactElement {
  return (
    <>
      <div className='flex items-baseline gap-2'>
        <span
          className={cn(
            'min-w-0 flex-1 font-medium break-words',
            (step.tone === 'todo' || step.tone === 'skipped') &&
              'font-normal text-muted-foreground',
          )}
        >
          {step.name}
          {step.kind ? (
            <span className='ml-2 text-xs font-normal text-muted-foreground'>
              {step.kind}
            </span>
          ) : null}
        </span>
        {step.time ? (
          <span className='shrink-0 text-xs text-muted-foreground'>
            <Time value={step.time} />
          </span>
        ) : null}
      </div>
      {step.caption ? (
        <div className='mt-0.5 text-xs break-words text-muted-foreground'>
          {step.caption}
        </div>
      ) : null}
    </>
  );
}

/** A numbered dot, or a small one without a number for a step inside another. */
function StepDot({
  tone,
  index,
}: {
  tone: Tone;
  index?: number;
}): ReactElement {
  const icon = index === undefined ? 'size-3' : 'size-3.5';
  let content: ReactNode = index === undefined ? null : index + 1;
  if (tone === 'done') content = <Check className={icon} aria-hidden />;
  if (tone === 'failed') content = <X className={icon} aria-hidden />;
  if (tone === 'returned')
    content = <CornerUpLeft className={icon} aria-hidden />;
  return (
    <span
      aria-hidden
      className={cn(
        'grid shrink-0 place-items-center rounded-full border-2 text-xs',
        index === undefined ? 'size-5' : 'size-6',
        tone === 'done' &&
          'border-(--status-success) bg-(--status-success) text-white',
        tone === 'active' &&
          'border-(--status-warning) text-(--status-warning) ring-4 ring-(--status-warning-background)',
        (tone === 'failed' || tone === 'returned') &&
          'border-destructive bg-destructive text-white',
        ['todo', 'planned', 'skipped'].includes(tone) &&
          'border-border text-muted-foreground',
      )}
    >
      {content}
    </span>
  );
}
