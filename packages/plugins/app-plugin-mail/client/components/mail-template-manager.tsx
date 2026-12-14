import { useToaster } from '@nocobase/app-client';
import { mailEditorLabels } from '../lib/mail-editor-labels.js';
import { FileText, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import type { ReactElement } from 'react';
import { useTranslation } from '@nocobase/i18n/client';

import { MailRichTextEditor } from './mail-rich-text-editor.js';
import { Button } from './ui/button.js';
import { Card } from './ui/card.js';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from './ui/dialog.js';
import { Input } from './ui/input.js';
import { plainTextToMailHtml } from '../lib/mail-template.js';
import { mailErrorMessage, type MailTemplate } from '../mail-client.js';
import { useMailClient } from '../runtime.js';
import { MAIL_PLUGIN_NS } from '../namespace.js';
import { MailManagementFormActions } from './mail-management-form-actions.js';
import { MailManagementListItem } from './mail-management-list-item.js';
import { MailManagementListHeader } from './mail-management-list-header.js';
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
}

export function MailTemplateManager({
  onDirtyChange,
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
      .listTemplates()
      .then((nextTemplates) =>
        setTemplates([...nextTemplates].sort(compareTemplates)),
      )
      .catch(showError)
      .finally(() => setLoading(false));
  }, [mail, showError]);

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
      .catch(showError)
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

  const selectTemplate = (template: MailTemplate): void => {
    setDraft(templateDraft(template));
    setError(undefined);
  };

  const resetDraft = (): void => {
    setDraft(EMPTY_TEMPLATE);
    setError(undefined);
  };

  return (
    <div className='grid min-h-0 w-full gap-4 lg:h-full lg:grid-cols-[18rem_minmax(0,1fr)]'>
      <Card className='flex min-h-0 flex-col overflow-hidden shadow-sm'>
        <MailManagementListHeader
          clearSearchLabel={t('personal.clearSearch', {
            defaultValue: 'Clear search',
          })}
          count={templates.length}
          icon={<FileText aria-hidden='true' className='size-4' />}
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

        {error ? (
          <p className='border-b border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-destructive'>
            {error}
          </p>
        ) : null}

        {loading ? (
          <p className='p-4 text-sm text-muted-foreground'>
            {t('templates.loading', { defaultValue: 'Loading templates…' })}
          </p>
        ) : templates.length === 0 ? (
          <div className='grid min-h-48 place-items-center p-4 text-center'>
            <div>
              <span className='mx-auto grid size-10 place-items-center rounded-full bg-muted text-muted-foreground'>
                <FileText aria-hidden='true' className='size-4' />
              </span>
              <p className='mt-3 text-sm font-medium'>
                {t('templates.empty', { defaultValue: 'No templates yet.' })}
              </p>
              <p className='mt-1 text-xs text-muted-foreground'>
                {t('templates.emptyHint', {
                  defaultValue: 'Create one to reuse it in the composer.',
                })}
              </p>
            </div>
          </div>
        ) : visibleTemplates.length === 0 ? (
          <p className='p-4 text-sm text-muted-foreground'>
            {t('pages.settings.noMatches', { defaultValue: 'No matches' })}
          </p>
        ) : (
          <div
            aria-label={t('templates.list', { defaultValue: 'Templates' })}
            className='min-h-0 flex-1 divide-y overflow-y-auto overscroll-contain'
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
                actions={
                  <Button
                    aria-label={t('templates.deleteAction', {
                      name: template.name,
                      defaultValue: `Delete ${template.name}`,
                    })}
                    className='size-8 p-0'
                    disabled={busy}
                    onClick={() => {
                      setDeleteError(undefined);
                      setTemplateToDelete(template);
                    }}
                    type='button'
                    variant='ghost'
                  >
                    <Trash2 aria-hidden='true' className='size-3.5' />
                  </Button>
                }
              >
                <span className='grid size-8 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground'>
                  <FileText aria-hidden='true' className='size-4' />
                </span>
                <span className='min-w-0 flex-1'>
                  <span className='block truncate font-medium'>
                    {template.name}
                  </span>
                  <span className='block truncate text-xs text-muted-foreground'>
                    {template.subject}
                  </span>
                </span>
              </MailManagementListItem>
            ))}
          </div>
        )}
      </Card>
      <Card className='min-h-0 space-y-5 overflow-y-auto p-5 shadow-sm'>
        <div className='flex items-start justify-between gap-3'>
          <div>
            <p className='text-xs font-medium tracking-wide text-muted-foreground uppercase'>
              {t('templates.formEyebrow', {
                defaultValue: 'Template setup',
              })}
            </p>
            <h2 className='mt-1 font-semibold'>
              {t(draft.id ? 'templates.edit' : 'templates.new', {
                defaultValue: draft.id ? 'Edit template' : 'New template',
              })}
            </h2>
          </div>
        </div>

        <div className='grid gap-2'>
          <label className='text-sm font-medium' htmlFor='mail-template-name'>
            {t('templates.name', { defaultValue: 'Template name' })}
          </label>
          <Input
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
            placeholder={t('workspace.subject', { defaultValue: 'Subject' })}
            value={draft.subject}
          />
        </div>

        <div className='grid gap-2'>
          <span className='text-sm font-medium' id='mail-template-body-label'>
            {t('workspace.messageBodyLabel', { defaultValue: 'Message body' })}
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
      </Card>

      <Dialog
        open={Boolean(templateToDelete)}
        onOpenChange={(open) => {
          if (!open && !busy) setTemplateToDelete(undefined);
        }}
      >
        <DialogContent
          closeLabel={t('templates.close', { defaultValue: 'Close' })}
        >
          <DialogHeader>
            <DialogTitle>
              {t('templates.deleteTitle', { defaultValue: 'Delete template?' })}
            </DialogTitle>
            <DialogDescription>
              {t('templates.deleteDescription', {
                defaultValue:
                  'This permanently deletes the template. This action cannot be undone.',
              })}
            </DialogDescription>
          </DialogHeader>
          <p className='mt-4 text-sm font-medium break-words'>
            {templateToDelete?.name}
          </p>
          {deleteError ? (
            <p role='alert' className='mt-4 text-sm text-destructive'>
              {deleteError}
            </p>
          ) : null}
          <DialogFooter>
            <Button
              disabled={busy}
              onClick={() => setTemplateToDelete(undefined)}
              type='button'
              variant='outline'
            >
              {t('templates.cancel', { defaultValue: 'Cancel' })}
            </Button>
            <Button
              disabled={busy}
              onClick={confirmDelete}
              type='button'
              variant='destructive'
            >
              <Trash2 aria-hidden='true' className='size-4' />
              {busy
                ? t('templates.deleting', { defaultValue: 'Deleting…' })
                : t('templates.delete', { defaultValue: 'Delete template' })}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {discard.dialog}
    </div>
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
