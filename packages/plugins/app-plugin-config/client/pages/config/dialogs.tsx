import { AlertTriangle, Check, RotateCw } from 'lucide-react';
import type { ReactElement } from 'react';

import { Alert, AlertDescription, AlertTitle } from '#components/ui/alert';
import { Badge } from '#components/ui/badge';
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
  ConfigChange,
  ConfigItem,
  ConfigUpdateResult,
  RestartScope,
  TakesEffect,
} from '../../lib/api.js';
import {
  currentValue,
  formatValue,
  titleOf,
  type Translate,
} from '../../lib/format.js';

/** The effect the dry run reports for one path, falling back to how the item applies. */
function verdictOf(
  path: string,
  item: ConfigItem | undefined,
  result: ConfigUpdateResult,
): TakesEffect {
  if (result.shadowed.some((entry) => entry.path === path)) return 'shadowed';
  if (result.pendingRestartAll.includes(path)) return 'restartAll';
  if (result.pendingRestart.includes(path)) return 'restart';
  if (result.applied.includes(path)) return 'now';
  if (item?.apply === 'restart-all') return 'restartAll';
  if (item?.apply === 'restart') return 'restart';
  return 'now';
}

/** The dry run's answer, change by change, before the changes are written. */
export function SaveDialog({
  open,
  revision,
  changes,
  items,
  preview,
  saving,
  failure,
  onClose,
  onConfirm,
  onRefresh,
  t,
}: {
  readonly open: boolean;
  readonly revision: string;
  readonly changes: readonly ConfigChange[];
  readonly items: ReadonlyMap<string, ConfigItem>;
  readonly preview: ConfigUpdateResult | undefined;
  readonly saving: boolean;
  readonly failure: ConfigApiFailure | undefined;
  readonly onClose: () => void;
  readonly onConfirm: () => void;
  readonly onRefresh: () => void;
  readonly t: Translate;
}): ReactElement {
  const conflict = failure?.reason === 'CONFIG_REVISION_CONFLICT';
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className='max-h-[90dvh] overflow-y-auto sm:max-w-xl'>
        <DialogHeader>
          <DialogTitle>{t('save.title')}</DialogTitle>
          <DialogDescription>
            {t('save.description', { revision, count: changes.length })}
          </DialogDescription>
        </DialogHeader>
        {preview && (
          <Alert
            className={
              preview.takesEffect === 'now' ? '' : 'border-amber-500/40'
            }
          >
            {preview.takesEffect === 'now' ? (
              <Check aria-hidden />
            ) : (
              <AlertTriangle aria-hidden />
            )}
            <AlertTitle>{t(`save.effect.${preview.takesEffect}`)}</AlertTitle>
          </Alert>
        )}
        <ul className='space-y-2'>
          {changes.map((change) => {
            const item = items.get(change.path);
            const secret = item?.secret ?? false;
            const verdict = preview
              ? verdictOf(change.path, item, preview)
              : undefined;
            const next =
              change.op === 'unset'
                ? secret
                  ? t('item.empty')
                  : formatValue(item?.baseValue, false, t)
                : secret
                  ? t('save.secretChanged')
                  : formatValue(change.value, false, t);
            return (
              <li key={change.path} className='rounded-lg border p-2.5 text-sm'>
                <div className='flex flex-wrap items-center justify-between gap-2'>
                  <div className='flex min-w-0 flex-wrap items-center gap-1.5'>
                    <span className='font-medium'>
                      {titleOf(change.path, t)}
                    </span>
                    <code className='font-mono text-xs break-all text-muted-foreground'>
                      {change.path}
                    </code>
                  </div>
                  {verdict && (
                    <Badge
                      variant={verdict === 'now' ? 'secondary' : 'outline'}
                    >
                      {t(`save.verdict.${verdict}`)}
                    </Badge>
                  )}
                </div>
                <div className='mt-1 flex flex-wrap items-center gap-1 text-xs text-muted-foreground'>
                  <span>
                    {change.op === 'unset' ? t('save.unset') : t('save.set')}:
                  </span>
                  <span className='font-mono line-through'>
                    {formatValue(
                      item ? currentValue(item) : undefined,
                      secret,
                      t,
                    )}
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
          <Alert
            key={`${warning.path}:${warning.code ?? warning.message}`}
            className='border-amber-500/40'
          >
            <AlertTriangle aria-hidden />
            <AlertTitle className='font-mono text-xs'>
              {warning.code ?? warning.path}
            </AlertTitle>
            <AlertDescription>{warning.message}</AlertDescription>
          </Alert>
        ))}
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
            disabled={!preview || saving || conflict}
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
  pending,
  scope,
  onScope,
  restarting,
  failure,
  onClose,
  onConfirm,
  t,
}: {
  readonly open: boolean;
  readonly pending: readonly ConfigItem[];
  readonly scope: RestartScope;
  readonly onScope: (scope: RestartScope) => void;
  readonly restarting: boolean;
  readonly failure: ConfigApiFailure | undefined;
  readonly onClose: () => void;
  readonly onConfirm: () => void;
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
        {pending.length ? (
          <ul className='space-y-2'>
            {pending.map((item) => (
              <li key={item.path} className='rounded-lg border p-2.5 text-sm'>
                <div className='flex flex-wrap items-center justify-between gap-2'>
                  <div className='flex min-w-0 flex-wrap items-center gap-1.5'>
                    <span className='font-medium'>{titleOf(item.path, t)}</span>
                    <code className='font-mono text-xs break-all text-muted-foreground'>
                      {item.path}
                    </code>
                  </div>
                  <Badge variant='outline'>
                    {item.apply === 'restart-all'
                      ? t('item.needsRestartAll')
                      : t('item.needsRestart')}
                  </Badge>
                </div>
                <div className='mt-1 flex flex-wrap items-center gap-1 font-mono text-xs'>
                  <span className='text-muted-foreground line-through'>
                    {formatValue(item.value, item.secret, t)}
                  </span>
                  <span>→</span>
                  <span className='font-semibold'>
                    {formatValue(item.pendingValue, item.secret, t)}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className='text-sm text-muted-foreground'>
            {t('restart.nothing')}
          </p>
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
            disabled={restarting || unavailable}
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
