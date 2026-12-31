/**
 * The Configuration tab: the jobs backend the tasks run on and whether it is ready for several instances, the health
 * of its queues, how long run history is kept (saved to the application's configuration with
 * `PATCH /api/scheduler/config` where the deployment allows it), and the safe defaults the page follows.
 */
import { errorToastOptions, useToaster } from '@nocobase/app-client';
import { useState, type ReactElement } from 'react';

import { StatusBadge } from '../../components/status-badge.js';
import { Button } from '../../components/ui/button.js';
import { Input } from '../../components/ui/input.js';
import {
  errorReason,
  useSchedulerApi,
  type SchedulerJobsView,
  type SchedulerSettingView,
  type SchedulerSettingsView,
} from '../../lib/api.js';
import { errorText } from '../../lib/error-text.js';
import { useSchedulerTranslation } from '../../lib/i18n.js';
import { SETTING_LIMITS } from '../../../shared/types.js';
import { Card, Code, Facts, Rich } from './parts.js';

const REDIS_SNIPPET = `jobs:
  default: redis
  backends:
    redis:
      adapter: redis
      connection: { host: redis.internal, port: 6379, db: 0 }`;

const RETENTION_CHOICES = [30, 90, 180, 365] as const;

export function ConfigTab({
  jobs,
  canManage,
  onSaved,
}: {
  readonly jobs: SchedulerJobsView;
  readonly canManage: boolean;
  readonly onSaved: () => void;
}): ReactElement {
  return (
    <div className='space-y-4'>
      <BackendCard jobs={jobs} />
      <QueueCard jobs={jobs} />
      <RetentionCard
        settings={jobs.settings}
        canManage={canManage}
        onSaved={onSaved}
      />
      <SafetyCard autoPrune={jobs.settings.autoPrune} />
    </div>
  );
}

function BackendCard({
  jobs,
}: {
  readonly jobs: SchedulerJobsView;
}): ReactElement {
  const { t } = useSchedulerTranslation();
  const memory = !jobs.multiInstance;
  return (
    <Card
      title={t('config.backend.title')}
      aside={
        memory ? (
          <StatusBadge tone='warning' dot>
            {t('config.backend.single')}
          </StatusBadge>
        ) : jobs.backendStatus === 'reachable' ? (
          <StatusBadge tone='success' dot>
            {t('config.backend.reachable')}
          </StatusBadge>
        ) : jobs.backendStatus === 'unverified' ? (
          <StatusBadge tone='muted' dot>
            {t('config.backend.unverified')}
          </StatusBadge>
        ) : (
          <StatusBadge tone='danger' dot>
            {t('config.backend.unreachable')}
          </StatusBadge>
        )
      }
    >
      <Facts
        items={[
          {
            key: 'configuration',
            label: t('config.backend.configuration'),
            value:
              jobs.configuration === null
                ? t('config.backend.builtIn')
                : `${jobs.configuration} (${jobs.selectedBy})`,
            mono: true,
          },
          {
            key: 'adapter',
            label: t('config.backend.adapter'),
            value: jobs.adapter,
            mono: true,
          },
          {
            key: 'multi',
            label: t('config.backend.multiInstance'),
            value: t(
              memory
                ? 'config.backend.unsupported'
                : 'config.backend.supported',
            ),
          },
          memory
            ? {
                key: 'state',
                label: t('config.backend.stateDirectory'),
                value: jobs.persistencePath ?? t('page.none'),
                mono: true,
              }
            : {
                key: 'connection',
                label: t('config.backend.connection'),
                value: jobs.connection ?? t('page.none'),
                mono: true,
              },
          ...(jobs.namespace
            ? [
                {
                  key: 'namespace',
                  label: t('config.backend.namespace'),
                  value: jobs.namespace,
                  mono: true,
                },
              ]
            : []),
          {
            key: 'concurrency',
            label: t('config.backend.concurrency'),
            value: `concurrency: ${jobs.concurrency} · attempts: ${jobs.attempts}`,
            mono: true,
          },
        ]}
      />
      {memory ? (
        <div className='mt-4 rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-sm'>
          <p>
            <Rich text={t('config.backend.memoryNote')} />
          </p>
          <pre className='mt-2 overflow-x-auto rounded-md border bg-background p-3 font-mono text-xs'>
            {REDIS_SNIPPET}
          </pre>
        </div>
      ) : (
        <p className='mt-4 rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-3 text-sm'>
          {t('config.backend.clusterNote')}
        </p>
      )}
    </Card>
  );
}

const COUNT_KEYS = ['waiting', 'active', 'delayed', 'failed'] as const;

