/**
 * Deciding several tasks at once from "Waiting for me". Each task is decided on its own, with the revision its row was
 * read at, so one that changed meanwhile is refused and stays selected with the reason while the others go through.
 */
import { createUuid, useToaster } from '@nocobase/app-client';
import { useQueryClient } from '@tanstack/react-query';
import { useRef, useState, type ReactElement } from 'react';

import { Button } from '#components/ui/button';
import { Checkbox } from '#components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '#components/ui/dialog';
import { Field, FieldError, FieldLabel } from '#components/ui/field';
import { Spinner } from '#components/ui/spinner';
import { Textarea } from '#components/ui/textarea';
import { useApprovalApi } from '#hooks/use-approval-api';
import { COUNTS_QUERY_KEY } from '#hooks/use-task-counts';
import { errorMessage, isNetworkError } from '#lib/errors';
import { useApprovalFlowsTranslation } from '#lib/i18n';
import type { CenterRowData } from './row-data.js';
import {
  DOCUMENT_QUERY_KEY,
  MINE_QUERY_KEY,
  TASKS_QUERY_KEY,
} from './shared.js';

type BatchAction = 'approve' | 'return' | 'reject';

export function BatchToolbar({
  eligible,
  selected,
  onSelectAll,
  onClear,
}: {
  eligible: number;
  selected: number;
  onSelectAll: () => void;
  onClear: () => void;
}): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  const every = eligible > 0 && selected === eligible;
  return (
    <div className='flex items-center gap-2 border-b bg-primary/5 px-3.5 py-2 text-xs'>
      <label className='flex items-center gap-2'>
        <Checkbox
          checked={every}
          disabled={eligible === 0}
          onCheckedChange={every ? onClear : onSelectAll}
        />
        {t('center.batch.selectAll', { count: eligible })}
      </label>
      <span className='ml-auto text-muted-foreground' aria-live='polite'>
        {t('center.batch.selected', { count: selected })}
      </span>
      <Button
        variant='link'
        size='sm'
        className='h-auto p-0 text-xs'
        disabled={selected === 0}
        onClick={onClear}
      >
        {t('center.batch.clear')}
      </Button>
    </div>
  );
}

export function BatchBar({
  rows,
  onDone,
}: {
  /** The checked rows. */
  rows: readonly CenterRowData[];
  /** The tasks that were decided. */
  onDone: (keys: readonly string[]) => void;
}): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  const [action, setAction] = useState<BatchAction | null>(null);
  const allowing = (name: BatchAction): readonly CenterRowData[] =>
    rows.filter((row) => row.batch?.actions.includes(name));
  const label = (name: BatchAction): string =>
    t(`center.batch.${name}`, { count: allowing(name).length });
  return (
    <div
      className='flex items-center gap-2 border-t bg-card px-3 py-2'
      data-slot='approval-batch-bar'
    >
      {(['return', 'reject'] as const).map((name) => (
        <Button
          key={name}
          variant='outline'
          size='sm'
          className={name === 'reject' ? 'text-destructive' : undefined}
          disabled={!allowing(name).length}
          onClick={() => setAction(name)}
        >
          {t(`center.op.${name}.title`)}
        </Button>
      ))}
      <Button
        size='sm'
        className='ml-auto'
        disabled={!allowing('approve').length}
        onClick={() => setAction('approve')}
      >
        {label('approve')}
      </Button>
      {action ? (
        <BatchDialog
          action={action}
          rows={allowing(action)}
          skipped={rows.length - allowing(action).length}
          submitLabel={label(action)}
          onClose={() => setAction(null)}
          onDone={onDone}
        />
      ) : null}
    </div>
  );
}

