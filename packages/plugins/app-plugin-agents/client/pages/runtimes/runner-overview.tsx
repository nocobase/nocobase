/**
 * A runtime's overview tab: whether it is paused, then a list of what it is (name, purpose, owner, concurrency, last
 * heartbeat, when it connected) and what its machine limits (the work it accepts, the variables it provides, build
 * jobs). Name, purpose, concurrency and build jobs are part of the sheet's draft and saved with its footer's button; the
 * machine's own limits only show.
 */
import { useTranslation } from '@nocobase/i18n/client';
import { PauseIcon, WifiOffIcon } from 'lucide-react';
import type { ReactElement, ReactNode } from 'react';

import {
  jobKindsOf,
  RUNNER_TRUST,
  type RunnerSummary,
} from '../../../shared/runners.js';
import { AgTag } from '../../components/ag-tag.js';
import { Input } from '../../components/ui/input.js';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../components/ui/select.js';
import { Separator } from '../../components/ui/separator.js';
import { Switch } from '../../components/ui/switch.js';
import { useFormatters } from '../../lib/format.js';
import { activeOf } from './model.js';
import type { RunnerDraft, RunnerDraftErrors } from './runner-draft.js';
import { POLICY_FIELDS, policyRule } from './runner-policy.js';

function Row({
  label,
  htmlFor,
  children,
}: {
  readonly label: string;
  readonly htmlFor?: string;
  readonly children: ReactNode;
}): ReactElement {
  return (
    <div className='grid gap-1 sm:grid-cols-[8.5rem_minmax(0,1fr)] sm:items-center sm:gap-4'>
      <dt className='text-sm text-muted-foreground'>
        {htmlFor ? <label htmlFor={htmlFor}>{label}</label> : label}
      </dt>
      <dd className='min-w-0 text-sm'>{children}</dd>
    </div>
  );
}

