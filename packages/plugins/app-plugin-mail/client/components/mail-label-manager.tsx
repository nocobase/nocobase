import { useToaster } from '@nocobase/app-client';
import { Check, Tag } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import type { ReactElement } from 'react';
import { useTranslation } from '@nocobase/i18n/client';

import {
  mailErrorMessage,
  type MailLabel,
  type MailLabelColor,
} from '../mail-client.js';
import { notifyMailNavigationChanged } from '../hooks/use-mail-navigation.js';
import { useMailClient } from '../runtime.js';
import { MAIL_PLUGIN_NS } from '../namespace.js';
import { MAIL_LABEL_COLORS, mailLabelColorSwatch } from '../lib/mail-label.js';
import { MailConfirmDialog } from './mail-confirm-dialog.js';
import { MailFormError } from './mail-form-error.js';
import { MailLabelTag } from './mail-label-tag.js';
import { MailManagementFormActions } from './mail-management-form-actions.js';
import { MailManagementListItem } from './mail-management-list-item.js';
import { MailManagementListHeader } from './mail-management-list-header.js';
import {
  MailManagementListEmpty,
  MailManagementListLoading,
  MailManagementListNoMatches,
} from './mail-management-list-state.js';
import { matchesMailSearch } from '../lib/mail-search.js';
import { useMailDiscardConfirm } from '../hooks/use-mail-discard-confirm.js';
import { useReportDirty } from '../hooks/use-report-dirty.js';
import { cn } from '../lib/utils.js';
import { Button } from './ui/button.js';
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
  const [loadError, setLoadError] = useState<string>();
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

  const describeError = useCallback(
    (cause: unknown): string =>
      mailErrorMessage(
        cause,
        t('errors.requestFailed', { defaultValue: 'Mail request failed.' }),
      ),
    [t],
  );

  const refresh = useCallback((): void => {
    setLoading(true);
    setLoadError(undefined);
    void mail
      .listLabels()
      .then((nextLabels) => setLabels([...nextLabels].sort(compareLabels)))
      .catch((cause: unknown) => setLoadError(describeError(cause)))
      .finally(() => setLoading(false));
  }, [mail, describeError]);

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
        notifyMailNavigationChanged();
        // The saved label stays open, ready for another change.
        setEditingId(label.id);
        setDraft({ name: label.name, color: label.color });
        toaster.show({
          type: 'success',
          title: t('personal.labelSaved', { defaultValue: 'Label saved' }),
        });
      })
      .catch((cause: unknown) => setError(describeError(cause)))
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
        notifyMailNavigationChanged();
        if (editingId === label.id) resetDraft();
        setLabelToDelete(undefined);
      })
      .catch((cause: unknown) => setDeleteError(describeError(cause)))
      .finally(() => setBusy(false));
  };

  const colorName = (color: MailLabelColor): string =>
    t(`labels.colors.${color}`, {
      defaultValue: DEFAULT_COLOR_NAMES[color],
    });

  return (
    <>
      <Card className='grid min-h-0 w-full overflow-hidden lg:h-full lg:grid-cols-[18rem_minmax(0,1fr)]'>
        <section className='flex min-h-0 min-w-0 flex-col'>
          <MailManagementListHeader
            clearSearchLabel={t('personal.clearSearch', {
              defaultValue: 'Clear search',
            })}
            count={labels.length}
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

          {loadError ? (
            <div className='px-3 pb-3'>
              <MailFormError message={loadError} />
            </div>
          ) : null}
          {loading && labels.length === 0 ? (
            <MailManagementListLoading
              label={t('labels.loading', { defaultValue: 'Loading labels…' })}
            />
          ) : labels.length === 0 ? (
            <MailManagementListEmpty
              description={t('labels.emptyHint', {
                defaultValue: 'Create one to organize messages visually.',
              })}
              icon={<Tag aria-hidden='true' />}
              title={t('labels.empty', { defaultValue: 'No labels yet.' })}
            />
          ) : visibleLabels.length === 0 ? (
            <MailManagementListNoMatches>
              {t('pages.settings.noMatches', { defaultValue: 'No matches' })}
            </MailManagementListNoMatches>
          ) : (
            <div
              aria-label={t('labels.list', { defaultValue: 'Labels' })}
              className='flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto overscroll-contain px-3 pb-3'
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
                  actions={[
                    {
                      key: 'delete',
                      label: t('labels.delete', {
                        defaultValue: 'Delete label',
                      }),
                      destructive: true,
                      disabled: busy,
                      onClick: () => {
                        setDeleteError(undefined);
                        setLabelToDelete(label);
                      },
                    },
                  ]}
                  actionsLabel={t('personal.actionsFor', {
                    name: label.name,
                    defaultValue: `Actions for ${label.name}`,
                  })}
                >
                  <MailLabelTag label={label} size='md' />
                </MailManagementListItem>
              ))}
            </div>
          )}
        </section>

        <section className='flex min-h-0 min-w-0 flex-col border-t lg:border-t-0 lg:border-l'>
          <div className='min-h-0 flex-1 space-y-5 overflow-y-auto p-4'>
            <h2 className='text-base font-semibold'>
              {t(editingId ? 'labels.edit' : 'labels.new', {
                defaultValue: editingId ? 'Edit label' : 'New label',
              })}
            </h2>
            <MailFormError message={error} />

            <div className='grid gap-2'>
              <label
                className='flex items-center gap-2 text-sm font-medium'
                htmlFor='mail-label-name'
              >
                {t('labels.name', { defaultValue: 'Label name' })}
                <span aria-hidden='true' className='text-destructive'>
                  *
                </span>
              </label>
              <Input
                aria-required='true'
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
                        'min-w-28 justify-start font-normal',
                        selected &&
                          'border-primary bg-primary/5 dark:border-primary',
                      )}
                      disabled={busy}
                      key={color}
                      onClick={() =>
                        setDraft((current) => ({ ...current, color }))
                      }
                      type='button'
                      variant='outline'
                    >
                      <span
                        aria-hidden='true'
                        className={cn(
                          'size-4 shrink-0 rounded-full',
                          mailLabelColorSwatch(color),
                        )}
                      />
                      <span className='min-w-0 flex-1 truncate text-left'>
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

            <div className='grid justify-items-start gap-2'>
              <span className='text-sm font-medium'>
                {t('labels.preview', { defaultValue: 'Preview' })}
              </span>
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
        </section>
      </Card>

      <MailConfirmDialog
        busy={busy}
        busyLabel={t('labels.deleting', { defaultValue: 'Deleting…' })}
        cancelLabel={t('labels.cancel', { defaultValue: 'Cancel' })}
        confirmLabel={t('labels.delete', { defaultValue: 'Delete label' })}
        description={t('labels.deleteDescription', {
          defaultValue:
            'This deletes the label and removes it from all messages. The messages will not be deleted.',
        })}
        destructive
        error={deleteError}
        onCancel={() => setLabelToDelete(undefined)}
        onConfirm={confirmDelete}
        open={Boolean(labelToDelete)}
        title={t('labels.deleteTitle', { defaultValue: 'Delete label?' })}
      >
        {labelToDelete ? (
          <div>
            <MailLabelTag label={labelToDelete} size='md' />
          </div>
        ) : null}
      </MailConfirmDialog>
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
