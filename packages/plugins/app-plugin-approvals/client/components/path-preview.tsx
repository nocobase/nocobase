import { useValueLabel } from '../extensions/history.js';
import { firstAnswer, useApprovalSlots } from '../extensions/slots.js';
import type { ReactElement } from 'react';

import { Skeleton } from '#components/ui/skeleton';
import { useApprovalFlowsTranslation } from '#lib/i18n';
import type { ApprovalPathStepView } from '../../shared/views.js';
import { groupPath } from '../lib/container-steps.js';
import { StepRail, type Step } from './flow-steps.js';
import { People } from './person-name.js';

/** The expected path of a document being filled in (ui.md 4.2). */
export function PathPreview({
  steps,
  loading,
  failed,
  filling = false,
}: {
  steps: readonly ApprovalPathStepView[] | undefined;
  loading: boolean;
  failed: boolean;
  /** Beside the form being filled in: that is the first step, and the card's header counts them. */
  filling?: boolean;
}): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  const slots = useApprovalSlots();
  const valueLabel = useValueLabel();
  // How the step decides, after its type, as the plugin and every extension word it.
  function describe(step: ApprovalPathStepView): string {
    const own =
      step.policy && step.assignees.length > 1
        ? t(
            'center.mode.' +
              (step.policy.settings['order'] === 'sequential'
                ? 'seq'
                : step.policy.name),
          )
        : undefined;
    const extra = firstAnswer(slots.policyLabels, step);
    return [
      slots.nodeTypes.find((item) => item.type === step.type)?.name ??
        (['approve', 'handle', 'cc'].includes(step.type)
          ? t(`center.nodeType.${step.type}`)
          : step.type),
      extra ?? own,
    ]
      .filter(Boolean)
      .join(t('center.people.separator'));
  }
  if (!steps)
    return loading ? (
      <div className='space-y-2'>
        <Skeleton className='h-10' />
        <Skeleton className='h-10' />
      </div>
    ) : (
      <p className='text-sm text-muted-foreground'>
        {failed ? t('center.path.failed') : t('center.path.empty')}
      </p>
    );
  const groups = groupPath(steps);
  // A container is counted by the steps inside it, with those its conditions leave out.
  const left = steps.reduce(
    (sum, step) => sum + (step.skippedChildren ?? 0),
    0,
  );
  const counted = groups.flatMap(({ item, children }) =>
    children.length || item.skippedChildren ? children : [item],
  );
  const skipped = left + counted.filter((step) => step.auto).length;
  const stepOf = (step: ApprovalPathStepView): Step => ({
    key: step.nodeKey,
    name: step.name,
    kind: describe(step),
    tone: step.auto ? 'skipped' : 'planned',
    caption: (
      <>
        {step.description ??
          slots.nodeTypes.find((item) => item.type === step.type)
            ?.description ??
          (step.deferred ? (
            t('center.path.deferred')
          ) : step.assignees.length ? (
            <People people={step.assignees} />
          ) : step.empty === 'admin' ? (
            t('center.path.toAdmin')
          ) : step.empty === 'autoApprove' ? (
            t('center.path.autoApprove')
          ) : (
            t('center.path.later')
          ))}
        {step.auto ? <div>{valueLabel('auto', step.auto)}</div> : null}
      </>
    ),
  });
  return (
    <div className='space-y-3'>
      {failed ? (
        <p className='text-xs text-destructive'>{t('center.path.stale')}</p>
      ) : null}
      <StepRail
        label={t('center.path.title')}
        steps={[
          ...(filling
            ? [
                {
                  key: '__start',
                  name: t('center.steps.submit'),
                  tone: 'active' as const,
                  caption: t('center.path.filling'),
                },
              ]
            : []),
          ...groups.map(({ item, children }) => ({
            ...stepOf(item),
            ...(children.length ? { children: children.map(stepOf) } : {}),
          })),
        ]}
      />
      {filling ? null : (
        <p className='text-xs text-muted-foreground'>
          {t('center.path.total', { count: counted.length + left, skipped })}
        </p>
      )}
    </div>
  );
}