export function RunnerOverview({
  runner,
  draft,
  errors,
  editable,
  onChange,
}: {
  readonly runner: RunnerSummary;
  readonly draft: RunnerDraft;
  readonly errors: RunnerDraftErrors;
  readonly editable: boolean;
  readonly onChange: (draft: RunnerDraft) => void;
}): ReactElement {
  const { t } = useTranslation();
  const format = useFormatters();
  const active = activeOf(runner);
  const jobKinds = jobKindsOf(runner);
  const purposeOf = (trust: string) =>
    trust === 'team'
      ? t('runtimesPage.sheet.purposeTeam')
      : t('runtimesPage.sheet.purposePersonal');
  const trustItems = RUNNER_TRUST.map((value) => ({
    value,
    label: purposeOf(value),
  }));
  return (
    <div className='space-y-5'>
      {runner.paused && runner.status !== 'revoked' ? (
        <div
          role='status'
          data-testid='runner-paused-banner'
          className='flex gap-3 rounded-lg border p-3'
        >
          <PauseIcon aria-hidden='true' className='mt-0.5 size-4 shrink-0' />
          <div className='min-w-0'>
            <p className='text-sm font-medium'>
              {t('runtimesPage.pause.banner')}
            </p>
            <p className='text-xs text-muted-foreground'>
              {active > 0
                ? t('runtimesPage.pause.bannerHint', { count: active })
                : t('runtimesPage.pause.bannerIdle')}
            </p>
          </div>
        </div>
      ) : null}
      {runner.status === 'offline' ? (
        <div
          role='status'
          data-testid='runner-offline-banner'
          className='flex gap-3 rounded-lg border border-amber-300 bg-amber-50 p-3 text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200'
        >
          <WifiOffIcon aria-hidden='true' className='mt-0.5 size-4 shrink-0' />
          <div className='min-w-0'>
            <p className='text-sm font-medium'>
              {t('runtimesPage.sheet.offlineTitle', {
                time: format.relative(runner.lastSeenAt),
              })}
            </p>
            <p className='text-xs text-amber-800 dark:text-amber-300'>
              {t('runtimesPage.sheet.offlineLastSeen', {
                time: format.dateTime(runner.lastSeenAt),
              })}{' '}
              {t('runtimesPage.sheet.offlineRun')}{' '}
              <code className='rounded bg-background/60 px-1 font-mono'>
                nocobase-runner status
              </code>{' '}
              {t('runtimesPage.sheet.offlineHint')}
            </p>
          </div>
        </div>
      ) : null}
      <dl className='space-y-3'>
        <Row label={t('runtimesPage.sheet.name')} htmlFor='ag-runner-name'>
          {editable ? (
            <>
              <Input
                id='ag-runner-name'
                value={draft.name}
                maxLength={200}
                className='max-w-xs'
                aria-invalid={errors.name ? true : undefined}
                onChange={(event) =>
                  onChange({ ...draft, name: event.target.value })
                }
              />
              {errors.name ? (
                <p className='mt-1 text-xs text-destructive' role='alert'>
                  {t('runtimes.edit.nameRequired')}
                </p>
              ) : null}
            </>
          ) : (
            runner.name
          )}
        </Row>
        <Row label={t('runtimesPage.sheet.purpose')} htmlFor='ag-runner-trust'>
          {editable && runner.canChangeTrust ? (
            <Select
              items={trustItems}
              value={draft.trust}
              onValueChange={(next: string | null) => {
                const trust = RUNNER_TRUST.find((value) => value === next);
                if (trust) onChange({ ...draft, trust });
              }}
            >
              <SelectTrigger
                id='ag-runner-trust'
                className='w-full max-w-sm'
                aria-label={t('runtimesPage.sheet.purpose')}
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {trustItems.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : (
            purposeOf(runner.trust)
          )}
        </Row>
        <Row label={t('runtimesPage.sheet.owner')}>
          {runner.ownerName ? (
            <span className='inline-flex items-center gap-2'>
              <span
                aria-hidden='true'
                className='inline-flex size-5 items-center justify-center rounded-full bg-muted text-[10px]'
              >
                {runner.ownerName.slice(0, 1)}
              </span>
              {runner.ownerName}
            </span>
          ) : (
            <span className='text-muted-foreground'>
              {t('runtimesPage.sheet.noOwner')}
            </span>
          )}
        </Row>
        <Row label={t('runtimesPage.sheet.slots')} htmlFor='ag-runner-slots'>
          <div className='flex flex-wrap items-center gap-2'>
            {editable ? (
              <Input
                id='ag-runner-slots'
                inputMode='numeric'
                className='w-16'
                value={draft.slots}
                aria-invalid={errors.slots ? true : undefined}
                onChange={(event) =>
                  onChange({ ...draft, slots: event.target.value })
                }
              />
            ) : (
              <span className='tabular-nums'>{runner.slots}</span>
            )}
            <span className='text-xs text-muted-foreground'>
              {t('runtimesPage.sheet.slotsNow', { count: active })}
            </span>
          </div>
          {errors.slots ? (
            <p className='mt-1 text-xs text-destructive' role='alert'>
              {t('runtimes.edit.slotsInvalid')}
            </p>
          ) : null}
        </Row>
        <Row label={t('runtimesPage.sheet.heartbeat')}>
          <span title={format.dateTime(runner.lastSeenAt)}>
            {format.relative(runner.lastSeenAt)}
          </span>
        </Row>
        <Row label={t('runtimesPage.sheet.connected')}>
          {runner.ownerName
            ? t('runtimesPage.sheet.connectedBy', {
                date: format.dateTime(runner.createdAt),
                name: runner.ownerName,
              })
            : format.dateTime(runner.createdAt)}
        </Row>
      </dl>
      <Separator />
      <section aria-labelledby='ag-runner-local' className='space-y-3'>
        <h3
          id='ag-runner-local'
          className='text-xs font-medium text-muted-foreground'
        >
          {t('runtimesPage.sheet.local')}
        </h3>
        <dl className='space-y-3'>
          <Row label={t('runtimesPage.sheet.accepts')}>
            <PolicySummary runner={runner} />
          </Row>
          <Row label={t('runtimesPage.sheet.variables')}>
            <VariablesView runner={runner} />
          </Row>
          {runner.offersJobs ? (
            <Row label={t('runtimesPage.sheet.jobs')} htmlFor='ag-runner-jobs'>
              <div className='flex items-center gap-2'>
                <Switch
                  id='ag-runner-jobs'
                  checked={draft.acceptJobs}
                  disabled={
                    !editable || (jobKinds.length === 0 && !runner.acceptJobs)
                  }
                  onCheckedChange={(acceptJobs) =>
                    onChange({ ...draft, acceptJobs })
                  }
                />
                <span
                  className='text-xs text-muted-foreground'
                  title={
                    jobKinds.length > 0
                      ? t('runtimes.jobs.hint', { kinds: jobKinds.join(', ') })
                      : undefined
                  }
                >
                  {jobKinds.length > 0
                    ? t('runtimesPage.sheet.jobsHint')
                    : t('runtimes.jobs.unsupported')}
                </span>
              </div>
            </Row>
          ) : null}
        </dl>
        <p className='text-xs text-muted-foreground'>
          {t('runtimesPage.sheet.localNote')}
        </p>
      </section>
    </div>
  );
}

/** What its owner's local policy lets in, field by field; "any" for a runner without one. */
function PolicySummary({
  runner,
}: {
  readonly runner: RunnerSummary;
}): ReactElement {
  const { t } = useTranslation();
  const { policy } = runner;
  if (!policy)
    return <span data-testid='runner-policy'>{t('runtimes.policy.none')}</span>;
  return (
    <span
      className='flex flex-wrap items-center gap-x-3 gap-y-1'
      data-testid='runner-policy'
    >
      {POLICY_FIELDS.map((field) => {
        const rule = policyRule(policy, field);
        return (
          <span
            key={field}
            className='inline-flex flex-wrap items-center gap-1'
          >
            <span className='text-muted-foreground'>
              {t(`runtimes.policy.${field}`)}
            </span>
            {rule.kind === 'only' ? (
              rule.patterns.map((pattern) => (
                <AgTag key={pattern} tone='grey' className='font-mono'>
                  {pattern}
                </AgTag>
              ))
            ) : (
              <span
                className={
                  rule.kind === 'nothing' ? 'text-destructive' : undefined
                }
              >
                {t(`runtimes.policy.${rule.kind}`)}
              </span>
            )}
          </span>
        );
      })}
    </span>
  );
}

/** The names of the variables the runner provides to runs that take them from it, as it reported them. */
function VariablesView({
  runner,
}: {
  readonly runner: RunnerSummary;
}): ReactElement {
  const { t } = useTranslation();
  const names = runner.variables;
  if (!names || names.length === 0)
    return (
      <span className='text-muted-foreground'>
        {names ? t('runtimes.variables.none') : t('runtimes.variables.unknown')}
      </span>
    );
  return (
    <span className='flex flex-wrap gap-1' data-runner-variables>
      {names.map((name) => (
        <AgTag
          key={name}
          tone='grey'
          className='border bg-background font-mono text-foreground'
        >
          {name}
        </AgTag>
      ))}
    </span>
  );
}
