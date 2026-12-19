/**
 * What an administrator can do with a task: pause or resume it, run it now, retry a failed run. Every task is
 * read-only by default; a control appears only when the task's code allows it (`pausable`, `manualTrigger`) and the
 * reader holds `manage`, the same two checks the API makes. Pausing and running ask first.
 */
import { useToaster } from '@nocobase/app-client';
import { PlayIcon, RotateCcwIcon } from 'lucide-react';
import { useState, type ReactElement, type ReactNode } from 'react';

import { StatusBadge } from '../../components/status-badge.js';
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '../../components/ui/alert-dialog.js';
import { Button } from '../../components/ui/button.js';
import { Switch } from '../../components/ui/switch.js';
import {
  errorReason,
  useSchedulerApi,
  type OccurrenceView,
  type ScheduleView,
} from '../../lib/api.js';
import { useSchedulerTranslation } from '../../lib/i18n.js';
import { capabilitiesOf } from '../../lib/schedule-state.js';
import { SCHEDULER_ERROR_REASONS } from '../../../shared/types.js';

const RUN_ERRORS: Readonly<Record<string, string>> = {
  [SCHEDULER_ERROR_REASONS.alreadyRunning]: 'actions.errors.alreadyRunning',
  [SCHEDULER_ERROR_REASONS.operationDisabled]:
    'actions.errors.operationDisabled',
  [SCHEDULER_ERROR_REASONS.notRetryable]: 'actions.errors.notRetryable',
  [SCHEDULER_ERROR_REASONS.inactive]: 'actions.errors.inactive',
  [SCHEDULER_ERROR_REASONS.unavailable]: 'actions.errors.unavailable',
};

/** A toast for a failed action, worded by the reason the API gave. */
function useFailure(): (title: string, error: unknown) => void {
  const { t } = useSchedulerTranslation();
  const toaster = useToaster();
  return (title, error) => {
    const key = RUN_ERRORS[errorReason(error) ?? ''];
    void toaster.show({
      type: 'error',
      title,
      ...(key
        ? { description: t(key) }
        : error instanceof Error
          ? { description: error.message }
          : {}),
    });
  };
}

/** The read-only label a task shows in place of its controls. */
export function ReadOnlyBadge({
  schedule,
  prefix = true,
}: {
  readonly schedule: ScheduleView;
  readonly prefix?: boolean;
}): ReactElement {
  const { t } = useSchedulerTranslation();
  if (!prefix)
    return (
      <StatusBadge tone='muted' title={t('tasks.readOnlyHint')}>
        {t('detail.readOnly')}
      </StatusBadge>
    );
  return (
    <StatusBadge tone='muted' title={t('tasks.readOnlyHint')}>
      {t(`tasks.readOnly.${schedule.scheduleStatus}`)}
    </StatusBadge>
  );
}

/**
 * The controls of one task, or its read-only label. `compact` fits a table row; otherwise the Run now button is the
 * page's primary action.
 */
export function ScheduleActions({
  schedule,
  canManage,
  onChanged,
  compact = false,
}: {
  readonly schedule: ScheduleView;
  readonly canManage: boolean;
  readonly onChanged: () => void;
  readonly compact?: boolean;
}): ReactElement {
  const { canRun, canToggle } = capabilitiesOf(schedule, canManage);
  if (!canRun && !canToggle)
    return <ReadOnlyBadge schedule={schedule} prefix={compact} />;
  return (
    <div className='flex items-center justify-end gap-2'>
      {canRun ? (
        <RunNowButton
          schedule={schedule}
          onDone={onChanged}
          compact={compact}
        />
      ) : null}
      {canToggle ? (
        <ScheduleSwitch schedule={schedule} onChanged={onChanged} />
      ) : (
        <ReadOnlyBadge schedule={schedule} />
      )}
    </div>
  );
}

