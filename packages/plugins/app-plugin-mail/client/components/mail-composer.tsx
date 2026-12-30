import { removeQuotedImage } from '../lib/mail-forward-content.js';
import {
  isVisibleMailAttachment,
  uploadedImageContentId,
} from '../../shared/inline-images.js';
import {
  removeEditorImage,
  referencedImageIds,
  normalizeImageId,
  composerImageSources,
} from '../lib/mail-editor-images.js';
import { mailEditorLabels } from '../lib/mail-editor-labels.js';
import { Dialog as DialogPrimitive } from '@base-ui/react/dialog';
import { CircleAlert, Paperclip, X } from 'lucide-react';
import {
  type ComponentProps,
  type ReactElement,
  type ReactNode,
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { useMailComposer } from '../hooks/use-mail-composer.js';
import type { MailComposerComponentProps } from '../contracts/composer.js';
import { formatIdentity } from '../lib/mail-composer-state.js';
import { isPastSchedule } from '../lib/mail-schedule.js';
import type { MailTemplate } from '../mail-client.js';
import { htmlToPlainText, renderMailTemplate } from '../lib/mail-template.js';
import {
  resolveMailTemplateVariables,
  useMailExtensions,
} from '../extensions.js';
import { MailSlotBoundary } from './mail-slot-boundary.js';
import { MailRichTextEditor } from './mail-rich-text-editor.js';
import { MailHtmlBody } from './mail-html-body.js';
import { MailAttachmentItem } from './mail-attachment-item.js';
import { MailConfirmDialog } from './mail-confirm-dialog.js';
import { MailScheduleField } from './mail-schedule-field.js';
import { Alert, AlertTitle } from './ui/alert.js';
import { Button } from './ui/button.js';
import { Dialog, DialogPortal, DialogTitle } from './ui/dialog.js';
import { Checkbox } from './ui/checkbox.js';

import { Input } from './ui/input.js';
import { MailSelect } from './mail-select.js';
export function MailComposer(props: MailComposerComponentProps): ReactElement {
  const fieldId = useId();
  // Not a DialogContent: the composer docks in a corner without a backdrop, so the mail behind it stays in use.
  const Surface = props.inline ? 'section' : DialogPrimitive.Popup;
  const Title = props.inline ? 'h2' : DialogTitle;
  const { templateVariables } = props;
  const extensions = useMailExtensions();
  const toolbarItems = extensions.slots.composeToolbar.list();
  const mobile = useSyncExternalStore(
    subscribeToMobileLayout,
    isMobileLayout,
    () => false,
  );
  const {
    restoreDraft,
    discardRecovery,
    t,
    error,
    recipientErrors,
    recipientToRef,
    recipientCcRef,
    recipientBccRef,
    validateRecipient,
    composer,
    setComposer,
    composerAccountId,
    identityId,
    setIdentityId,
    ccVisible,
    setCcVisible,
    bccVisible,
    setBccVisible,
    scheduleEnabled,
    setScheduleEnabled,
    signatures,
    signaturesLoaded,
    signatureId,
    selectSignature,
    applyTemplate,
    sending,
    draftSaveStatus,
    setDraftSaveStatus,
    recoveryOffer,
    templates,
    uploading,
    composeAttachments,
    setComposeAttachments,
    retainedAttachments,
    setRetainedAttachments,
    attachmentInputRef,
    sendableComposerIdentities,
    composerCanSend,
    composerCanDraft,
    autoSaving,
    saveComposer,
    closeComposer,
    sendComposer,
    emptySubjectPending,
    confirmEmptySubject,
    cancelEmptySubject,
    uploadComposerAttachments,
    uploadInlineImage,
    composerHasRequiredContent,
    composerHasUnsavedChanges,
  } = useMailComposer(props);
  const bodyImageIds = referencedImageIds(
    (composer?.html ?? '') + (composer?.forwardQuote?.html ?? ''),
  );
  const visibleUploads = composeAttachments.filter(
    (attachment) =>
      !bodyImageIds.has(
        normalizeImageId(uploadedImageContentId(attachment.id)),
      ),
  );
  const forwarded =
    composer?.forwardedAttachments?.filter(isVisibleMailAttachment) ?? [];
  const visibleRetained = retainedAttachments.filter(
    (attachment) => !attachment.inline,
  );
  const [pendingTemplate, setPendingTemplate] = useState<MailTemplate>();
  const templateRequestRef = useRef(0);
  const renderTemplate = (
    template: MailTemplate,
    keepSignature = false,
  ): void => {
    const request = ++templateRequestRef.current;
    // Registered variables first; a `templateVariables` prop of the same key wins.
    void resolveMailTemplateVariables(extensions, {
      accountId: composerAccountId,
      to: composer?.to ?? '',
    }).then((registered) => {
      // A template chosen later wins, however long the variables of this one took.
      if (request !== templateRequestRef.current) return;
      applyTemplate(
        renderMailTemplate(template, { ...registered, ...templateVariables }),
        keepSignature,
      );
    });
  };
  // A template the composer opens with fills it once the signatures are known, and keeps the signature.
  const initialTemplateRef = useRef(props.request.template);
  useEffect(() => {
    const template = initialTemplateRef.current;
    if (!signaturesLoaded || !template) return;
    initialTemplateRef.current = undefined;
    renderTemplate(template, true);
  });
  const removeAttachmentLabel = (fileName: string): string =>
    t('workspace.removeAttachment', {
      fileName,
      defaultValue: 'Remove {{fileName}}',
    }).replace('{{fileName}}', fileName);
  const pastScheduleText = t('workspace.scheduledAtPast', {
    defaultValue: 'Choose a send time in the future.',
  });
  const schedulePast = isPastSchedule(composer?.scheduledAt ?? '');
  const senderOptions =
    props.senderSelection?.options ??
    sendableComposerIdentities.map((identity) => ({
      accountId: composerAccountId,
      identity,
    }));
  return (
    <>
      <ComposerFrame
        inline={props.inline}
        open={Boolean(composer) && props.active !== false}
        modal={mobile}
        disablePointerDismissal
        onOpenChange={(open, event) => {
          if (!open) {
            if (event.reason === 'outside-press' || sending || uploading) {
              event.cancel();
              return;
            }
            closeComposer();
          }
        }}
      >
        {composer ? (
          <Surface
            {...(props.inline ? {} : { initialFocus: recipientToRef })}
            aria-label={t('workspace.composerTitle', {
              defaultValue: 'New message',
            })}
            className={
              props.inline
                ? 'flex min-h-0 flex-col overflow-hidden rounded-xl border bg-background'
                : 'fixed inset-0 z-50 flex h-svh w-full flex-col overflow-hidden bg-popover text-popover-foreground shadow-lg outline-none sm:inset-auto sm:right-5 sm:bottom-5 sm:h-auto sm:max-h-[calc(100svh-2.5rem)] sm:w-[min(42rem,calc(100vw-2.5rem))] sm:rounded-xl sm:border'
            }
          >
            <header className='flex shrink-0 items-center border-b px-4 py-3'>
              <Title className='font-heading text-lg font-semibold'>
                {t(`workspace.composer.${composer.mode}`, {
                  defaultValue:
                    composer.mode === 'reply'
                      ? 'Reply'
                      : composer.mode === 'forward'
                        ? 'Forward'
                        : composer.mode === 'edit'
                          ? 'Edit draft'
                          : 'New message',
                })}
              </Title>
              {!props.inline ? (
                <Button
                  aria-label={t('workspace.closeComposer', {
                    defaultValue: 'Close composer',
                  })}
                  className='ml-auto'
                  size='icon-sm'
                  disabled={sending || uploading}
                  onClick={() => closeComposer()}
                  variant='ghost'
                >
                  <X />
                </Button>
              ) : null}
            </header>
            {error ? (
              <div className='shrink-0 px-4 pt-4'>
                <Alert variant='destructive'>
                  <CircleAlert aria-hidden='true' />
                  <AlertTitle className='max-h-28 overflow-y-auto wrap-anywhere'>
                    {error}
                  </AlertTitle>
                </Alert>
              </div>
            ) : null}
            <div className='min-h-0 flex-1 space-y-3 overflow-y-auto p-4'>
              {recoveryOffer ? (
                <Alert data-tone='info' role='status'>
                  <AlertTitle>
                    {t('workspace.recoveryAvailable', {
                      defaultValue: 'An unfinished message can be restored.',
                    })}
                  </AlertTitle>
                  <div className='mt-1 flex gap-2'>
                    <Button onClick={restoreDraft} type='button'>
                      {t('workspace.restoreDraft', {
                        defaultValue: 'Restore',
                      })}
                    </Button>
                    <Button
                      onClick={discardRecovery}
                      type='button'
                      variant='outline'
                    >
                      {t('workspace.discardRecovery', {
                        defaultValue: 'Discard',
                      })}
                    </Button>
                  </div>
                </Alert>
              ) : null}

              <div className='flex flex-wrap items-end gap-2'>
                <div className='grid min-w-0 flex-1 gap-2 text-sm font-medium'>
                  <span id={`${fieldId}-from`}>
                    {t('workspace.from', { defaultValue: 'From address' })}
                  </span>
                  <MailSelect
                    aria-labelledby={`${fieldId}-from`}
                    disabled={senderOptions.length === 0}
                    onValueChange={(next) => {
                      const selected = senderOptions.find(
                        ({ accountId, identity }) =>
                          (props.senderSelection
                            ? JSON.stringify([accountId, identity.id])
                            : identity.id) === next,
                      );
                      if (!selected) return;
                      if (props.senderSelection) {
                        props.senderSelection.onChange(
                          selected.accountId,
                          selected.identity.id,
                        );
                      } else setIdentityId(selected.identity.id);
                    }}
                    options={senderOptions.map(({ accountId, identity }) => ({
                      value: props.senderSelection
                        ? JSON.stringify([accountId, identity.id])
                        : identity.id,
                      label: formatIdentity(identity),
                    }))}
                    placeholder={t('workspace.noSenders', {
                      defaultValue: 'No sender addresses available',
                    })}
                    value={
                      props.senderSelection && identityId
                        ? JSON.stringify([composerAccountId, identityId])
                        : identityId
                    }
                  />
                </div>
              </div>
              <div className='space-y-2'>
                <div className='flex items-center gap-2'>
                  <Input
                    disabled={sending}
                    aria-label={t('workspace.to', { defaultValue: 'TO' })}
                    className='min-w-0 flex-1'
                    id={`${fieldId}-to`}
                    ref={recipientToRef}
                    aria-invalid={Boolean(recipientErrors.to)}
                    aria-describedby={
                      recipientErrors.to ? `${fieldId}-to-error` : undefined
                    }
                    onBlur={() => validateRecipient('to')}
                    onChange={(event) =>
                      setComposer((current) =>
                        current
                          ? { ...current, to: event.target.value }
                          : current,
                      )
                    }
                    placeholder={t('workspace.to', { defaultValue: 'TO' })}
                    value={composer.to}
                  />
                  <div className='flex shrink-0 items-center gap-1'>
                    <Button
                      aria-controls={`${fieldId}-cc`}
                      aria-expanded={ccVisible}
                      aria-pressed={ccVisible}
                      className='px-1.5 font-normal text-muted-foreground aria-expanded:bg-transparent aria-expanded:hover:bg-muted'
                      onClick={() => setCcVisible((visible) => !visible)}
                      type='button'
                      variant='ghost'
                    >
                      {t('workspace.showCc', { defaultValue: 'Cc' })}
                    </Button>
                    <Button
                      aria-controls={`${fieldId}-bcc`}
                      aria-expanded={bccVisible}
                      aria-pressed={bccVisible}
                      className='px-1.5 font-normal text-muted-foreground aria-expanded:bg-transparent aria-expanded:hover:bg-muted'
                      onClick={() => setBccVisible((visible) => !visible)}
                      type='button'
                      variant='ghost'
                    >
                      {t('workspace.showBcc', { defaultValue: 'Bcc' })}
                    </Button>
                  </div>
                </div>
                {recipientErrors.to ? (
                  <p
                    id={`${fieldId}-to-error`}
                    className='text-sm text-destructive'
                    role='alert'
                  >
                    {recipientErrors.to}
                  </p>
                ) : null}
                {ccVisible ? (
                  <div>
                    <Input
                      disabled={sending}
                      aria-label={t('workspace.cc', { defaultValue: 'CC' })}
                      id={`${fieldId}-cc`}
                      ref={recipientCcRef}
                      aria-invalid={Boolean(recipientErrors.cc)}
                      aria-describedby={
                        recipientErrors.cc ? `${fieldId}-cc-error` : undefined
                      }
                      onBlur={() => validateRecipient('cc')}
                      onChange={(event) =>
                        setComposer((current) =>
                          current
                            ? { ...current, cc: event.target.value }
                            : current,
                        )
                      }
                      placeholder={t('workspace.cc', { defaultValue: 'CC' })}
                      value={composer.cc}
                    />
                    {recipientErrors.cc ? (
                      <p
                        id={`${fieldId}-cc-error`}
                        className='text-sm text-destructive'
                        role='alert'
                      >
                        {recipientErrors.cc}
                      </p>
                    ) : null}
                  </div>
                ) : null}
                {bccVisible ? (
                  <div>
                    <Input
                      disabled={sending}
                      aria-label={t('workspace.bcc', { defaultValue: 'BCC' })}
                      id={`${fieldId}-bcc`}
                      ref={recipientBccRef}
                      aria-invalid={Boolean(recipientErrors.bcc)}
                      aria-describedby={
                        recipientErrors.bcc ? `${fieldId}-bcc-error` : undefined
                      }
                      onBlur={() => validateRecipient('bcc')}
                      onChange={(event) =>
                        setComposer((current) =>
                          current
                            ? { ...current, bcc: event.target.value }
                            : current,
                        )
                      }
                      placeholder={t('workspace.bcc', { defaultValue: 'BCC' })}
                      value={composer.bcc}
                    />
                    {recipientErrors.bcc ? (
                      <p
                        id={`${fieldId}-bcc-error`}
                        className='text-sm text-destructive'
                        role='alert'
                      >
                        {recipientErrors.bcc}
                      </p>
                    ) : null}
                  </div>
                ) : null}
              </div>
              <Input
                disabled={sending}
                aria-label={t('workspace.subject', {
                  defaultValue: 'Subject',
                })}
                onChange={(event) =>
                  setComposer((current) =>
                    current
                      ? { ...current, subject: event.target.value }
                      : current,
                  )
                }
                placeholder={t('workspace.subject', {
                  defaultValue: 'Subject',
                })}
                value={composer.subject}
              />
              <MailRichTextEditor
                disabled={sending || uploading}
                onUploadImage={uploadInlineImage}
                imageSources={composerImageSources(
                  composerAccountId,
                  composer.draftMessageId,
                  composeAttachments,
                  retainedAttachments,
                )}
                ariaLabel={t('workspace.messageBodyLabel', {
                  defaultValue: 'Message body',
                })}
                insertActions={{
                  signature: {
                    label: t('workspace.signature', {
                      defaultValue: 'Signature',
                    }),
                    options: [
                      ...(signatures.some((signature) => signature.isDefault)
                        ? [
                            {
                              id: '',
                              label: t('workspace.defaultSignature', {
                                defaultValue: 'Default signature',
                              }),
                            },
                          ]
                        : []),
                      {
                        id: '__none__',
                        label: t('workspace.noSignature', {
                          defaultValue: 'No signature',
                        }),
                      },
                      ...signatures.map((signature) => ({
                        id: signature.id,
                        label: signature.name,
                      })),
                    ],
                    onSelect: (nextSignatureId) =>
                      selectSignature(signatures, nextSignatureId),
                    selectedId: signatureId,
                  },
                  template: {
                    label: t('workspace.template', {
                      defaultValue: 'Template',
                    }),
                    emptyLabel: t('templates.empty', {
                      defaultValue: 'No templates yet',
                    }),
                    options: templates.map((template) => ({
                      id: template.id,
                      label: template.name,
                    })),
                    onSelect: (templateId) => {
                      const template = templates.find(
                        (item) => item.id === templateId,
                      );
                      if (!template) return;
                      const hasExistingContent = Boolean(
                        composer?.subject.trim() ||
                        composer?.text.trim() ||
                        composer?.html.trim(),
                      );
                      if (hasExistingContent) setPendingTemplate(template);
                      else renderTemplate(template);
                    },
                  },
                }}
                labels={mailEditorLabels(t)}
                onChange={(value) => {
                  setComposer((current) =>
                    current
                      ? { ...current, text: value.text, html: value.html }
                      : current,
                  );
                }}
                placeholder={t('workspace.messageBody', {
                  defaultValue: 'Write a message…',
                })}
                value={composer.html}
              />
              {toolbarItems.length > 0 ? (
                <div
                  data-slot='mail-compose-toolbar'
                  className='flex flex-wrap items-center gap-2'
                >
                  {toolbarItems.map((item) => (
                    <MailSlotBoundary key={item.name}>
                      <item.component
                        accountId={composerAccountId}
                        state={{
                          mode: composer.mode,
                          to: composer.to,
                          cc: composer.cc,
                          bcc: composer.bcc,
                          subject: composer.subject,
                          text: composer.text,
                          html: composer.html,
                        }}
                        disabled={sending || uploading}
                        insertText={(text) =>
                          setComposer((current) =>
                            current
                              ? {
                                  ...current,
                                  text: current.text
                                    ? `${current.text}\n${text}`
                                    : text,
                                  html: `${current.html}<p>${escapeComposerText(text)}</p>`,
                                }
                              : current,
                          )
                        }
                        insertHtml={(html) =>
                          setComposer((current) =>
                            current
                              ? {
                                  ...current,
                                  text: [current.text, htmlToPlainText(html)]
                                    .filter(Boolean)
                                    .join('\n'),
                                  html: `${current.html}${html}`,
                                }
                              : current,
                          )
                        }
                      />
                    </MailSlotBoundary>
                  ))}
                </div>
              ) : null}
              {composer.forwardQuote ? (
                <section className='rounded-lg border p-3'>
                  <div className='flex items-center justify-between gap-2'>
                    <p className='text-sm font-medium text-muted-foreground'>
                      {t(
                        composer.forwardQuote.kind === 'reply'
                          ? 'workspace.quotedMessage'
                          : 'workspace.forwardedMessage',
                        {
                          defaultValue:
                            composer.forwardQuote.kind === 'reply'
                              ? 'Quoted message'
                              : 'Forwarded message',
                        },
                      )}
                    </p>
                    <Button
                      aria-label={t('workspace.removeQuote', {
                        defaultValue: 'Remove quoted content',
                      })}
                      title={t('workspace.removeQuote', {
                        defaultValue: 'Remove quoted content',
                      })}
                      className='text-muted-foreground'
                      size='icon-sm'
                      disabled={sending || uploading}
                      onClick={() =>
                        setComposer((current) =>
                          current
                            ? {
                                ...current,
                                removedForwardQuote: current.forwardQuote,
                                forwardQuote: undefined,
                              }
                            : current,
                        )
                      }
                      type='button'
                      variant='ghost'
                    >
                      <X aria-hidden='true' />
                    </Button>
                  </div>
                  <MailHtmlBody
                    message={composer.forwardQuote}
                    collapseQuotes={false}
                    title={t(
                      composer.forwardQuote.kind === 'reply'
                        ? 'workspace.quotedMessage'
                        : 'workspace.forwardedMessage',
                      {
                        defaultValue:
                          composer.forwardQuote.kind === 'reply'
                            ? 'Quoted message'
                            : 'Forwarded message',
                      },
                    )}
                  />
                </section>
              ) : composer.removedForwardQuote ? (
                <Button
                  className='self-start text-muted-foreground'
                  disabled={sending || uploading}
                  onClick={() =>
                    setComposer((current) =>
                      current
                        ? {
                            ...current,
                            forwardQuote: current.removedForwardQuote,
                            removedForwardQuote: undefined,
                          }
                        : current,
                    )
                  }
                  type='button'
                  variant='ghost'
                >
                  {t('workspace.restoreQuote', {
                    defaultValue: 'Restore quoted content',
                  })}
                </Button>
              ) : null}
              <div className='space-y-2'>
                <input
                  className='sr-only'
                  multiple
                  onChange={(event) =>
                    uploadComposerAttachments(event.target.files)
                  }
                  ref={attachmentInputRef}
                  type='file'
                />
                <Button
                  disabled={sending || uploading}
                  onClick={() => attachmentInputRef.current?.click()}
                  type='button'
                  variant='outline'
                >
                  <Paperclip aria-hidden='true' />
                  {uploading
                    ? t('workspace.uploadingAttachment', {
                        defaultValue: 'Uploading…',
                      })
                    : t('workspace.addAttachment', {
                        defaultValue: 'Add attachment',
                      })}
                </Button>
                {forwarded.length > 0 ||
                visibleRetained.length > 0 ||
                visibleUploads.length > 0 ? (
                  <ul className='flex min-w-0 flex-wrap gap-2'>
                    {forwarded.map((attachment) => (
                      <MailAttachmentItem
                        key={attachment.id}
                        fileName={attachment.fileName}
                        size={attachment.size}
                      />
                    ))}
                    {visibleRetained.map((attachment) => (
                      <MailAttachmentItem
                        disabled={sending || uploading}
                        fileName={attachment.fileName}
                        key={attachment.id}
                        onRemove={() => {
                          setRetainedAttachments((current) =>
                            current.filter((item) => item.id !== attachment.id),
                          );
                          setComposer((current) =>
                            current
                              ? {
                                  ...current,
                                  html: removeEditorImage(
                                    current.html,
                                    attachment.contentId,
                                  ),
                                  forwardQuote: removeQuotedImage(
                                    current.forwardQuote,
                                    attachment.contentId,
                                  ),
                                }
                              : current,
                          );
                        }}
                        removeLabel={removeAttachmentLabel(attachment.fileName)}
                        size={attachment.size}
                      />
                    ))}
                    {visibleUploads.map((attachment) => (
                      <MailAttachmentItem
                        disabled={sending || uploading}
                        fileName={attachment.fileName}
                        key={attachment.id}
                        onRemove={() => {
                          setComposeAttachments((current) =>
                            current.filter((item) => item.id !== attachment.id),
                          );
                          setComposer((current) =>
                            current
                              ? {
                                  ...current,
                                  html: removeEditorImage(
                                    current.html,
                                    uploadedImageContentId(attachment.id),
                                  ),
                                  forwardQuote: removeQuotedImage(
                                    current.forwardQuote,
                                    uploadedImageContentId(attachment.id),
                                  ),
                                }
                              : current,
                          );
                        }}
                        removeLabel={removeAttachmentLabel(attachment.fileName)}
                        size={attachment.size}
                      />
                    ))}
                  </ul>
                ) : null}
              </div>
              <div className='space-y-2'>
                <label className='flex items-center gap-2 text-sm text-muted-foreground'>
                  <Checkbox
                    checked={scheduleEnabled}
                    disabled={sending || uploading}
                    onCheckedChange={(checked) => {
                      const enabled = checked === true;
                      setScheduleEnabled(enabled);
                      setDraftSaveStatus('idle');
                      if (!enabled) {
                        setComposer((current) =>
                          current ? { ...current, scheduledAt: '' } : current,
                        );
                      }
                    }}
                  />
                  {t('workspace.scheduleSendToggle', {
                    defaultValue: 'Schedule send',
                  })}
                </label>
                {scheduleEnabled ? (
                  <MailScheduleField
                    disabled={sending}
                    error={
                      // Sending says the same above the fields.
                      schedulePast && error !== pastScheduleText
                        ? pastScheduleText
                        : undefined
                    }
                    label={t('workspace.scheduledAt', {
                      defaultValue: 'Send time',
                    })}
                    onChange={(scheduledAt) => {
                      setDraftSaveStatus('idle');
                      setComposer((current) =>
                        current ? { ...current, scheduledAt } : current,
                      );
                    }}
                    value={composer.scheduledAt}
                  />
                ) : null}
              </div>
            </div>
            <footer className='flex shrink-0 flex-wrap items-center gap-2 border-t bg-muted/30 px-4 py-3'>
              <span
                className='mr-auto text-xs text-muted-foreground'
                role='status'
              >
                {draftSaveStatus === 'saving'
                  ? t('workspace.draftSaving', { defaultValue: 'Saving…' })
                  : draftSaveStatus === 'failed'
                    ? t('workspace.draftSaveFailed', {
                        defaultValue: 'Draft not saved',
                      })
                    : composerHasUnsavedChanges
                      ? t('workspace.draftPending', {
                          defaultValue: 'Unsaved changes',
                        })
                      : draftSaveStatus === 'saved'
                        ? t('workspace.draftSaved', {
                            defaultValue: 'Draft saved',
                          })
                        : null}
              </span>

              <Button
                disabled={
                  !composerCanDraft ||
                  !identityId ||
                  sending ||
                  uploading ||
                  autoSaving ||
                  Boolean(recoveryOffer)
                }
                onClick={() => saveComposer(true)}
                variant='outline'
              >
                {t('workspace.saveDraft', { defaultValue: 'Save draft' })}
              </Button>

              {!props.inline ? (
                <Button
                  disabled={sending || uploading}
                  onClick={() => closeComposer()}
                  variant='outline'
                >
                  {t('workspace.cancel', { defaultValue: 'Cancel' })}
                </Button>
              ) : null}

              {props.allowBulkSend ? (
                <Button
                  disabled={
                    !composerCanSend ||
                    !identityId ||
                    !composerHasRequiredContent ||
                    sending ||
                    uploading ||
                    Boolean(composer.cc.trim() || composer.bcc.trim())
                  }
                  onClick={() => sendComposer('bulk')}
                  variant='outline'
                >
                  {t('dev.sendHub.sendSeparately', {
                    defaultValue: 'Send separately',
                  })}
                </Button>
              ) : null}
              <Button
                disabled={
                  !composerCanSend ||
                  !identityId ||
                  !composerHasRequiredContent ||
                  sending ||
                  uploading
                }
                onClick={() => sendComposer()}
              >
                {sending
                  ? t('workspace.sending', { defaultValue: 'Sending…' })
                  : composer.scheduledAt
                    ? t('workspace.scheduleSend', {
                        defaultValue: 'Schedule send',
                      })
                    : t('workspace.send', { defaultValue: 'Send' })}
              </Button>
              {props.allowBulkSend ? (
                <p className='w-full text-xs text-muted-foreground'>
                  {composer.cc.trim() || composer.bcc.trim()
                    ? t('dev.sendHub.bulkNoCopies', {
                        defaultValue:
                          'Separate sending does not support Cc or Bcc. Clear them to send separately.',
                      })
                    : t('dev.sendHub.bulkHelp', {
                        defaultValue:
                          'Send separately creates an independent message for each recipient (up to 100); duplicate addresses are removed.',
                      })}
                </p>
              ) : null}
            </footer>
            {/* Inside the window, so its dialogs stack above it and Escape closes only the question. */}
            <MailConfirmDialog
              cancelLabel={t('workspace.cancel', { defaultValue: 'Cancel' })}
              confirmLabel={
                composer.scheduledAt
                  ? t('workspace.scheduleSend', {
                      defaultValue: 'Schedule send',
                    })
                  : t('workspace.send', { defaultValue: 'Send' })
              }
              onCancel={cancelEmptySubject}
              onConfirm={confirmEmptySubject}
              open={emptySubjectPending}
              title={t('workspace.emptySubjectConfirm', {
                defaultValue: 'Send this message without a subject?',
              })}
            />
            <MailConfirmDialog
              cancelLabel={t('workspace.cancel', { defaultValue: 'Cancel' })}
              confirmLabel={t('workspace.applyTemplate', {
                defaultValue: 'Apply template',
              })}
              onCancel={() => setPendingTemplate(undefined)}
              onConfirm={() => {
                if (!pendingTemplate) return;
                setPendingTemplate(undefined);
                renderTemplate(pendingTemplate);
              }}
              open={Boolean(pendingTemplate)}
              title={t('workspace.templateReplaceConfirm', {
                defaultValue: 'Replace the existing subject and message body?',
              })}
            />
          </Surface>
        ) : null}
      </ComposerFrame>
    </>
  );
}

function isMobileLayout(): boolean {
  return (
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(max-width: 639px)').matches
  );
}
function subscribeToMobileLayout(notify: () => void): () => void {
  if (typeof window.matchMedia !== 'function') return () => undefined;
  const media = window.matchMedia('(max-width: 639px)');
  media.addEventListener('change', notify);
  return () => media.removeEventListener('change', notify);
}

function ComposerFrame({
  inline,
  children,
  ...props
}: ComponentProps<typeof Dialog> & {
  readonly inline?: boolean;
  readonly children: ReactNode;
}): ReactElement {
  if (inline) return <>{children}</>;
  return (
    <Dialog {...props}>
      <DialogPortal>{children}</DialogPortal>
    </Dialog>
  );
}

function escapeComposerText(text: string): string {
  return text.replace(
    /[&<>"']/gu,
    (character) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[
        character
      ] ?? character,
  );
}
