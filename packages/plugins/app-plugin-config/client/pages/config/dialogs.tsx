import { AlertTriangle, Check, RotateCw } from 'lucide-react';
import type { ReactElement } from 'react';

import { Alert, AlertDescription, AlertTitle } from '#components/ui/alert';
import { StatusBadge } from '#components/status-badge';
import { Button } from '#components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '#components/ui/dialog';
import { RadioGroup, RadioGroupItem } from '#components/ui/radio-group';

import type {
  ConfigApiFailure,
  ConfigUpdateResult,
  RestartScope,
} from '../../lib/api.js';
import { formatValue, type Labels, type Translate } from '../../lib/format.js';
import { verdictOf, type RestartTarget, type Review } from './review.js';

/** The dry run's answer, change by change, before exactly these changes are written. */
export function SaveDialog({
  open,
  review,
  stale,
  canCheck,
  checking,
  preview,
  saving,
  failure,
  onClose,
  onConfirm,
  onRecheck,
  onRefresh,
  labels,
  t,
}: {
  readonly open: boolean;
  /** The changes and revision the dry run checked; the dialog shows and saves these, never later edits. */
  readonly review: Review | undefined;
  /** The drafts or the store revision changed since the dry run. */
  readonly stale: boolean;
  /** The drafts can be sent now: all still offered as they were, valid, and the caller may edit. Checked live. */
  readonly canCheck: boolean;
  readonly checking: boolean;
  readonly preview: ConfigUpdateResult | undefined;
  readonly saving: boolean;
  readonly failure: ConfigApiFailure | undefined;
  readonly onClose: () => void;
  readonly onConfirm: () => void;
  readonly onRecheck: () => void;
  readonly onRefresh: () => void;
  readonly labels: Labels;
  readonly t: Translate;
}): ReactElement {
  const conflict = failure?.reason === 'CONFIG_REVISION_CONFLICT';
  const entries = review?.entries ?? [];
  // The server decides the overall answer; the page never recomputes it.
  const overall = preview?.takesEffect;
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className='max-h-[90dvh] overflow-y-auto sm:max-w-xl'>
        <DialogHeader>
          <DialogTitle>{t('save.title')}</DialogTitle>
          <DialogDescription>
            {t('save.description', {
              revision: review?.revision ?? '',
              count: entries.length,
            })}
          </DialogDescription>
        </DialogHeader>
        {overall && (
          <Alert>
            {overall === 'now' ? (
              <Check aria-hidden className='text-(--status-success)' />
            ) : (
              <AlertTriangle aria-hidden className='text-(--status-warning)' />
            )}
            <AlertTitle>{t(`save.effect.${overall}`)}</AlertTitle>
          </Alert>
        )}
        <ul className='space-y-2'>
          {entries.map((entry) => {
            const { change, secret } = entry;
            const verdict = preview
              ? verdictOf(change.path, preview)
              : undefined;
            // A secret is never shown, not even what was typed: only that it changes.
            const next =
              change.op === 'unset'
                ? secret
                  ? t('item.empty')
                  : formatValue(entry.after, false, t)
                : secret
                  ? t('save.secretChanged')
                  : formatValue(entry.after, false, t);
            return (
              // ui-component-exception: the changes under review with their dry-run verdicts, not a list of records.
              <li
                key={change.path}
                data-path={change.path}
                className='rounded-lg border p-2.5 text-sm'
              >
                <div className='flex flex-wrap items-center justify-between gap-2'>
                  <div className='flex min-w-0 flex-wrap items-center gap-1.5'>
                    <span className='font-medium'>
                      {labels.title(change.path)}
                    </span>
                    <code className='font-mono text-xs break-all text-muted-foreground'>
                      {change.path}
                    </code>
                  </div>
                  {verdict && (
                    <StatusBadge
                      tone={verdict === 'now' ? 'success' : 'warning'}
                    >
                      {t(`save.verdict.${verdict}`)}
                    </StatusBadge>
                  )}
                </div>
                <div className='mt-1 flex flex-wrap items-center gap-1 text-xs text-muted-foreground'>
                  <span>
                    {change.op === 'unset' ? t('save.unset') : t('save.set')}:
                  </span>
                  <span className='font-mono line-through'>
                    {formatValue(entry.before, secret, t)}
                  </span>
                  <span>→</span>
                  <span className='font-mono font-semibold text-foreground'>
                    {next}
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
        {preview?.warnings.map((warning) => (
          <Alert key={`${warning.path}:${warning.code ?? warning.message}`}>
            <AlertTriangle aria-hidden className='text-(--status-warning)' />
            <AlertTitle className='font-mono text-xs'>
              {warning.code ?? warning.path}
            </AlertTitle>
            <AlertDescription>{warning.message}</AlertDescription>
          </Alert>
        ))}
        {!canCheck && (
          <Alert variant='destructive' role='alert'>
            <AlertTriangle aria-hidden />
            <AlertDescription>{t('save.blocked')}</AlertDescription>
          </Alert>
        )}
        {stale && canCheck && (
          <Alert role='alert'>
            <AlertTriangle aria-hidden className='text-(--status-warning)' />
            <AlertDescription className='flex flex-wrap items-center justify-between gap-2'>
              <span>{t('save.stale')}</span>
              <Button
                type='button'
                size='sm'
                variant='outline'
                disabled={!canCheck}
                onClick={onRecheck}
              >
                {t('save.recheck')}
              </Button>
            </AlertDescription>
          </Alert>
        )}
        {failure && (
          <FailureAlert failure={failure} onRefresh={onRefresh} t={t} />
        )}
        <p className='text-xs text-muted-foreground'>{t('save.audit')}</p>
        <DialogFooter>
          <Button type='button' variant='outline' onClick={onClose}>
            {t('save.back')}
          </Button>
          <Button
            type='button'
            disabled={
              !preview || !canCheck || stale || saving || checking || conflict
            }
            onClick={onConfirm}
          >
            <Check aria-hidden />
            {saving ? t('save.saving') : t('save.confirm')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Why the store refused the changes: a newer revision, invalid values, or another failure. */
export function FailureAlert({
  failure,
  onRefresh,
  t,
}: {
  readonly failure: ConfigApiFailure;
  readonly onRefresh: () => void;
  readonly t: Translate;
}): ReactElement {
  if (failure.reason === 'CONFIG_REVISION_CONFLICT')
    return (
      <Alert variant='destructive' role='alert'>
        <AlertTriangle aria-hidden />
        <AlertDescription className='flex flex-wrap items-center justify-between gap-2'>
          <span>
            {t('save.conflict', { revision: failure.current ?? '?' })}
          </span>
          <Button type='button' size='sm' variant='outline' onClick={onRefresh}>
            <RotateCw aria-hidden />
            {t('save.conflictRefresh')}
          </Button>
        </AlertDescription>
      </Alert>
    );
  return (
    <Alert variant='destructive' role='alert'>
      <AlertTriangle aria-hidden />
      <AlertTitle>
        {failure.paths.length ? t('save.invalid') : t('save.failed')}
      </AlertTitle>
      <AlertDescription>
        {failure.paths.length > 0 && (
          <ul className='list-disc pl-4'>
            {failure.paths.map((entry) => (
              <li key={`${entry.path}:${entry.reason ?? ''}`}>
                <code className='font-mono'>{entry.path}</code>
                {entry.message
                  ? `: ${entry.message}`
                  : entry.reason
                    ? ` (${entry.reason})`
                    : ''}
              </li>
            ))}
          </ul>
        )}
        {failure.hint && <p>{failure.hint}</p>}
      </AlertDescription>
    </Alert>
  );
}

/** The settings waiting for a restart, and which instances to restart. */
export function RestartDialog({
  open,
  targets,
  canRestart,
  scope,
  onScope,
  restarting,
  failure,
  onClose,
  onConfirm,
  labels,
  t,
}: {
  readonly open: boolean;
  readonly targets: readonly RestartTarget[];
  /** The caller may restart now: update permission, an enabled store and a waiting setting. Checked live. */
  readonly canRestart: boolean;
  readonly scope: RestartScope;
  readonly onScope: (scope: RestartScope) => void;
  readonly restarting: boolean;
  readonly failure: ConfigApiFailure | undefined;
  readonly onClose: () => void;
  readonly onConfirm: () => void;
  readonly labels: Labels;
  readonly t: Translate;
}): ReactElement {
  const unavailable = failure?.reason === 'CONFIG_RESTART_UNAVAILABLE';
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className='max-h-[90dvh] overflow-y-auto sm:max-w-xl'>
        <DialogHeader>
          <DialogTitle>{t('restart.title')}</DialogTitle>
          <DialogDescription>{t('restart.description')}</DialogDescription>
        </DialogHeader>
        {targets.length ? (
          <ul className='space-y-2'>
            {targets.map(({ path, all, local }) => (
              <li
                key={path}
                data-path={path}
                className='rounded-lg border p-2.5 text-sm'
              >
                <div className='flex flex-wrap items-center justify-between gap-2'>
                  <div className='flex min-w-0 flex-wrap items-center gap-1.5'>
                    <span className='font-medium'>{labels.title(path)}</span>
                    <code className='font-mono text-xs break-all text-muted-foreground'>
                      {path}
                    </code>
                  </div>
                  <StatusBadge tone='warning'>
                    {all ? t('item.needsRestartAll') : t('item.needsRestart')}
                  </StatusBadge>
                </div>
                {local && local.pendingValue !== undefined ? (
                  <div className='mt-1 flex flex-wrap items-center gap-1 font-mono text-xs'>
                    <span className='text-muted-foreground line-through'>
                      {formatValue(local.value, local.secret, t)}
                    </span>
                    <span>→</span>
                    <span className='font-semibold'>
                      {formatValue(local.pendingValue, local.secret, t)}
                    </span>
                  </div>
                ) : (
                  <p className='mt-1 text-xs text-muted-foreground'>
                    {t('restart.remote')}
                  </p>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className='text-sm text-muted-foreground'>
            {t('restart.nothing')}
          </p>
        )}
        {targets.some((target) => target.all) && (
          <Alert>
            <AlertTriangle aria-hidden className='text-(--status-warning)' />
            <AlertDescription>{t('restart.allWarning')}</AlertDescription>
          </Alert>
        )}
        <fieldset className='space-y-2'>
          <legend className='mb-2 text-sm font-medium'>
            {t('restart.scope')}
          </legend>
          <RadioGroup
            value={scope}
            onValueChange={(value) => onScope(value as RestartScope)}
          >
            {(['auto', 'rolling', 'all'] as const).map((option) => (
              <label
                key={option}
                className='flex cursor-pointer items-start gap-2 rounded-lg border p-2.5 has-data-checked:border-primary'
              >
                <RadioGroupItem value={option} className='mt-0.5' />
                <span>
                  <span className='block text-sm font-medium'>
                    {t(`restart.scopes.${option}`)}
                  </span>
                  <span className='block text-xs text-muted-foreground'>
                    {t(`restart.scopes.${option}Description`)}
                  </span>
                </span>
              </label>
            ))}
          </RadioGroup>
        </fieldset>
        {failure && (
          <Alert variant='destructive' role='alert'>
            <AlertTriangle aria-hidden />
            <AlertTitle>
              {unavailable
                ? t('restart.unavailable')
                : failure.reason === 'CONFIG_RESTART_NOT_NEEDED'
                  ? t('restart.notNeeded')
                  : t('restart.failed')}
            </AlertTitle>
            <AlertDescription>
              {failure.hint ??
                (unavailable ? t('restart.unavailableHint') : null)}
            </AlertDescription>
          </Alert>
        )}
        <DialogFooter>
          <Button type='button' variant='outline' onClick={onClose}>
            {t('restart.cancel')}
          </Button>
          <Button
            type='button'
            disabled={restarting || unavailable || !canRestart}
            onClick={onConfirm}
          >
            <RotateCw aria-hidden />
            {restarting ? t('restart.restarting') : t('restart.confirm')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
