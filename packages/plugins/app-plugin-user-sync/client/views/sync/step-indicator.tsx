import { useTranslation } from '@nocobase/i18n/client';
import { cn } from 'cn';
import { CheckIcon } from 'lucide-react';
import type { ReactElement } from 'react';

import { USER_SYNC_NAMESPACE } from '../../namespace.js';

/** The steps of a sync, drawn like the wizard of the UI reference. */
export function StepIndicator({
  steps,
  current,
}: {
  readonly steps: readonly string[];
  /** The number of steps when all are done. */
  readonly current: number;
}): ReactElement {
  const { t } = useTranslation(USER_SYNC_NAMESPACE);
  const shown = Math.min(current, steps.length - 1);
  return (
    <nav aria-label={t('step.label')}>
      <div className='flex flex-col gap-2 sm:hidden'>
        <p className='text-sm'>
          {t('step.of', { step: shown + 1, total: steps.length })}
          <span className='text-muted-foreground'> · {steps[shown]}</span>
        </p>
        <div className='flex gap-1' aria-hidden='true'>
          {steps.map((step, index) => (
            <span
              key={step}
              className={cn(
                'h-1.5 flex-1 rounded-full',
                index <= current ? 'bg-primary' : 'bg-muted',
              )}
            />
          ))}
        </div>
      </div>
      <ol className='hidden gap-4 sm:flex'>
        {steps.map((step, index) => (
          <li
            key={step}
            aria-current={index === current ? 'step' : undefined}
            className='flex min-w-0 flex-1 items-center gap-2'
          >
            <span
              className={cn(
                'flex size-7 shrink-0 items-center justify-center rounded-full border text-sm tabular-nums',
                index < current && 'border-primary text-primary',
                index === current &&
                  'border-primary font-medium text-primary ring-2 ring-ring/30',
                index > current && 'text-muted-foreground',
              )}
            >
              {index < current ? (
                <CheckIcon
                  role='img'
                  className='size-4'
                  aria-label={t('step.completed')}
                />
              ) : (
                index + 1
              )}
            </span>
            <span
              className={cn(
                'min-w-0 text-sm',
                index === current ? 'font-medium' : 'text-muted-foreground',
              )}
            >
              {step}
            </span>
          </li>
        ))}
      </ol>
    </nav>
  );
}
