/**
 * The document's progress at a glance (ui.md 4.4): the submission, each node of the last run, then the end, in one
 * row that scrolls sideways on a narrow screen. Each step says who did what and when, or whom it waits for.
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

import { formatPeople, formatTime } from '#lib/format';
import { useApprovalFlowsTranslation } from '#lib/i18n';
import { OPEN_DOCUMENT_STATES } from '../../shared/document-status.js';
import type {
  ApprovalDocument,
  ApprovalNodeView,
  ApprovalTaskView,
} from '../../shared/views.js';

type Tone = 'done' | 'active' | 'todo' | 'failed' | 'returned' | 'skipped';

interface Step {
  readonly key: string;
  readonly name: string;
  readonly tone: Tone;
  readonly caption: string;
  readonly showOnMobile?: boolean;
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
      caption: join([
        document.initiator?.nickname,
        formatTime(run.startedAt).text,
      ]),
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
        showOnMobile: true,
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
        ? join([
            t('center.flow.personStatus', {
              name:
                history?.signerName(acted) ??
                acted.assignee?.nickname ??
                t('center.flow.system'),
              status: label('taskStatus', acted.status),
            }),
            formatTime(acted.actedAt).text,
          ])
        : '',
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
    caption: final
      ? join([
          t(`center.status.${document.status}`),
          formatTime(run.endedAt).text,
        ])
      : '',
  });
  return (
    <ol
      className='flex items-center overflow-x-auto rounded-xl border bg-card px-4 py-3 md:px-5'
      aria-label={t('center.steps.label')}
      data-slot='approval-steps'
    >
      {steps.map((step, index) => (
        <li
          key={step.key}
          className={cn(
            'flex items-center',
            step.showOnMobile && 'min-w-max',
            index > 0 && 'flex-1',
          )}
          data-step={step.key}
          data-tone={step.tone}
        >
          {index > 0 ? (
            <span
              aria-hidden
              className={cn(
                'mx-3 h-0.5 min-w-6 flex-1 rounded-full bg-border',
                step.tone !== 'todo' &&
                  step.tone !== 'skipped' &&
                  'bg-(--status-success)',
              )}
            />
          ) : null}
          <div className='flex shrink-0 items-center gap-2'>
            <StepDot tone={step.tone} index={index} />
            <div className='leading-tight'>
              <div
                className={cn(
                  'text-sm font-medium whitespace-nowrap',
                  (step.tone === 'todo' || step.tone === 'skipped') &&
                    'font-normal text-muted-foreground',
                )}
              >
                {step.name}
              </div>
              {step.caption ? (
                <div
                  className={cn(
                    'text-xs text-muted-foreground',
                    step.showOnMobile
                      ? 'max-w-44 break-words md:max-w-none'
                      : 'hidden whitespace-nowrap md:block',
                  )}
                >
                  {step.caption}
                </div>
              ) : null}
            </div>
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
        (tone === 'todo' || tone === 'skipped') &&
          'border-border text-muted-foreground',
      )}
    >
      {content}
    </span>
  );
}
