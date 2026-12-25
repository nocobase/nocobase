import {
  ListEmpty,
  ListError,
  ListNoResults,
  useToaster,
} from '@nocobase/app-client';
import { mailEditorLabels } from '../lib/mail-editor-labels.js';
import { FileText, PenLine } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import type { ReactElement } from 'react';
import { useTranslation } from '@nocobase/i18n/client';

import { MailRichTextEditor } from './mail-rich-text-editor.js';
import { Button } from './ui/button.js';
import { Card } from './ui/card.js';
import { FieldLabel } from './ui/field.js';
import { Input } from './ui/input.js';
import { plainTextToMailHtml } from '../lib/mail-template.js';
import { mailErrorMessage, type MailTemplate } from '../mail-client.js';
import { useMailClient } from '../runtime.js';
import { MAIL_PLUGIN_NS } from '../namespace.js';
import { MailConfirmDialog } from './mail-confirm-dialog.js';
import { MailFormError } from './mail-form-error.js';
import { MailManagementFormActions } from './mail-management-form-actions.js';
import { MailManagementListItem } from './mail-management-list-item.js';
import { MailManagementListHeader } from './mail-management-list-header.js';
import { MailManagementListLoading } from './mail-management-list-state.js';
import { matchesMailSearch } from '../lib/mail-search.js';
import { useMailDiscardConfirm } from '../hooks/use-mail-discard-confirm.js';
import { useMailEmbeddedImage } from '../hooks/use-mail-embedded-image.js';
import { useReportDirty } from '../hooks/use-report-dirty.js';
import { comparableMailHtml } from '../lib/mail-template.js';

interface TemplateDraft {
  readonly id?: string;
  readonly name: string;
  readonly subject: string;
  readonly text: string;
  readonly html: string;
}

const EMPTY_TEMPLATE: TemplateDraft = {
  name: '',
  subject: '',
  text: '',
  html: '',
};

export interface MailTemplateManagerProps {
  /** Told whether the form holds changes that are not saved, such as to ask before the page moves on. */
  readonly onDirtyChange?: (dirty: boolean) => void;
  /**
   * Offers Use now on each saved template, which writes a message from it, as Mail settings in the Mail workspace does
   * with the shared composer. Without it, the templates are only managed here.
   */
  readonly onUse?: (template: MailTemplate) => void;
}