function QueueCard({
  jobs,
}: {
  readonly jobs: SchedulerJobsView;
}): ReactElement {
  const { t } = useSchedulerTranslation();
  return (
    <Card title={t('config.queues.title')}>
      {jobs.queueStatus === 'unreachable' ? (
        <p className='text-sm text-destructive'>
          {t('config.queues.unreachable')}
        </p>
      ) : jobs.queues.length === 0 ? (
        <p className='text-sm text-muted-foreground'>
          {t('config.queues.empty')}
        </p>
      ) : (
        <ul className='divide-y'>
          {jobs.queues.map((queue) => (
            <li
              key={`${queue.scope}:${queue.backend}`}
              className='flex flex-wrap items-center justify-between gap-2 py-2'
            >
              <span className='min-w-0 font-mono text-xs [overflow-wrap:anywhere]'>
                {queue.scope}{' '}
                <span className='text-muted-foreground'>· {queue.backend}</span>
              </span>
              {queue.counts ? (
                <span className='flex flex-wrap gap-1.5'>
                  {COUNT_KEYS.filter(
                    (key) => queue.counts?.[key] !== undefined,
                  ).map((key) => (
                    <StatusBadge
                      key={key}
                      tone={
                        key === 'failed' && (queue.counts?.[key] ?? 0) > 0
                          ? 'danger'
                          : 'muted'
                      }
                    >
                      {t(`config.queues.${key}`, {
                        count: queue.counts?.[key] ?? 0,
                      })}
                    </StatusBadge>
                  ))}
                </span>
              ) : (
                <span className='text-xs text-muted-foreground'>
                  {t('config.queues.noCounts')}
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

/** Where a setting comes from, in words. */
function useSourceLabel(): (setting: SchedulerSettingView) => string {
  const { t } = useSchedulerTranslation();
  return (setting) =>
    setting.source === 'environment' && setting.env
      ? t('config.sources.environmentNamed', { env: setting.env })
      : t(`config.sources.${setting.source}`);
}

function RetentionCard({
  settings,
  canManage,
  onSaved,
}: {
  readonly settings: SchedulerSettingsView;
  readonly canManage: boolean;
  readonly onSaved: () => void;
}): ReactElement {
  const { t } = useSchedulerTranslation();
  const sourceOf = useSourceLabel();
  const api = useSchedulerApi();
  const toaster = useToaster();
  const retention = settings.retentionDays;
  const max = settings.maxOccurrencesPerSchedule;
  const [days, setDays] = useState(String(retention.value));
  const [limit, setLimit] = useState(String(max.value));
  // A value that changed on the server, after a refresh or a save that met a newer configuration, replaces what its field
  // holds, so an earlier value is never saved over it. An edit stays while its own setting did not change.
  const [shown, setShown] = useState({
    days: retention.value,
    limit: max.value,
  });
  if (shown.days !== retention.value || shown.limit !== max.value) {
    setShown({ days: retention.value, limit: max.value });
    if (shown.days !== retention.value) setDays(String(retention.value));
    if (shown.limit !== max.value) setLimit(String(max.value));
  }
  const [busy, setBusy] = useState(false);
  const editable = (setting: SchedulerSettingView) =>
    canManage && setting.editable && settings.revision !== undefined;
  const daysValue = Number(days);
  const limitValue = Number(limit);
  const daysValid =
    Number.isInteger(daysValue) &&
    daysValue >= SETTING_LIMITS.retentionDays.min &&
    daysValue <= SETTING_LIMITS.retentionDays.max;
  const limitValid =
    Number.isInteger(limitValue) &&
    limitValue >= SETTING_LIMITS.maxOccurrencesPerSchedule.min &&
    limitValue <= SETTING_LIMITS.maxOccurrencesPerSchedule.max;
  const changed =
    (editable(retention) && daysValue !== retention.value) ||
    (editable(max) && limitValue !== max.value);
  const save = async (
    body: Omit<Parameters<typeof api.updateConfig>[0], 'revision'>,
    done: string,
  ) => {
    if (settings.revision === undefined) return;
    setBusy(true);
    try {
      const change = await api.updateConfig({
        revision: settings.revision,
        ...body,
      });
      setDays(String(change.settings.retentionDays.value));
      setLimit(String(change.settings.maxOccurrencesPerSchedule.value));
      void toaster.show({
        type: change.takesEffect === 'shadowed' ? 'warning' : 'success',
        title: done,
        ...(change.takesEffect === 'shadowed'
          ? { description: t('config.retention.shadowed') }
          : {}),
      });
      onSaved();
    } catch (error) {
      const description = errorText(t, error);
      void toaster.show({
        type: 'error',
        ...errorToastOptions(error),
        title: t('config.retention.saveFailed'),
        ...(description ? { description } : {}),
      });
      if (errorReason(error) === 'CONFIG_REVISION_CONFLICT') onSaved();
    } finally {
      setBusy(false);
    }
  };
  const readonlyText = (setting: SchedulerSettingView) =>
    !canManage
      ? t('config.readonly.permission')
      : t(`config.readonly.${setting.readonlyReason ?? 'notWritable'}`, {
          defaultValue: t('config.readonly.notWritable'),
        });
  const stored = retention.stored || max.stored;
  return (
    <Card
      title={t('config.retention.title')}
      aside={
        <StatusBadge tone='muted'>
          {t('config.retention.source', { source: sourceOf(retention) })}
        </StatusBadge>
      }
    >
      <p className='mb-3 text-sm text-muted-foreground'>
        <Rich text={t('config.retention.description')} />
      </p>
      {editable(retention) ? (
        <div className='flex flex-wrap items-center gap-2'>
          {RETENTION_CHOICES.map((choice) => (
            <Button
              key={choice}
              size='sm'
              variant={daysValue === choice ? 'default' : 'outline'}
              aria-pressed={daysValue === choice}
              onClick={() => setDays(String(choice))}
            >
              {t('config.retention.days', { count: choice })}
            </Button>
          ))}
          <label className='flex items-center gap-2 text-sm'>
            <span className='text-muted-foreground'>
              {t('config.retention.custom')}
            </span>
            <Input
              type='number'
              inputMode='numeric'
              min={SETTING_LIMITS.retentionDays.min}
              max={SETTING_LIMITS.retentionDays.max}
              className='w-24'
              aria-invalid={!daysValid}
              value={days}
              onChange={(event) => setDays(event.target.value)}
            />
          </label>
        </div>
      ) : (
        <ReadonlySetting
          label={t('config.retention.label')}
          value={t('config.retention.days', { count: Number(retention.value) })}
          reason={readonlyText(retention)}
        />
      )}
      <div className='mt-3 border-t pt-3'>
        {editable(max) ? (
          <label className='flex flex-wrap items-center gap-2 text-sm'>
            <span>{t('config.retention.maxLabel')}</span>
            <Input
              type='number'
              inputMode='numeric'
              min={SETTING_LIMITS.maxOccurrencesPerSchedule.min}
              max={SETTING_LIMITS.maxOccurrencesPerSchedule.max}
              className='w-28'
              aria-invalid={!limitValid}
              value={limit}
              onChange={(event) => setLimit(event.target.value)}
            />
            <span className='text-xs text-muted-foreground'>
              {t('config.retention.maxHint')}
            </span>
          </label>
        ) : (
          <ReadonlySetting
            label={t('config.retention.maxLabel')}
            value={String(max.value)}
            reason={readonlyText(max)}
          />
        )}
      </div>
      {!daysValid || !limitValid ? (
        <p role='alert' className='mt-2 text-sm text-destructive'>
          {t('config.retention.invalid')}
        </p>
      ) : null}
      {editable(retention) || editable(max) ? (
        <div className='mt-3 flex flex-wrap items-center gap-2'>
          <Button
            disabled={busy || !changed || !daysValid || !limitValid}
            onClick={() =>
              void save(
                {
                  ...(editable(retention) && daysValue !== retention.value
                    ? { retentionDays: daysValue }
                    : {}),
                  ...(editable(max) && limitValue !== max.value
                    ? { maxOccurrencesPerSchedule: limitValue }
                    : {}),
                },
                t('config.retention.saved'),
              )
            }
          >
            {t('config.retention.save')}
          </Button>
          {stored ? (
            <Button
              variant='ghost'
              disabled={busy}
              onClick={() =>
                void save({ restore: true }, t('config.retention.restored'))
              }
            >
              {t('config.retention.restore')}
            </Button>
          ) : null}
        </div>
      ) : null}
    </Card>
  );
}

function ReadonlySetting({
  label,
  value,
  reason,
}: {
  readonly label: string;
  readonly value: string;
  readonly reason: string;
}): ReactElement {
  return (
    <div className='text-sm'>
      <div className='flex flex-wrap items-baseline gap-2'>
        <span className='text-muted-foreground'>{label}</span>
        <span className='font-medium tabular-nums'>{value}</span>
      </div>
      <p className='mt-1 text-xs text-muted-foreground'>{reason}</p>
    </div>
  );
}

function SafetyCard({
  autoPrune,
}: {
  readonly autoPrune: SchedulerSettingView;
}): ReactElement {
  const { t } = useSchedulerTranslation();
  const sourceOf = useSourceLabel();
  return (
    <Card title={t('config.safety.title')}>
      <ul className='space-y-1.5 text-sm text-muted-foreground'>
        <li>
          <Rich text={t('config.safety.declare')} />
        </li>
        <li>
          <Rich text={t('config.safety.readOnly')} />
        </li>
        <li>
          <Rich text={t('config.safety.sync')} />
        </li>
        <li>
          <Rich text={t('config.safety.idempotent')} />
        </li>
      </ul>
      <p className='mt-3 text-xs text-muted-foreground'>
        <Code>scheduler.autoPrune</Code>{' '}
        {t('config.safety.autoPrune', {
          value: t(autoPrune.value ? 'config.safety.on' : 'config.safety.off'),
          source: sourceOf(autoPrune),
        })}
      </p>
    </Card>
  );
}
