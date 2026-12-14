import { useToaster } from '@nocobase/app-client';
import { Check, Tag, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import type { ReactElement } from 'react';
import { useTranslation } from '@nocobase/i18n/client';

import {
  mailErrorMessage,
  type MailLabel,
  type MailLabelColor,
} from '../mail-client.js';
import { useMailClient } from '../runtime.js';
import { MAIL_PLUGIN_NS } from '../namespace.js';
import { MAIL_LABEL_COLORS, mailLabelColorSwatch } from '../lib/mail-label.js';
import { MailLabelTag } from './mail-label-tag.js';
import { MailManagementFormActions } from './mail-management-form-actions.js';
import { MailManagementListItem } from './mail-management-list-item.js';
import { MailManagementListHeader } from './mail-management-list-header.js';
import { matchesMailSearch } from '../lib/mail-search.js';
import { useMailDiscardConfirm } from '../hooks/use-mail-discard-confirm.js';
import { useReportDirty } from '../hooks/use-report-dirty.js';
import { cn } from '../lib/utils.js';
import { Button } from './ui/button.js';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from './ui/dialog.js';
import { Card } from './ui/card.js';
import { Input } from './ui/input.js';

const DEFAULT_LABEL_COLOR: MailLabelColor = 'blue';
const DEFAULT_COLOR_NAMES: Readonly<Record<MailLabelColor, string>> = {
  slate: 'Slate',
  red: 'Red',
  orange: 'Orange',
  amber: 'Amber',
  green: 'Green',
  sky: 'Sky',
  blue: 'Blue',
  violet: 'Violet',
  pink: 'Pink',
};

interface LabelDraft {
  readonly name: string;
  readonly color: MailLabelColor;
}

export interface MailLabelManagerProps {
  /** Told whether the form holds changes that are not saved, such as to ask before the page moves on. */
  readonly onDirtyChange?: (dirty: boolean) => void;
}

export function MailLabelManager({
  onDirtyChange,
}: MailLabelManagerProps = {}): ReactElement {
  const mail = useMailClient();
  const { t } = useTranslation(MAIL_PLUGIN_NS);
  const toaster = useToaster();
  const [labels, setLabels] = useState<readonly MailLabel[]>([]);
  const [draft, setDraft] = useState<LabelDraft>(() => emptyDraft());
  const [editingId, setEditingId] = useState<string>();
  const [labelToDelete, setLabelToDelete] = useState<MailLabel>();
  const [deleteError, setDeleteError] = useState<string>();
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const saved = labels.find((label) => label.id === editingId);
  const baseline = saved ?? emptyDraft();
  const dirty =
    draft.name !== baseline.name ||
    (draft.name.trim() !== '' && draft.color !== baseline.color);
  useReportDirty(dirty, onDirtyChange);
  const discard = useMailDiscardConfirm(dirty);
  const visibleLabels = labels.filter((label) =>
    matchesMailSearch(query, label.name),
  );

  const showError = useCallback(
    (cause: unknown): void =>
      setError(
        mailErrorMessage(
          cause,
          t('errors.requestFailed', { defaultValue: 'Mail request failed.' }),
        ),
      ),
    [t],
  );

  const refresh = useCallback((): void => {
    setLoading(true);
    setError(undefined);
    void mail
      .listLabels()
      .then((nextLabels) => setLabels([...nextLabels].sort(compareLabels)))
      .catch(showError)
      .finally(() => setLoading(false));
  }, [mail, showError]);

  useEffect(() => {
    void Promise.resolve().then(refresh);
  }, [refresh]);

  const resetDraft = (): void => {
    setEditingId(undefined);
    setDraft(emptyDraft());
    setError(undefined);
  };

  const edit = (label: MailLabel): void => {
    setEditingId(label.id);
    setDraft({ name: label.name, color: label.color });
    setError(undefined);
  };

  const save = (): void => {
    const name = draft.name.trim();
    if (!name || busy) return;
    setBusy(true);
    setError(undefined);
    const request = editingId
      ? mail.updateLabel({ id: editingId, name, color: draft.color })
      : mail.createLabel(name, draft.color);
    void request
      .then((label) => {
        setLabels((current) =>
          [...current.filter((item) => item.id !== label.id), label].sort(
            compareLabels,
          ),
        );
        // The saved label stays open, ready for another change.
        setEditingId(label.id);
        setDraft({ name: label.name, color: label.color });
        toaster.show({
          type: 'success',
          title: t('personal.labelSaved', { defaultValue: 'Label saved' }),
        });
      })
      .catch(showError)
      .finally(() => setBusy(false));
  };

  const confirmDelete = (): void => {
    const label = labelToDelete;
    if (!label || busy) return;
    setBusy(true);
    setDeleteError(undefined);
    void mail
      .deleteLabel(label.id)
      .then(() => {
        setLabels((current) => current.filter((item) => item.id !== label.id));
        if (editingId === label.id) resetDraft();
        setLabelToDelete(undefined);
      })
      .catch((cause: unknown) =>
        setDeleteError(
          mailErrorMessage(
            cause,
            t('errors.requestFailed', { defaultValue: 'Mail request failed.' }),
          ),
        ),
      )
      .finally(() => setBusy(false));
  };

  const colorName = (color: MailLabelColor): string =>
    t(`labels.colors.${color}`, {
      defaultValue: DEFAULT_COLOR_NAMES[color],
    });

  return (
    <>
      <div className='grid min-h-0 w-full gap-4 lg:h-full lg:grid-cols-[18rem_minmax(0,1fr)]'>
        <Card className='flex min-h-0 flex-col overflow-hidden shadow-sm'>
          <MailManagementListHeader
            clearSearchLabel={t('personal.clearSearch', {
              defaultValue: 'Clear search',
            })}
            count={labels.length}
            icon={<Tag aria-hidden='true' className='size-4' />}
            newDisabled={busy}
            newLabel={t('labels.new', { defaultValue: 'New label' })}
            onNew={() => discard.confirm(resetDraft)}
            onQueryChange={setQuery}
            query={query}
            searchLabel={t('personal.searchLabels', {
              defaultValue: 'Search labels',
            })}
            title={t('labels.list', { defaultValue: 'Labels' })}
          />

          {error ? (
            <p className='border-b border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-destructive'>
              {error}
            </p>
          ) : null}

          {loading ? (
            <p className='p-4 text-sm text-muted-foreground'>
              {t('labels.loading', { defaultValue: 'Loading labels…' })}
            </p>
          ) : labels.length === 0 ? (
            <div className='grid min-h-48 place-items-center p-4 text-center'>
              <div>
                <span className='mx-auto grid size-10 place-items-center rounded-full bg-muted text-muted-foreground'>
                  <Tag aria-hidden='true' className='size-4' />
                </span>
                <p className='mt-3 text-sm font-medium'>
                  {t('labels.empty', { defaultValue: 'No labels yet.' })}
                </p>
                <p className='mt-1 text-xs text-muted-foreground'>
                  {t('labels.emptyHint', {
                    defaultValue: 'Create one to organize messages visually.',
                  })}
                </p>
              </div>
            </div>
          ) : visibleLabels.length === 0 ? (
            <p className='p-4 text-sm text-muted-foreground'>
              {t('pages.settings.noMatches', { defaultValue: 'No matches' })}
            </p>
          ) : (
            <div
              aria-label={t('labels.list', { defaultValue: 'Labels' })}
              className='min-h-0 flex-1 divide-y overflow-y-auto overscroll-contain'
              role='region'
            >
              {visibleLabels.map((label) => (
                <MailManagementListItem
                  ariaLabel={t('labels.editAction', {
                    name: label.name,
                    defaultValue: `Edit ${label.name}`,
                  })}
                  key={label.id}
                  onSelect={() => {
                    if (label.id !== editingId)
                      discard.confirm(() => edit(label));
                  }}
                  selected={editingId === label.id}
                  actions={
                    <Button
                      aria-label={t('labels.deleteAction', {
                        name: label.name,
                        defaultValue: `Delete ${label.name}`,
                      })}
                      className='size-8 p-0'
                      disabled={busy}
                      onClick={() => {
                        setDeleteError(undefined);
                        setLabelToDelete(label);
                      }}
                      type='button'
                      variant='ghost'
                    >
                      <Trash2 aria-hidden='true' className='size-3.5' />
                    </Button>
                  }
                >
                  <MailLabelTag label={label} size='md' />
                </MailManagementListItem>
              ))}
            </div>
          )}
        </Card>

        <Card className='min-h-0 space-y-5 overflow-y-auto p-5 shadow-sm'>
          <div className='flex items-start justify-between gap-3'>
            <div>
              <p className='text-xs font-medium tracking-wide text-muted-foreground uppercase'>
                {t('labels.formEyebrow', { defaultValue: 'Label setup' })}
              </p>
              <h2 className='mt-1 font-semibold'>
                {t(editingId ? 'labels.edit' : 'labels.new', {
                  defaultValue: editingId ? 'Edit label' : 'New label',
                })}
              </h2>
            </div>
          </div>

          <div className='grid gap-2'>
            <label className='text-sm font-medium' htmlFor='mail-label-name'>
              {t('labels.name', { defaultValue: 'Label name' })}
            </label>
            <Input
              disabled={busy}
              id='mail-label-name'
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  name: event.target.value,
                }))
              }
              onKeyDown={(event) => {
                if (event.key === 'Enter') save();
              }}
              placeholder={t('labels.namePlaceholder', {
                defaultValue: 'e.g. Customers',
              })}
              value={draft.name}
            />
          </div>

          <fieldset>
            <legend className='mb-2 text-sm font-medium'>
              {t('labels.color', { defaultValue: 'Color' })}
            </legend>
            <div className='flex flex-wrap gap-2'>
              {MAIL_LABEL_COLORS.map((color) => {
                const selected = draft.color === color;
                return (
                  <Button
                    aria-label={t('labels.colorOption', {
                      color: colorName(color),
                      defaultValue: `Choose ${colorName(color)}`,
                    })}
                    aria-pressed={selected}
                    className={cn(
                      'h-auto w-28 justify-start gap-2 rounded-lg border-border px-2.5 py-2 text-left text-xs font-normal hover:bg-muted',
                      selected &&
                        'border-primary bg-primary/5 ring-2 ring-primary/20',
                    )}
                    disabled={busy}
                    key={color}
                    onClick={() =>
                      setDraft((current) => ({ ...current, color }))
                    }
                    type='button'
                    variant='ghost'
                  >
                    <span
                      aria-hidden='true'
                      className={cn(
                        'size-4 shrink-0 rounded-full',
                        mailLabelColorSwatch(color),
                      )}
                    />
                    <span className='min-w-0 flex-1 truncate'>
                      {colorName(color)}
                    </span>
                    {selected ? (
                      <Check
                        aria-hidden='true'
                        className='size-3.5 shrink-0 text-primary'
                      />
                    ) : null}
                  </Button>
                );
              })}
            </div>
          </fieldset>

          <div className='rounded-xl border border-dashed bg-muted/20 p-3'>
            <p className='mb-2 text-xs text-muted-foreground'>
              {t('labels.preview', { defaultValue: 'Preview' })}
            </p>
            <MailLabelTag
              label={{
                name:
                  draft.name.trim() ||
                  t('labels.previewName', { defaultValue: 'Label name' }),
                color: draft.color,
              }}
              size='md'
            />
          </div>

          <MailManagementFormActions
            editing={Boolean(editingId)}
            busy={busy}
            disabled={!draft.name.trim()}
            submitLabel={t(editingId ? 'labels.save' : 'labels.add', {
              defaultValue: editingId ? 'Save label' : 'Add label',
            })}
            savingLabel={t('labels.saving', { defaultValue: 'Saving…' })}
            cancelLabel={t('labels.cancel', { defaultValue: 'Cancel' })}
            onSubmit={save}
            onCancel={resetDraft}
          />
        </Card>
      </div>

      <Dialog
        onOpenChange={(open) => {
          if (!open && !busy) setLabelToDelete(undefined);
        }}
        open={Boolean(labelToDelete)}
      >
        <DialogContent
          closeLabel={t('labels.close', { defaultValue: 'Close' })}
        >
          <DialogHeader>
            <DialogTitle>
              {t('labels.deleteTitle', { defaultValue: 'Delete label?' })}
            </DialogTitle>
            <DialogDescription>
              {t('labels.deleteDescription', {
                defaultValue:
                  'This deletes the label and removes it from all messages. The messages will not be deleted.',
              })}
            </DialogDescription>
          </DialogHeader>
          {labelToDelete ? (
            <div className='mt-4'>
              <MailLabelTag label={labelToDelete} size='md' />
            </div>
          ) : null}
          {deleteError ? (
            <p role='alert' className='mt-4 text-sm text-destructive'>
              {deleteError}
            </p>
          ) : null}
          <DialogFooter>
            <Button
              disabled={busy}
              onClick={() => setLabelToDelete(undefined)}
              type='button'
              variant='outline'
            >
              {t('labels.cancel', { defaultValue: 'Cancel' })}
            </Button>
            <Button
              disabled={busy}
              onClick={confirmDelete}
              type='button'
              variant='destructive'
            >
              <Trash2 aria-hidden='true' className='size-4' />
              {busy
                ? t('labels.deleting', { defaultValue: 'Deleting…' })
                : t('labels.delete', { defaultValue: 'Delete label' })}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {discard.dialog}
    </>
  );
}

function emptyDraft(): LabelDraft {
  return { name: '', color: DEFAULT_LABEL_COLOR };
}

function compareLabels(left: MailLabel, right: MailLabel): number {
  return left.name.localeCompare(right.name);
}
