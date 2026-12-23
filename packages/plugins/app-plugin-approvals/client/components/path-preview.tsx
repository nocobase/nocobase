import { useValueLabel } from '../extensions/history.js';
import { firstAnswer, useApprovalSlots } from '../extensions/slots.js';
import type { ReactElement } from 'react';

import { Skeleton } from '#components/ui/skeleton';
import { useApprovalFlowsTranslation } from '#lib/i18n';
import type { ApprovalPathStepView } from '../../shared/views.js';
import { People } from './person-name.js';

/** The expected path of a document being filled in (ui.md 4.2). */
export function PathPreview({
  steps,
  loading,
  failed,
}: {
  steps: readonly ApprovalPathStepView[] | undefined;
  loading: boolean;
  failed: boolean;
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
  const skipped = steps.filter((step) => step.auto).length;
  return (
    <div className='space-y-3'>
      {failed ? (
        <p className='text-xs text-destructive'>{t('center.path.stale')}</p>
      ) : null}
      <ol className='space-y-3'>
        {steps.map((step) => (
          <li
            key={step.nodeKey}
            className={step.auto ? 'flex gap-3 opacity-60' : 'flex gap-3'}
          >
            <span
              aria-hidden
              className='mt-1.5 size-2 shrink-0 rounded-full bg-primary'
            />
            <div className='min-w-0 space-y-0.5 text-sm'>
              <div className='font-medium'>
                {step.name}
                <span className='ml-2 text-xs font-normal text-muted-foreground'>
                  {describe(step)}
                </span>
              </div>
              <div className='text-muted-foreground'>
                {step.description ??
                  slots.nodeTypes.find((item) => item.type === step.type)
                    ?.description ??
                  (step.deferred ? (
                    t('center.path.deferred', {
                      defaultValue: 'Determined when this step starts',
                    })
                  ) : step.assignees.length ? (
                    <People people={step.assignees} />
                  ) : step.empty === 'admin' ? (
                    t('center.path.toAdmin')
                  ) : step.empty === 'autoApprove' ? (
                    t('center.path.autoApprove')
                  ) : (
                    t('center.path.later')
                  ))}
              </div>
              {step.auto ? (
                <div className='text-xs text-muted-foreground'>
                  {valueLabel('auto', step.auto)}
                </div>
              ) : null}
            </div>
          </li>
        ))}
      </ol>
      <p className='text-xs text-muted-foreground'>
        {t('center.path.total', { count: steps.length, skipped })}
      </p>
    </div>
  );
}