function BatchDialog({
  action,
  rows: checked,
  skipped,
  submitLabel,
  onClose,
  onDone,
}: {
  action: BatchAction;
  rows: readonly CenterRowData[];
  /** Checked rows whose step does not offer this action. */
  skipped: number;
  submitLabel: string;
  onClose: () => void;
  onDone: (keys: readonly string[]) => void;
}): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  const api = useApprovalApi();
  const toaster = useToaster();
  const queryClient = useQueryClient();
  // The list refreshes behind the dialog; what the viewer confirms is what it opened with, less what was decided.
  const [rows, setRows] = useState(checked);
  const [opinion, setOpinion] = useState('');
  const [missing, setMissing] = useState(false);
  const [done, setDone] = useState<number | null>(null);
  const [failures, setFailures] = useState<Readonly<Record<string, string>>>(
    {},
  );
  // A lost response is retried under the same id, so a task is never decided twice.
  const requests = useRef(new Map<string, string>());
  const busy = done !== null;
  const required =
    action !== 'approve' || rows.some((row) => row.batch?.approveNeedsComment);

  const confirm = async (): Promise<void> => {
    const comment = opinion.trim();
    if (required && !comment) {
      setMissing(true);
      return;
    }
    const failed: Record<string, string> = {};
    const settled: string[] = [];
    setDone(0);
    setFailures({});
    for (const row of rows) {
      const id = requests.current.get(row.key) ?? createUuid();
      requests.current.set(row.key, id);
      try {
        await api.taskAction(row.key, action, {
          requestId: id,
          revision: row.batch!.revision,
          ...(comment ? { comment } : {}),
          ...(action === 'return' ? { target: 'applicant' } : {}),
        });
        settled.push(row.key);
      } catch (error) {
        if (!isNetworkError(error)) requests.current.delete(row.key);
        failed[row.key] = errorMessage(t, error);
      }
      setDone((value) => (value ?? 0) + 1);
    }
    setDone(null);
    setFailures(failed);
    setRows((current) => current.filter((row) => failed[row.key]));
    for (const queryKey of [
      COUNTS_QUERY_KEY,
      TASKS_QUERY_KEY,
      MINE_QUERY_KEY,
      DOCUMENT_QUERY_KEY,
    ])
      void queryClient.invalidateQueries({ queryKey });
    if (settled.length) {
      toaster.show({
        type: 'success',
        title: t('center.batch.done', {
          action: t(`center.op.${action}.title`),
          count: settled.length,
        }),
      });
      onDone(settled);
    }
    if (settled.length === rows.length) onClose();
  };

  return (
    <Dialog
      open
      onOpenChange={(open) => (open || busy ? undefined : onClose())}
    >
      <DialogContent className='sm:max-w-md'>
        <DialogHeader>
          <DialogTitle>
            {t(`center.batch.confirm.${action}`, { count: rows.length })}
          </DialogTitle>
          <DialogDescription>
            {t(`center.batch.hint.${action}`)}
            {skipped
              ? ` ${t('center.batch.skipped', { count: skipped })}`
              : null}
          </DialogDescription>
        </DialogHeader>
        <ul className='max-h-56 divide-y overflow-y-auto rounded-lg border text-sm'>
          {rows.map((row) => (
            <li key={row.key} className='px-3 py-2'>
              <div className='flex items-center gap-3'>
                <span className='min-w-0 flex-1 truncate'>
                  {row.document.title}
                </span>
                <span className='shrink-0 text-xs text-muted-foreground'>
                  {row.document.name}
                </span>
              </div>
              {failures[row.key] ? (
                <p role='alert' className='mt-1 text-xs text-destructive'>
                  {failures[row.key]}
                </p>
              ) : null}
            </li>
          ))}
        </ul>
        <Field data-invalid={missing || undefined}>
          <FieldLabel htmlFor='approval-batch-opinion'>
            {t('center.batch.opinion')}
            {required ? (
              <span aria-hidden className='text-destructive'>
                *
              </span>
            ) : null}
          </FieldLabel>
          <Textarea
            id='approval-batch-opinion'
            value={opinion}
            required={required}
            aria-invalid={missing || undefined}
            placeholder={t(
              required
                ? 'center.batch.opinionRequired'
                : 'center.batch.opinionOptional',
            )}
            onChange={(event) => {
              setOpinion(event.target.value);
              setMissing(false);
            }}
          />
          {missing ? (
            <FieldError>{t('center.dialog.commentRequired')}</FieldError>
          ) : null}
        </Field>
        <DialogFooter>
          <Button variant='outline' disabled={busy} onClick={onClose}>
            {t('center.dialog.cancel')}
          </Button>
          <Button
            variant={action === 'reject' ? 'destructive' : 'default'}
            disabled={busy || !rows.length}
            onClick={() => void confirm()}
          >
            {busy ? <Spinner /> : null}
            {busy
              ? t('center.batch.progress', { done, count: rows.length })
              : submitLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
