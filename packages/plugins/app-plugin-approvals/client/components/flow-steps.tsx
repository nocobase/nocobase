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
  readonly caption: ReactNode;
  readonly time?: string | null;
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
  const steps: Step[] = [
    {
      key: '__start',
      name: t('center.steps.submit'),
      tone: 'done',
      caption: document.initiator?.nickname ?? '',
      time: run.startedAt,
    },
  ];
  for (const node of run.nodes) {
    if (node.status === 'skipped' || node.status === 'stopped') {
      steps.push({
        key: node.key,
        name: stepName(node),
        tone: 'skipped',
        caption: t(`center.steps.${node.status}`),
      });
      continue;
    }
    const plugin = nodeTypes.find((item) => item.type === node.type);
    if (plugin || node.unavailable) {
      steps.push({
        key: node.key,
        name: node.name || plugin?.name || node.type,
        tone: node.status,
        caption: node.unavailable
          ? t('center.unavailableNode', { type: node.type })
          : (plugin?.step?.(node) ??
            node.description ??
            plugin?.description ??
            ''),
      });
      continue;
    }
    if (node.status === 'todo') {
      steps.push({
        key: node.key,
        name: stepName(node),
        tone: 'todo',
        caption: node.deferred
          ? t('center.path.deferred')
          : node.assignees?.length
            ? formatPeople(t, node.assignees).text
            : '',
      });
      continue;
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
      steps.push({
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
      });
      continue;
    }
    steps.push({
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
    });
  }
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
          key={step.key}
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
          </div>
        </li>
      ))}
    </ol>
  );
}

function StepDot({ tone, index }: { tone: Tone; index: number }): ReactElement {
  let content: ReactNode = index + 1;
  if (tone === 'done') content = <Check className='size-3.5' aria-hidden />;
  if (tone === 'failed') content = <X className='size-3.5' aria-hidden />;
  if (tone === 'returned')
    content = <CornerUpLeft className='size-3.5' aria-hidden />;
  return (
    <span
      aria-hidden
      className={cn(
        'grid size-6 shrink-0 place-items-center rounded-full border-2 text-xs',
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