function ConfirmDialog({
  open,
  onOpenChange,
  title,
  children,
  confirm,
  busy,
  onConfirm,
  destructive = false,
}: {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly title: string;
  readonly children: ReactNode;
  readonly confirm: string;
  readonly busy: boolean;
  readonly onConfirm: () => void;
  readonly destructive?: boolean;
}): ReactElement {
  const { t } = useSchedulerTranslation();
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription render={<div />}>
            {children}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={busy}>
            {t('actions.cancel')}
          </AlertDialogCancel>
          <Button
            variant={destructive ? 'destructive' : 'default'}
            disabled={busy}
            onClick={onConfirm}
          >
            {confirm}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

/** Pauses after asking, resumes at once. */
export function ScheduleSwitch({
  schedule,
  onChanged,
}: {
  readonly schedule: ScheduleView;
  readonly onChanged: () => void;
}): ReactElement {
  const { t } = useSchedulerTranslation();
  const api = useSchedulerApi();
  const toaster = useToaster();
  const fail = useFailure();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const change = async (enabled: boolean) => {
    setBusy(true);
    try {
      await api.setEnabled(schedule.id, enabled);
      setConfirming(false);
      void toaster.show({
        type: 'success',
        title: t(enabled ? 'actions.resumed' : 'actions.paused', {
          title: schedule.title,
        }),
      });
      onChanged();
    } catch (error) {
      fail(t('actions.toggleFailed'), error);
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <Switch
        checked={schedule.enabled}
        disabled={busy}
        aria-label={t(schedule.enabled ? 'actions.disable' : 'actions.enable', {
          title: schedule.title,
        })}
        onCheckedChange={(checked) => {
          if (checked) void change(true);
          else setConfirming(true);
        }}
      />
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={t('actions.pause.title', { title: schedule.title })}
        confirm={t('actions.pause.confirm')}
        busy={busy}
        destructive
        onConfirm={() => void change(false)}
      >
        <p>{t('actions.pause.description')}</p>
      </ConfirmDialog>
    </>
  );
}

/** Runs the task once now, after asking. */
export function RunNowButton({
  schedule,
  onDone,
  compact = false,
}: {
  readonly schedule: ScheduleView;
  readonly onDone: () => void;
  readonly compact?: boolean;
}): ReactElement {
  const { t } = useSchedulerTranslation();
  const api = useSchedulerApi();
  const toaster = useToaster();
  const fail = useFailure();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const run = async () => {
    setBusy(true);
    try {
      await api.runNow(schedule.id);
      setConfirming(false);
      void toaster.show({
        type: 'success',
        title: t('actions.run.started', { title: schedule.title }),
      });
      onDone();
    } catch (error) {
      fail(t('actions.run.failed'), error);
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <Button
        size={compact ? 'sm' : 'default'}
        variant={compact ? 'outline' : 'default'}
        disabled={busy}
        onClick={() => setConfirming(true)}
        aria-label={
          compact ? t('actions.run.aria', { title: schedule.title }) : undefined
        }
      >
        {compact ? null : <PlayIcon data-icon='inline-start' />}
        {t('actions.run.label')}
      </Button>
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={t('actions.run.title')}
        confirm={t('actions.run.confirm')}
        busy={busy}
        onConfirm={() => void run()}
      >
        <p>
          {t('actions.run.description', {
            title: schedule.title,
            scope: schedule.scope,
            jobName: schedule.jobName,
          })}
        </p>
      </ConfirmDialog>
    </>
  );
}

/** Retries a failed or interrupted run, after asking; the retry is a new manual run. */
export function RetryButton({
  occurrence,
  title,
  onDone,
  primary = false,
}: {
  readonly occurrence: OccurrenceView;
  readonly title: string;
  readonly onDone: () => void;
  readonly primary?: boolean;
}): ReactElement {
  const { t } = useSchedulerTranslation();
  const api = useSchedulerApi();
  const toaster = useToaster();
  const fail = useFailure();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const retry = async () => {
    setBusy(true);
    try {
      await api.retry(occurrence.id);
      setConfirming(false);
      void toaster.show({
        type: 'success',
        title: t('actions.retry.started', { title }),
      });
      onDone();
    } catch (error) {
      fail(t('actions.retry.failed'), error);
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <Button
        size={primary ? 'default' : 'sm'}
        variant={primary ? 'default' : 'outline'}
        disabled={busy}
        onClick={(event) => {
          event.stopPropagation();
          setConfirming(true);
        }}
      >
        {primary ? <RotateCcwIcon data-icon='inline-start' /> : null}
        {t(primary ? 'actions.retry.again' : 'actions.retry.label')}
      </Button>
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={t('actions.retry.title')}
        confirm={t('actions.retry.confirm')}
        busy={busy}
        onConfirm={() => void retry()}
      >
        <p>{t('actions.retry.description', { title })}</p>
      </ConfirmDialog>
    </>
  );
}
