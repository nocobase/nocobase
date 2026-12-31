import { cn } from 'cn';
import { Check, Minus, X } from 'lucide-react';
import type { ReactElement, ReactNode } from 'react';

import { CodeText } from '../../components/code-text.js';
import type { CheckResult } from './data.js';
import { problemsText, type Translate } from './disk-text.js';

/** What a check found, step by step. */
export function CheckSteps({
  result,
  messages = {},
  className,
  t,
  locale,
}: {
  readonly result: CheckResult;
  /** What the disk's driver says about its problems, by code. */
  readonly messages?: Readonly<Record<string, string>>;
  readonly className?: string;
  readonly t: Translate;
  readonly locale: string;
}): ReactElement {
  const write = result.steps.find((step) => step.step === 'write');
  // A refused write stored nothing, while one that timed out may still have landed.
  const mayRemain =
    write?.status === 'passed' || write?.errorName === 'TimeoutError';
  return (
    <ol className={cn('grid gap-x-6 gap-y-3', className)}>
      {result.steps.map((step) => (
        <li key={step.step} className='flex min-w-0 items-start gap-2'>
          <StepIcon status={step.status} t={t} />
          <div className='min-w-0'>
            <div>{t(`storage.check.steps.${step.step}`)}</div>
            <div
              className={`text-xs wrap-anywhere ${step.status === 'failed' ? 'text-destructive' : 'text-muted-foreground'}`}
            >
              {stepDetail(step, mayRemain, messages, t, locale)}
            </div>
          </div>
        </li>
      ))}
    </ol>
  );
}

function StepIcon({
  status,
  t,
}: {
  readonly status: CheckResult['steps'][number]['status'];
  readonly t: Translate;
}): ReactElement {
  const base =
    'mt-0.5 grid size-5 shrink-0 place-items-center rounded-full text-xs';
  const label = t(`storage.check.stepStatus.${status}`);
  if (status === 'passed')
    return (
      <span
        role='img'
        aria-label={label}
        className={`${base} bg-(--status-success-background) text-(--status-success)`}
      >
        <Check className='size-3' aria-hidden='true' />
      </span>
    );
  if (status === 'failed')
    return (
      <span
        role='img'
        aria-label={label}
        className={`${base} bg-destructive/10 text-destructive`}
      >
        <X className='size-3' aria-hidden='true' />
      </span>
    );
  return (
    <span
      role='img'
      aria-label={label}
      className={`${base} bg-muted text-muted-foreground`}
    >
      <Minus className='size-3' aria-hidden='true' />
    </span>
  );
}

function stepDetail(
  step: CheckResult['steps'][number],
  mayRemain: boolean,
  messages: Readonly<Record<string, string>>,
  t: Translate,
  locale: string,
): ReactNode {
  if (step.status === 'failed') {
    const reason = step.reason ?? 'unknown';
    const detail =
      reason === 'CONFIG_INCOMPLETE'
        ? problemsText(step.detail?.split(',') ?? [], messages, t, locale)
        : undefined;
    const text = t(`storage.check.reasons.${reason}`, {
      detail,
      defaultValue: t('storage.check.reasons.unknown'),
    });
    const summary = step.errorName ? `${text} (${step.errorName})` : text;
    // A failed delete leaves the temporary file behind; its key lets the operator remove it by hand.
    if (reason === 'DELETE_FAILED' && step.detail && mayRemain)
      return (
        <>
          {summary}
          <br />
          <CodeText
            text={t('storage.check.leftBehind', { key: `\`${step.detail}\`` })}
          />
        </>
      );
    return summary;
  }
  if (step.status === 'skipped') return t('storage.check.details.skipped');
  switch (step.step) {
    case 'write':
      return step.detail ?? '';
    case 'read':
      return t('storage.check.details.bytes', { bytes: step.detail });
    case 'url':
      return t(`storage.check.details.${step.detail ?? 'APPLICATION'}`);
    case 'existing':
      return t('storage.check.details.existing');
    default:
      return t('storage.check.details.deleted');
  }
}