export function MailTemplateManager({
  onDirtyChange,
  onUse,
}: MailTemplateManagerProps = {}): ReactElement {
  const mail = useMailClient();
  const { t } = useTranslation(MAIL_PLUGIN_NS);
  const toaster = useToaster();
  const uploadImage = useMailEmbeddedImage();
  const [templates, setTemplates] = useState<readonly MailTemplate[]>([]);
  const [draft, setDraft] = useState<TemplateDraft>(EMPTY_TEMPLATE);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [templateToDelete, setTemplateToDelete] = useState<MailTemplate>();
  const [deleteError, setDeleteError] = useState<string>();
  // Until the first read succeeds nothing is known about the templates, so neither a count nor an empty state is shown.
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState<string>();
  const [error, setError] = useState<string>();
  const saved = templates.find((template) => template.id === draft.id);
  const baseline = saved ? templateDraft(saved) : EMPTY_TEMPLATE;
  const dirty =
    draft.name !== baseline.name ||
    draft.subject !== baseline.subject ||
    comparableMailHtml(draft.html) !== comparableMailHtml(baseline.html);
  useReportDirty(dirty, onDirtyChange);
  const discard = useMailDiscardConfirm(dirty);
  const visibleTemplates = templates.filter((template) =>
    matchesMailSearch(query, template.name, template.subject),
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
    void mail
      .listTemplates()
      .then((nextTemplates) => {
        setTemplates([...nextTemplates].sort(compareTemplates));
        setLoaded(true);
        setLoadError(undefined);
      })
      .catch((cause: unknown) => setLoadError(describeError(cause)))
      .finally(() => setLoading(false));
  }, [mail, describeError]);

  useEffect(() => {
    void Promise.resolve().then(refresh);
  }, [refresh]);

  const save = (): void => {
    if (!draft.name.trim() || busy) return;
    setBusy(true);
    setError(undefined);
    void mail
      .saveTemplate(draft)
      .then((template) => {
        // The saved template stays open, ready for another change.
        setTemplates((current) =>
          [...current.filter((item) => item.id !== template.id), template].sort(
            compareTemplates,
          ),
        );
        setDraft(templateDraft(template));
        toaster.show({
          type: 'success',
          title: t('personal.templateSaved', {
            defaultValue: 'Template saved',
          }),
        });
      })
      .catch((cause: unknown) => setError(describeError(cause)))
      .finally(() => setBusy(false));
  };

  const confirmDelete = (): void => {
    const templateId = templateToDelete?.id;
    if (!templateId || busy) return;
    setBusy(true);
    setDeleteError(undefined);
    void mail
      .deleteTemplate(templateId)
      .then(() => {
        if (draft.id === templateId) setDraft(EMPTY_TEMPLATE);
        setTemplateToDelete(undefined);
        refresh();
      })
      .catch((cause: unknown) => setDeleteError(describeError(cause)))
      .finally(() => setBusy(false));
  };

  const selectTemplate = (template: MailTemplate): void => {
    setDraft(templateDraft(template));
    setError(undefined);
  };

  const resetDraft = (): void => {
    setDraft(EMPTY_TEMPLATE);
    setError(undefined);
  };

  if (!loaded && loadError)
    return (
      <ListError description={loadError} onRetry={refresh} retrying={loading} />
    );

  return (
    <>
      <Card className='grid min-h-0 w-full overflow-hidden lg:h-full lg:grid-cols-[18rem_minmax(0,1fr)]'>
        <section className='flex min-h-0 min-w-0 flex-col'>
          <MailManagementListHeader
            clearSearchLabel={t('personal.clearSearch', {
              defaultValue: 'Clear search',
            })}
            count={loaded ? templates.length : undefined}
            newDisabled={busy}
            newLabel={t('templates.new', { defaultValue: 'New template' })}
            onNew={() => discard.confirm(resetDraft)}
            onQueryChange={setQuery}
            query={query}
            searchLabel={t('personal.searchTemplates', {
              defaultValue: 'Search templates',
            })}
            title={t('templates.list', { defaultValue: 'Templates' })}
          />

          {loadError ? (
            <div className='px-3 pb-3'>
              <MailFormError message={loadError} />
            </div>
          ) : null}
          {!loaded || (loading && templates.length === 0) ? (
            <MailManagementListLoading
              label={t('templates.loading', {
                defaultValue: 'Loading templates…',
              })}
            />
          ) : templates.length === 0 ? (
            <ListEmpty
              density='inline'
              description={t('templates.emptyHint', {
                defaultValue: 'Create one to reuse it in the composer.',
              })}
              icon={<FileText aria-hidden='true' />}
              title={t('templates.empty', {
                defaultValue: 'No templates yet.',
              })}
            />
          ) : visibleTemplates.length === 0 ? (
            <ListNoResults density='inline' onClear={() => setQuery('')} />
          ) : (
            <div
              aria-label={t('templates.list', { defaultValue: 'Templates' })}
              className='flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto overscroll-contain px-3 pb-3'
              role='region'
            >
              {visibleTemplates.map((template) => (
                <MailManagementListItem
                  key={template.id}
                  onSelect={() => {
                    if (template.id !== draft.id)
                      discard.confirm(() => selectTemplate(template));
                  }}
                  selected={draft.id === template.id}
                  actions={[
                    ...(onUse
                      ? [
                          {
                            key: 'use',
                            label: t('templates.useNow', {
                              defaultValue: 'Use now',
                            }),
                            onClick: () => onUse(template),
                          },
                        ]
                      : []),
                    {
                      key: 'delete',
                      label: t('templates.delete', {
                        defaultValue: 'Delete template',
                      }),
                      destructive: true,
                      disabled: busy,
                      onClick: () => {
                        setDeleteError(undefined);
                        setTemplateToDelete(template);
                      },
                    },
                  ]}
                  actionsLabel={t('personal.actionsFor', {
                    name: template.name,
                    defaultValue: `Actions for ${template.name}`,
                  })}
                >
                  <span className='min-w-0 flex-1'>
                    <span className='block truncate'>{template.name}</span>
                    <span className='block truncate text-xs font-normal text-muted-foreground'>
                      {template.subject}
                    </span>
                  </span>
                </MailManagementListItem>
              ))}
            </div>
          )}
        </section>
        <section className='flex min-h-0 min-w-0 flex-col border-t lg:border-t-0 lg:border-l'>
          <div className='min-h-0 flex-1 space-y-5 overflow-y-auto p-4'>
            <div className='flex items-center justify-between gap-2'>
              <h2 className='text-base font-semibold'>
                {t(draft.id ? 'templates.edit' : 'templates.new', {
                  defaultValue: draft.id ? 'Edit template' : 'New template',
                })}
              </h2>
              {onUse && saved ? (
                // What is written is the saved template, so unsaved changes are saved first.
                <Button
                  disabled={busy || dirty}
                  onClick={() => onUse(saved)}
                  size='sm'
                  type='button'
                  variant='outline'
                >
                  <PenLine aria-hidden='true' />
                  {t('templates.useNow', { defaultValue: 'Use now' })}
                </Button>
              ) : null}
            </div>
            <MailFormError message={error} />

            <div className='grid gap-2'>
              <FieldLabel htmlFor='mail-template-name' required>
                {t('templates.name', { defaultValue: 'Template name' })}
              </FieldLabel>
              <Input
                aria-required='true'
                disabled={busy}
                id='mail-template-name'
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    name: event.target.value,
                  }))
                }
                placeholder={t('templates.name', {
                  defaultValue: 'Template name',
                })}
                value={draft.name}
              />
            </div>

            <div className='grid gap-2'>
              <label
                className='text-sm font-medium'
                htmlFor='mail-template-subject'
              >
                {t('workspace.subject', { defaultValue: 'Subject' })}
              </label>
              <Input
                disabled={busy}
                id='mail-template-subject'
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    subject: event.target.value,
                  }))
                }
                placeholder={t('workspace.subject', {
                  defaultValue: 'Subject',
                })}
                value={draft.subject}
              />
            </div>

            <div className='grid gap-2'>
              <span
                className='text-sm font-medium'
                id='mail-template-body-label'
              >
                {t('workspace.messageBodyLabel', {
                  defaultValue: 'Message body',
                })}
              </span>
              <MailRichTextEditor
                ariaLabel={t('workspace.messageBodyLabel', {
                  defaultValue: 'Message body',
                })}
                disabled={busy}
                labelledBy='mail-template-body-label'
                labels={mailEditorLabels(t)}
                onChange={(value) =>
                  setDraft((current) => ({
                    ...current,
                    text: value.text,
                    html: value.html,
                  }))
                }
                onUploadImage={uploadImage}
                placeholder={t('workspace.messageBody', {
                  defaultValue: 'Write a message…',
                })}
                value={draft.html}
              />
              <p className='text-xs leading-5 text-muted-foreground'>
                {t('templates.variablesHelp', {
                  defaultValue:
                    'To fill in details of the record you write from, such as the customer’s name, type its field in double braces: {{record.customer.name}}. A detail the record does not have stays as typed.',
                })}
              </p>
            </div>
          </div>
          <MailManagementFormActions
            editing={Boolean(draft.id)}
            busy={busy}
            disabled={!draft.name.trim()}
            submitLabel={t(draft.id ? 'templates.save' : 'templates.add', {
              defaultValue: draft.id ? 'Save template' : 'Add template',
            })}
            savingLabel={t('templates.saving', { defaultValue: 'Saving…' })}
            cancelLabel={t('templates.cancel', { defaultValue: 'Cancel' })}
            onSubmit={save}
            onCancel={resetDraft}
          />
        </section>
      </Card>

      <MailConfirmDialog
        busy={busy}
        busyLabel={t('templates.deleting', { defaultValue: 'Deleting…' })}
        cancelLabel={t('templates.cancel', { defaultValue: 'Cancel' })}
        confirmLabel={t('templates.delete', {
          defaultValue: 'Delete template',
        })}
        description={t('templates.deleteDescription', {
          defaultValue:
            'This permanently deletes the template. This action cannot be undone.',
        })}
        destructive
        error={deleteError}
        onCancel={() => setTemplateToDelete(undefined)}
        onConfirm={confirmDelete}
        open={Boolean(templateToDelete)}
        title={t('templates.deleteTitle', { defaultValue: 'Delete template?' })}
      >
        <p className='text-sm font-medium wrap-anywhere'>
          {templateToDelete?.name}
        </p>
      </MailConfirmDialog>
      {discard.dialog}
    </>
  );
}

function templateDraft(template: MailTemplate): TemplateDraft {
  return {
    id: template.id,
    name: template.name,
    subject: template.subject,
    text: template.text ?? '',
    html: template.html || plainTextToMailHtml(template.text ?? ''),
  };
}

function compareTemplates(left: MailTemplate, right: MailTemplate): number {
  return left.name.localeCompare(right.name);
}
