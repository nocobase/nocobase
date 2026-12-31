import { mailErrorDescription } from '../lib/mail-error-description.js';
import { useCan } from '@nocobase/app-plugin-authorization/client';
import { MAIL_ACCESS } from '../../shared/access.js';
import {
  notifyComposerCompletion,
  reportComposerCompletionError,
} from '../lib/mail-composer-completion.js';
import {
  writePendingDelivery,
  clearPendingDelivery,
} from '../lib/mail-pending-delivery.js';
import {
  createUuid,
  ApiClientError,
  resolveAppUrl,
} from '@nocobase/app-client';
import { uploadedImageContentId } from '../../shared/inline-images.js';
import { parseMailboxList } from '../../shared/addresses.js';
import type { Dispatch, SetStateAction, RefObject } from 'react';
import { useTranslation } from '@nocobase/i18n/client';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  buildComposerInput,
  buildDraftComposerInput,
  clearComposerRecovery,
  composerFingerprint,
  findProviderCapabilities,
  parseAddressList,
  readComposerRecovery,
  replaceComposerSignature,
  writeComposerRecovery,
  type ComposerRecoverySnapshot,
} from '../lib/mail-composer-state.js';
import type {
  ComposerState,
  MailComposerProps,
  MailComposerCompletionDetails,
} from '../contracts/composer.js';
import {
  mailErrorMessage,
  type MailBulkComposeInput,
  type MailIdentity,
  type MailMessage,
  type MailOutboundAttachmentView,
  type MailSignature,
  type MailTemplate,
} from '../mail-client.js';
import { isPastSchedule } from '../lib/mail-schedule.js';
import {
  hasDataImages,
  inlineDataImages,
  normalizeImageId,
  referencedImageIds,
} from '../lib/mail-editor-images.js';
import { MAIL_PLUGIN_NS } from '../namespace.js';
import { useMailClient } from '../runtime.js';
const AUTO_SAVE_DELAY_MS = 2_000;
const AUTO_SAVE_MAX_WAIT_MS = 10_000;
type RecipientField = 'to' | 'cc' | 'bcc';
export function useMailComposer({
  request,
  allowBulkSend = false,
  senderSelection,
  accounts,
  providers,
  onClose,
  onComplete,
  onCompletionError,
}: MailComposerProps): MailComposerController {
  const { t } = useTranslation(MAIL_PLUGIN_NS);
  const mail = useMailClient();
  const complete = useCallback(
    (...args: Parameters<MailComposerProps['onComplete']>): void => {
      notifyComposerCompletion(onComplete, onCompletionError, ...args);
    },
    [onComplete, onCompletionError],
  );
  const [error, setError] = useState<string>();
  // The reported recipient fields, each with the value its message is about; a field without a message has no entry.
  const [reportedRecipients, setReportedRecipients] = useState<
    Partial<Record<RecipientField, { value: string; message: string }>>
  >({});
  const recipientToRef = useRef<HTMLInputElement>(null);
  const recipientCcRef = useRef<HTMLInputElement>(null);
  const recipientBccRef = useRef<HTMLInputElement>(null);
  const [focusRecipient, setFocusRecipient] = useState<{
    field: RecipientField;
  }>();

  // oxlint-disable-next-line react/hook-use-state -- Keep the initial value for this mount.
  const [initialRecovery] = useState(() =>
    request.value.mode === 'new'
      ? readComposerRecovery(request.accountId)
      : undefined,
  );
  const [composer, setComposer] = useState<ComposerState | undefined>(
    request.value,
  );
  const composerAccountId = request.accountId;
  const [composerIdentities, setComposerIdentities] = useState<
    readonly MailIdentity[]
  >([]);
  const [localIdentityId, setLocalIdentityId] = useState('');
  const identityId = senderSelection?.identityId ?? localIdentityId;
  const setIdentityId = (id: string): void => {
    if (senderSelection) senderSelection.onChange(composerAccountId, id);
    else setLocalIdentityId(id);
  };
  const [ccVisible, setCcVisible] = useState(Boolean(request.value.cc.trim()));
  const [bccVisible, setBccVisible] = useState(
    Boolean(request.value.bcc.trim()),
  );
  useEffect(() => {
    if (focusRecipient) {
      const ref =
        focusRecipient.field === 'to'
          ? recipientToRef
          : focusRecipient.field === 'cc'
            ? recipientCcRef
            : recipientBccRef;
      ref.current?.focus();
    }
  }, [focusRecipient]);
  // An address that cannot be read; an empty To is only missing once the person sends (`submitComposer`).
  const recipientError = (
    field: RecipientField,
    bulk = false,
  ): string | undefined => {
    const value = composer?.[field] ?? '';
    const parsed = parseMailboxList(
      value,
      bulk && field === 'to' ? Infinity : 100,
    );
    if (parsed.issues.length)
      return t('workspace.invalidRecipient', {
        value: (parsed.issues[0]?.input ?? value).slice(0, 160),
      });
    return undefined;
  };
  const reportRecipients = (
    messages: Partial<Record<RecipientField, string | undefined>>,
  ): void =>
    setReportedRecipients((current) => {
      const next = { ...current };
      for (const field of ['to', 'cc', 'bcc'] as const) {
        if (!(field in messages)) continue;
        const message = messages[field];
        if (message) next[field] = { value: composer?.[field] ?? '', message };
        else delete next[field];
      }
      return next;
    });
  const validateRecipient = (field: RecipientField): void => {
    // Leaving a field as it was reported keeps the message, such as a send's "add a recipient".
    if (reportedRecipients[field]?.value === composer?.[field]) return;
    reportRecipients({ [field]: recipientError(field) });
  };
  // Editing a reported field checks it again, so the message leaves once the address is right. The first address typed
  // after a send without one is not checked until the person leaves the field, as in a field never reported.
  const editedRecipients = (['to', 'cc', 'bcc'] as const).filter((field) => {
    const reported = reportedRecipients[field];
    return composer && reported && reported.value !== composer[field];
  });
  if (editedRecipients.length > 0)
    reportRecipients(
      Object.fromEntries(
        editedRecipients.map((field) => [
          field,
          parseAddressList(reportedRecipients[field]?.value ?? '').length > 0
            ? recipientError(field)
            : undefined,
        ]),
      ),
    );
  const recipientErrors = Object.fromEntries(
    (['to', 'cc', 'bcc'] as const).map((field) => [
      field,
      reportedRecipients[field]?.message,
    ]),
  );
  const [scheduleEnabled, setScheduleEnabled] = useState(
    Boolean(request.value.scheduledAt),
  );
  const [signatures, setSignatures] = useState<readonly MailSignature[]>([]);
  // Whether the account's signatures have loaded, or failed to, so a template the composer opens with keeps one.
  const [signaturesLoaded, setSignaturesLoaded] = useState(false);
  const [signatureId, setSignatureId] = useState(
    initialRecovery?.signatureId ?? '',
  );
  const [sending, setSending] = useState(false);
  // A send without a subject waiting for the person to confirm it, in the mode it was asked for.
  const [pendingSend, setPendingSend] = useState<'normal' | 'bulk'>();
  const [autoSaving, setAutoSaving] = useState(false);
  const [draftSaveStatus, setDraftSaveStatus] = useState<
    'idle' | 'saving' | 'saved' | 'failed'
  >('idle');
  const [recoveryOffer, setRecoveryOffer] = useState<
    ComposerRecoverySnapshot | undefined
  >(initialRecovery);
  const [templates, setTemplates] = useState<readonly MailTemplate[]>([]);
  const [uploading, setUploading] = useState(false);
  const [composeAttachments, setComposeAttachments] = useState<
    readonly MailOutboundAttachmentView[]
  >(request.uploads ?? []);
  const [retainedAttachments, setRetainedAttachments] = useState<
    ReadonlyArray<MailMessage['attachments'][number]>
  >(request.attachments);
  const attachmentInputRef = useRef<HTMLInputElement>(null);
  const draftMessageIdRef = useRef<string | undefined>(
    request.value.draftMessageId,
  );
  // The message as the composer opened it. What the composer fills in by itself, the sender and the default signature
  // with its images, goes into it as into the message, so only what the person changes counts as unsaved.
  const [initialMessage, setInitialMessage] = useState(() => ({
    composer: request.value,
    identityId,
    signatureId,
    uploads: request.uploads ?? [],
  }));
  const [savedFingerprint, setSavedFingerprint] = useState<string>();
  const lastSavedFingerprint =
    savedFingerprint ??
    composerFingerprint(
      initialMessage.composer,
      initialMessage.identityId,
      initialMessage.signatureId,
      initialMessage.uploads,
      request.attachments,
    );
  const failedFingerprintRef = useRef<string | undefined>(undefined);
  const composerSessionRef = useRef(0);
  const pendingSaveRef = useRef<Promise<MailMessage> | undefined>(undefined);
  // A recovery offer belongs to another draft until the user explicitly restores it.
  // oxlint-disable-next-line react/hook-use-state -- Keep the initial value for this mount.
  const [initialDraftKey] = useState(() => createUuid());
  const draftKeyRef = useRef(initialDraftKey);
  const draftRevisionRef = useRef(request.value.draftRevision ?? 0);
  const dirtySinceRef = useRef<number | undefined>(undefined);
  const endingRef = useRef(false);
  const copiedAttachmentsRef = useRef(new Map<string, string>());
  const requestError = useCallback(
    (cause: unknown): void => {
      setError(
        mailErrorMessage(
          cause,
          t('errors.requestFailed', { defaultValue: 'Mail request failed.' }),
        ),
      );
    },
    [t],
  );
  const uploadInlineImage = useCallback(
    async (
      file: File,
      onUploaded?: (attachment: MailOutboundAttachmentView) => void,
    ): Promise<{ cid: string; src: string }> => {
      if (!/^image\/(?:png|jpeg|gif|webp)$/iu.test(file.type)) {
        const error = new Error(t('workspace.invalidImageType'));
        requestError(error);
        throw error;
      }
      setUploading(true);
      setError(undefined);
      try {
        const attachment = await mail.uploadAttachment(file);
        setComposeAttachments((current) => [...current, attachment]);
        onUploaded?.(attachment);
        return {
          cid: `cid:${uploadedImageContentId(attachment.id)}`,
          src: resolveAppUrl(
            `/api/mail/attachments/${encodeURIComponent(attachment.id)}`,
          ),
        };
      } catch (error) {
        requestError(error);
        throw error;
      } finally {
        setUploading(false);
      }
    },
    [mail, requestError, t],
  );
  // Signatures and templates keep local images in their body as `data:` addresses, which mail apps such as Gmail on the
  // web do not show. Inserting one uploads those images like the composer's own and points them at their `cid:`; what
  // the signature or template saved is left as it is. The uploads stay with the message only while the body uses them.
  const inlineBodyImages = useCallback(
    async (
      html: string,
      onUploaded?: (attachment: MailOutboundAttachmentView) => void,
    ): Promise<{ readonly html: string; readonly uploads: string[] }> => {
      const uploads: string[] = [];
      const result = await inlineDataImages(html, async (file) => {
        const image = await uploadInlineImage(file, onUploaded);
        uploads.push(image.cid);
        return image;
      });
      if (result.failed > 0)
        setError(
          t('workspace.inlineImagesFailed', {
            defaultValue:
              'Some images could not be attached and stay embedded in the message, where some mail apps do not show them.',
          }),
        );
      return { html: result.html, uploads };
    },
    [t, uploadInlineImage],
  );
  // Uploads made for a signature or template another choice replaced before they finished never reach the body.
  const discardUploads = useCallback((uploads: readonly string[]): void => {
    if (uploads.length === 0) return;
    const discarded = new Set(uploads.map(normalizeImageId));
    setComposeAttachments((current) =>
      current.filter(
        (attachment) =>
          !discarded.has(
            normalizeImageId(uploadedImageContentId(attachment.id)),
          ),
      ),
    );
  }, []);
  // The body each signature was last inserted with, its images as uploaded, so that choosing another one finds it.
  const insertedSignaturesRef = useRef(new Map<string, string>());
  const signatureChoiceRef = useRef(0);
  const selectSignature = useCallback(
    (
      items: readonly MailSignature[],
      nextSignatureId: string,
      initial = false,
    ): void => {
      const choice = ++signatureChoiceRef.current;
      setSignatureId(nextSignatureId);
      if (initial)
        setInitialMessage((current) => ({
          ...current,
          signatureId: nextSignatureId,
        }));
      const inserted = insertedSignaturesRef.current;
      const known = [
        ...items.flatMap((signature) => {
          const html = inserted.get(signature.id);
          return html === undefined ? [] : [{ ...signature, html }];
        }),
        ...items,
      ];
      const target =
        nextSignatureId === '__none__'
          ? undefined
          : items.find((signature) =>
              nextSignatureId
                ? signature.id === nextSignatureId
                : signature.isDefault,
            );
      const insert = (html: string | undefined): void => {
        const signed = (current: ComposerState): ComposerState => {
          const bare = replaceComposerSignature(current, known, '__none__');
          return target
            ? replaceComposerSignature(bare, [{ ...target, html }], target.id)
            : bare;
        };
        setComposer((current) => (current ? signed(current) : current));
        if (initial)
          setInitialMessage((current) => ({
            ...current,
            composer: signed(current.composer),
          }));
      };
      if (!target?.html || !hasDataImages(target.html)) {
        insert(target?.html);
        return;
      }
      const keepInitial = (attachment: MailOutboundAttachmentView): void =>
        setInitialMessage((current) => ({
          ...current,
          uploads: [...current.uploads, attachment],
        }));
      void inlineBodyImages(
        target.html,
        initial ? keepInitial : undefined,
      ).then(({ html, uploads }) => {
        // A later choice wins, and the images uploaded for this one leave with it.
        if (choice !== signatureChoiceRef.current) {
          discardUploads(uploads);
          return;
        }
        inserted.set(target.id, html);
        insert(html);
      });
    },
    [discardUploads, inlineBodyImages],
  );
  const templateChoiceRef = useRef(0);
  const applyTemplate = (
    rendered: {
      readonly subject: string;
      readonly text: string;
      readonly html: string;
    },
    keepSignature = false,
  ): void => {
    const choice = ++templateChoiceRef.current;
    void inlineBodyImages(rendered.html).then(({ html, uploads }) => {
      // A later template wins over this one when its images finish uploading first.
      if (choice !== templateChoiceRef.current) {
        discardUploads(uploads);
        return;
      }
      setComposer((current) =>
        current
          ? { ...current, subject: rendered.subject, text: rendered.text, html }
          : current,
      );
      if (keepSignature) selectSignature(signatures, signatureId);
    });
  };
  // An inline image's attachment goes with the message only while the body or the quote shows the image. One the body
  // stops showing, deleted from the editor, left with a replaced signature or with removed quoted content, is set aside
  // and comes back when the image does, as with undo or restoring the quote, so the two never disagree.
  const bodyHtml = composer
    ? composer.html + (composer.forwardQuote?.html ?? '')
    : undefined;
  const shownImagesRef = useRef<ReadonlySet<string> | undefined>(undefined);
  const setAsideImagesRef = useRef(
    new Map<
      string,
      | { readonly upload: MailOutboundAttachmentView }
      | { readonly retained: MailMessage['attachments'][number] }
    >(),
  );
  useEffect(() => {
    if (bodyHtml === undefined) return;
    const shown = referencedImageIds(bodyHtml);
    const previous = shownImagesRef.current;
    shownImagesRef.current = shown;
    if (!previous) return;
    const hidden = new Set([...previous].filter((id) => !shown.has(id)));
    const setAside = setAsideImagesRef.current;
    const returning = [...shown].flatMap((id) => {
      const item = setAside.get(id);
      if (!item || previous.has(id)) return [];
      setAside.delete(id);
      return [item];
    });
    if (hidden.size === 0 && returning.length === 0) return;
    const uploadId = (attachment: MailOutboundAttachmentView): string =>
      normalizeImageId(uploadedImageContentId(attachment.id));
    setComposeAttachments((current) => {
      const kept = current.filter((attachment) => {
        const id = uploadId(attachment);
        if (!hidden.has(id)) return true;
        setAside.set(id, { upload: attachment });
        return false;
      });
      const back = returning.flatMap((item) =>
        'upload' in item &&
        !kept.some((attachment) => attachment.id === item.upload.id)
          ? [item.upload]
          : [],
      );
      return kept.length === current.length && back.length === 0
        ? current
        : [...kept, ...back];
    });
    setRetainedAttachments((current) => {
      const kept = current.filter((attachment) => {
        if (!attachment.inline || !attachment.contentId) return true;
        const id = normalizeImageId(attachment.contentId);
        if (!hidden.has(id)) return true;
        setAside.set(id, { retained: attachment });
        return false;
      });
      const back = returning.flatMap((item) =>
        'retained' in item &&
        !kept.some((attachment) => attachment.id === item.retained.id)
          ? [item.retained]
          : [],
      );
      return kept.length === current.length && back.length === 0
        ? current
        : [...kept, ...back];
    });
  }, [bodyHtml]);
  const composerAccount = accounts.find(
    (account) => account.id === composerAccountId,
  );
  const composerProviderCapabilities = findProviderCapabilities(
    composerAccount,
    providers,
  );
  const sendableComposerIdentities = composerIdentities.filter(
    (identity) => identity.canSend,
  );
  const { can: sendAllowed } = useCan(MAIL_ACCESS.send);
  const composerCanDraft = Boolean(
    composerAccount?.status === 'active' && composerProviderCapabilities?.send,
  );
  const composerCanSend = sendAllowed && composerCanDraft;
  useEffect(() => {
    let active = true;
    const next = request.value;
    const targetAccountId = request.accountId;
    const recovery = initialRecovery;
    void mail.listTemplates().then(
      (items) => {
        if (active) setTemplates(items);
      },
      (cause: unknown) => {
        if (active) requestError(cause);
      },
    );
    void mail.listSignatures(targetAccountId).then(
      (items) => {
        if (!active) return;
        setSignatures(items);
        setSignaturesLoaded(true);
        const nextSignatureId = resolveSignatureSelection(
          recovery?.signatureId,
          items,
        );
        if (next.mode !== 'edit' && !next.text.trim() && !next.html.trim())
          selectSignature(items, nextSignatureId, true);
        else {
          setSignatureId(nextSignatureId);
          setInitialMessage((current) => ({
            ...current,
            signatureId: nextSignatureId,
          }));
        }
      },
      (cause: unknown) => {
        if (!active) return;
        setSignaturesLoaded(true);
        requestError(cause);
      },
    );
    void mail.listIdentities(targetAccountId).then(
      (items) => {
        if (!active) return;
        setComposerIdentities(items);
        const nextIdentityId = chooseIdentityId(
          items,
          recovery?.identityId,
          next.fromAddress,
        );
        setLocalIdentityId(nextIdentityId);
        // A composer opened by choosing its sender keeps that one.
        setInitialMessage((current) => ({
          ...current,
          identityId: current.identityId || nextIdentityId,
        }));
      },
      (cause: unknown) => {
        if (active) requestError(cause);
      },
    );
    return () => {
      active = false;
      composerSessionRef.current += 1;
    };
  }, [initialRecovery, mail, request, requestError, selectSignature]);
  const persistDraft = useCallback(
    (
      snapshot: ComposerState,
      uploads: readonly MailOutboundAttachmentView[],
      retained: MailMessage['attachments'],
      sender: string = identityId,
    ): Promise<MailMessage> => {
      const revision = ++draftRevisionRef.current;
      const pending = (pendingSaveRef.current ?? Promise.resolve())
        .catch(() => undefined)
        .then(() =>
          mail.saveDraft({
            ...buildDraftComposerInput(
              composerAccountId,
              sender,
              signatureId,
              {
                ...snapshot,
                draftMessageId:
                  draftMessageIdRef.current ?? snapshot.draftMessageId,
              },
              uploads,
              retained,
            ),
            draftKey: draftKeyRef.current,
            draftRevision: revision,
            idempotencyKey: draftKeyRef.current,
          }),
        )
        .then((draft) => {
          draftMessageIdRef.current = draft.id;
          if (draft.draftRevision !== undefined) {
            draftRevisionRef.current = Math.max(
              draftRevisionRef.current,
              draft.draftRevision,
            );
            if (draft.draftRevision !== revision) {
              // A stale write returns the current stored draft. It does not
              // acknowledge this snapshot; the next save uses a newer revision.
              throw new Error('The draft snapshot was not persisted.');
            }
          }
          return draft;
        })
        .catch(async (error: unknown) => {
          const id = draftMessageIdRef.current;
          if (id && !endingRef.current) {
            const current = await mail
              .getMessage(composerAccountId, id)
              .catch(() => undefined);
            if (current?.draftRevision !== undefined)
              draftRevisionRef.current = Math.max(
                draftRevisionRef.current,
                current.draftRevision,
              );
          }
          throw error;
        });
      pendingSaveRef.current = pending;
      return pending;
    },
    [mail, composerAccountId, identityId, signatureId],
  );

  const closeComposer = (sent = false): void => {
    if (!sent && (sending || uploading)) return;
    endingRef.current = true;
    // An untouched message, a default signature included, leaves no draft behind.
    if (!sent && composerHasUnsavedChanges) saveInBackground();
    if (sent) clearComposerRecovery(composerAccountId);
    composerSessionRef.current += 1;
    setComposer(undefined);
    onClose();
  };

  const submitComposer = (
    mode: 'normal' | 'bulk',
    emptySubjectConfirmed: boolean,
  ): void => {
    if (
      // Set at once when a send or the closing starts, so a second click before the next render sends nothing again.
      endingRef.current ||
      !composer ||
      !composerAccountId ||
      !identityId ||
      !composerCanSend ||
      sending ||
      uploading ||
      (mode === 'bulk' && !allowBulkSend)
    )
      return;
    const errors = Object.fromEntries(
      (['to', 'cc', 'bcc'] as const).map((field) => [
        field,
        field === 'to' && parseAddressList(composer.to).length === 0
          ? t('workspace.recipientRequired')
          : recipientError(field, mode === 'bulk'),
      ]),
    );
    reportRecipients(errors);
    const firstInvalid = (['to', 'cc', 'bcc'] as const).find(
      (field) => errors[field],
    );
    if (firstInvalid) {
      if (errors.cc) setCcVisible(true);
      if (errors.bcc) setBccVisible(true);
      setFocusRecipient({ field: firstInvalid });
      return;
    }
    const to = parseAddressList(composer.to);
    if (
      !composer.text.trim() &&
      !/<img\b/iu.test(composer.html) &&
      !composer.forwardQuote?.text.trim() &&
      !composer.forwardQuote?.html.trim()
    ) {
      setError(
        t('workspace.messageRequired', {
          defaultValue: 'Add a message body.',
        }),
      );
      return;
    }
    if (scheduleEnabled && !composer.scheduledAt) {
      setError(
        t('workspace.scheduledAtRequired', {
          defaultValue: 'Choose a send time.',
        }),
      );
      return;
    }
    if (isPastSchedule(composer.scheduledAt)) {
      setError(
        t('workspace.scheduledAtPast', {
          defaultValue: 'Choose a send time in the future.',
        }),
      );
      return;
    }
    const seenRecipients = new Set<string>();
    const recipients = to.filter((recipient) => {
      const address = recipient.address.toLowerCase();
      if (seenRecipients.has(address)) return false;
      seenRecipients.add(address);
      return true;
    });
    if (mode === 'bulk') {
      if (composer.cc.trim() || composer.bcc.trim()) {
        setError(
          t('dev.sendHub.bulkNoCopies', {
            defaultValue:
              'Separate sending does not support Cc or Bcc. Clear them to send separately.',
          }),
        );
        return;
      }
      if (recipients.length > 100) {
        setError(
          t('dev.bulkSend.tooManyRecipients', {
            defaultValue: 'Bulk sending supports at most 100 recipients.',
          }),
        );
        return;
      }
    }
    if (!composer.subject.trim() && !emptySubjectConfirmed) {
      setPendingSend(mode);
      return;
    }
    let input: ReturnType<typeof buildComposerInput>;
    try {
      input = buildComposerInput(
        composerAccountId,
        identityId,
        signatureId,
        composer,
        composeAttachments,
        retainedAttachments,
      );
    } catch (cause) {
      // Nothing was sent yet, so the message stays open to be corrected.
      requestError(cause);
      return;
    }
    endingRef.current = true;
    setSending(true);
    setError(undefined);
    let submitted = false;
    let completion: Exclude<
      MailComposerCompletionDetails,
      { readonly kind: 'draft' }
    > = {
      kind: 'normal',
      input: structuredClone(input),
      submissions: [],
    };
    const sendBulk = async () => {
      // Each recipient must own its delivery; sending the shared provider draft
      // would consume it on the first message and break the rest of the batch.
      const attachmentIds = [...(input.attachmentIds ?? [])];
      for (const attachment of retainedAttachments) {
        const cachedId =
          attachment.outboundAttachmentId ??
          copiedAttachmentsRef.current.get(attachment.id);
        if (cachedId) {
          attachmentIds.push(cachedId);
          continue;
        }
        const stream = await mail.downloadAttachment(
          composerAccountId,
          input.draftMessageId ?? attachment.messageId,
          attachment.id,
        );
        const blob = await new Response(stream).blob();
        const uploaded = await mail.uploadAttachment(
          new File([blob], attachment.fileName, {
            type: attachment.contentType,
          }),
        );
        copiedAttachmentsRef.current.set(attachment.id, uploaded.id);
        attachmentIds.push(uploaded.id);
      }
      const bulkInput: Omit<MailBulkComposeInput, 'idempotencyKey'> = {
        accountId: input.accountId,
        identityId: input.identityId,
        signatureId: input.signatureId,
        recipients,
        subject: input.subject,
        text: input.text,
        html: input.html,
        attachmentIds: [...new Set(attachmentIds)],
        scheduledAt: input.scheduledAt,
        sourceDraftMessageId: input.draftMessageId,
        draftKey: draftKeyRef.current,
        inReplyToMessageId: input.inReplyToMessageId,
        forwardOfMessageId: input.forwardOfMessageId,
        forwardBodyIncluded: input.forwardBodyIncluded,
      };
      const wire = { ...bulkInput, idempotencyKey: input.idempotencyKey };
      completion = {
        kind: 'bulk',
        input: structuredClone(wire),
        submissions: [],
      };
      writePendingDelivery({
        accountId: composerAccountId,
        mode: 'bulk',
        input: wire,
      });
      submitted = true;
      return mail.sendBulk(wire);
    };
    const sendSingle = () => {
      completion = {
        kind: 'normal',
        input: structuredClone(input),
        submissions: [],
      };
      writePendingDelivery({
        accountId: composerAccountId,
        mode: 'normal',
        input,
      });
      submitted = true;
      return mail.sendMessage(input).then((result) => [result]);
    };

    const operation = (async () => {
      // Queue behind autosave so a rejection leaves the exact editable snapshot.
      if (
        (!input.scheduledAt || mode === 'bulk') &&
        (!draftMessageIdRef.current ||
          composerHasUnsavedChanges ||
          pendingSaveRef.current)
      ) {
        const draft = await persistDraft(
          composer,
          composeAttachments,
          retainedAttachments,
        );
        setComposer((current) =>
          current
            ? { ...current, draftMessageId: draft.id, draftConflict: undefined }
            : current,
        );
        setSavedFingerprint(currentComposerFingerprint);
        setDraftSaveStatus('saved');
      }
      input = {
        ...input,
        draftMessageId: draftMessageIdRef.current ?? input.draftMessageId,
        draftKey: draftKeyRef.current,
      };
      return mode === 'bulk' ? sendBulk() : sendSingle();
    })();
    void operation
      .then(
        (results) => {
          const rejectedRecipients = results.flatMap(
            (result) => result.error?.recipients?.rejected ?? [],
          );
          const operationError = results.find((result) => result.error)?.error;
          const outcome = results.some((result) => result.status === 'unknown')
            ? 'unknown'
            : results.some((result) => result.status === 'failed')
              ? 'failed'
              : rejectedRecipients.length > 0
                ? 'partial'
                : 'accepted';
          clearPendingDelivery(composerAccountId, input.idempotencyKey);
          const details = {
            ...completion,
            submissions: structuredClone(results),
          };
          if (
            results.length &&
            results.every((result) => result.status === 'failed')
          ) {
            endingRef.current = false;
            const reason =
              operationError && mailErrorDescription(operationError);
            setError(
              [
                reason
                  ? t(reason.key, { defaultValue: reason.defaultValue })
                  : t('workspace.submissionFailed'),
                ...rejectedRecipients,
              ].join(' '),
            );
            complete('failed', rejectedRecipients, operationError, details);
            return;
          }
          try {
            closeComposer(true);
          } finally {
            complete(
              outcome === 'accepted' && input.scheduledAt
                ? 'scheduled'
                : outcome,
              rejectedRecipients,
              operationError,
              details,
            );
          }
        },
        (error: unknown) => {
          if (
            !submitted ||
            (error instanceof ApiClientError &&
              [400, 401, 403, 404, 422].includes(error.status))
          ) {
            clearPendingDelivery(composerAccountId, input.idempotencyKey);
            endingRef.current = false;
            if (error instanceof ApiClientError && error.status === 400) {
              const payload = error.payload as
                | {
                    error?: { fieldViolations?: readonly { field?: string }[] };
                  }
                | undefined;
              const fields = payload?.error?.fieldViolations?.map(
                ({ field }) => field?.split('.')[0],
              );
              const targets = [
                ...new Set(
                  fields
                    ?.filter(
                      (value): value is RecipientField | 'recipients' =>
                        value === 'to' ||
                        value === 'cc' ||
                        value === 'bcc' ||
                        value === 'recipients',
                    )
                    .map((field) => (field === 'recipients' ? 'to' : field)),
                ),
              ];
              if (targets.length) {
                setReportedRecipients((current) => ({
                  ...current,
                  ...Object.fromEntries(
                    targets.map((target) => [
                      target,
                      {
                        value: composer[target],
                        message: t('workspace.invalidRecipient', {
                          value: composer[target].slice(0, 160),
                        }),
                      },
                    ]),
                  ),
                }));
                if (targets.includes('cc')) setCcVisible(true);
                if (targets.includes('bcc')) setBccVisible(true);
                setFocusRecipient({ field: targets[0] });
              }
            }
            requestError(error);
            return;
          }
          // A transport failure is not evidence of non-delivery. Keep the outgoing
          // snapshot in sending records, never restore it as an editable draft.
          try {
            closeComposer(true);
          } finally {
            complete('unknown', undefined, undefined, completion);
          }
        },
      )
      .catch((error: unknown) =>
        reportComposerCompletionError(onCompletionError, error),
      )
      .finally(() => setSending(false));
  };

  const sendComposer = (mode: 'normal' | 'bulk' = 'normal'): void =>
    submitComposer(mode, false);
  // The message is checked again as it is now: an autosave may have finished while the question was open.
  const confirmEmptySubject = (): void => {
    if (!pendingSend) return;
    setPendingSend(undefined);
    submitComposer(pendingSend, true);
  };
  const cancelEmptySubject = (): void => setPendingSend(undefined);

  const uploadComposerAttachments = (files: FileList | null): void => {
    if (!files?.length || uploading) return;
    setUploading(true);
    setError(undefined);
    void Promise.all([...files].map((file) => mail.uploadAttachment(file)))
      .then((uploaded) =>
        setComposeAttachments((current) => [...current, ...uploaded]),
      )
      .catch(requestError)
      .finally(() => {
        setUploading(false);
        if (attachmentInputRef.current) attachmentInputRef.current.value = '';
      });
  };

  const currentComposerFingerprint = composer
    ? composerFingerprint(
        composer,
        identityId,
        signatureId,
        composeAttachments,
        retainedAttachments,
      )
    : undefined;
  const composerHasContent = Boolean(
    composer &&
    (composer.to.trim() ||
      composer.cc.trim() ||
      composer.bcc.trim() ||
      composer.subject.trim() ||
      composer.text.trim() ||
      /<img\b/iu.test(composer.html) ||
      composer.scheduledAt ||
      composeAttachments.length ||
      retainedAttachments.length),
  );
  const composerHasRequiredContent = Boolean(
    composer &&
    (composer.text.trim() ||
      /<img\b/iu.test(composer.html) ||
      composer.forwardQuote?.text.trim() ||
      composer.forwardQuote?.html.trim()) &&
    (!scheduleEnabled || composer.scheduledAt),
  );
  const composerHasUnsavedChanges = Boolean(
    composer &&
    (currentComposerFingerprint !== lastSavedFingerprint ||
      composer.scheduledAt),
  );

  /** Saves the message as a draft without waiting, as the composer closes or goes away. */
  const saveInBackground = (): void => {
    if (!composer || !composerHasContent || !composerCanDraft) return;
    const snapshot = composer;
    // Closed before its senders arrived, the draft is saved from the sender the composer would have chosen.
    void (
      identityId
        ? Promise.resolve(identityId)
        : mail
            .listIdentities(composerAccountId)
            .then((items) =>
              chooseIdentityId(items, undefined, snapshot.fromAddress),
            )
    )
      .then((sender) => {
        if (!sender) throw new Error('No sender address can save the draft.');
        return persistDraft(
          snapshot,
          composeAttachments,
          retainedAttachments,
          sender,
        );
      })
      .then((draft) => {
        const recovery = readComposerRecovery(composerAccountId);
        if (recovery?.draftKey !== draftKeyRef.current) return;
        writeComposerRecovery({
          ...recovery,
          draftRevision: draft.draftRevision ?? draftRevisionRef.current,
          composer: { ...recovery.composer, draftMessageId: draft.id },
        });
      })
      .catch(() => {
        /* Recovery stays available when the background save fails. */
      });
  };
  // A composer that goes away without being closed, such as another sender's message left in the background when the
  // workspace closes its composer, keeps the edits it has not saved yet.
  const saveOnUnmountRef = useRef<(() => void) | undefined>(undefined);
  const mountedRef = useRef(false);
  useEffect(() => {
    saveOnUnmountRef.current = () => {
      if (
        endingRef.current ||
        currentComposerFingerprint === lastSavedFingerprint
      )
        return;
      endingRef.current = true;
      saveInBackground();
    };
  });
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      // A development remount comes back at once and keeps editing.
      queueMicrotask(() => {
        if (!mountedRef.current) saveOnUnmountRef.current?.();
      });
    };
  }, []);

  useEffect(() => {
    if (!composer || !composerAccountId || !currentComposerFingerprint) return;
    if (recoveryOffer) return;
    if (
      !composer.draftMessageId &&
      (!composerHasContent || !composerHasUnsavedChanges)
    ) {
      clearComposerRecovery(composerAccountId);
      return;
    }
    writeComposerRecovery({
      version: 1,
      accountId: composerAccountId,
      identityId,
      signatureId,
      composer,
      composeAttachments,
      retainedAttachments,
      savedFingerprint: lastSavedFingerprint,
      draftKey: draftKeyRef.current,
      draftRevision: draftRevisionRef.current,
    });
  }, [
    composeAttachments,
    composerAccountId,
    composer,
    composerHasContent,
    composerHasUnsavedChanges,
    currentComposerFingerprint,
    draftSaveStatus,
    identityId,
    signatureId,
    lastSavedFingerprint,
    recoveryOffer,
    retainedAttachments,
  ]);

  const latestComposerFingerprintRef = useRef(currentComposerFingerprint);
  useEffect(() => {
    latestComposerFingerprintRef.current = currentComposerFingerprint;
  }, [currentComposerFingerprint]);

  const saveComposer = useCallback(
    (closeAfterSave = false): void => {
      if (
        !composer ||
        endingRef.current ||
        !composerAccountId ||
        !identityId ||
        !composerCanDraft ||
        recoveryOffer ||
        sending ||
        uploading ||
        autoSaving
      )
        return;
      const session = composerSessionRef.current;
      const snapshot = composer;
      const fingerprint = currentComposerFingerprint;
      dirtySinceRef.current = undefined;
      setAutoSaving(true);
      setDraftSaveStatus('saving');
      void persistDraft(snapshot, composeAttachments, retainedAttachments)
        .then((draft) => {
          if (composerSessionRef.current !== session) return;
          // A send started meanwhile; should it fail, the composer stays open and shows this save as finished.
          if (endingRef.current) {
            setSavedFingerprint(fingerprint);
            setDraftSaveStatus('saved');
            return;
          }
          setSavedFingerprint(fingerprint);
          failedFingerprintRef.current = undefined;
          setComposer((current) =>
            current
              ? {
                  ...current,
                  draftMessageId: draft.id,
                  draftConflict: undefined,
                }
              : current,
          );
          setDraftSaveStatus('saved');
          if (
            closeAfterSave &&
            latestComposerFingerprintRef.current === fingerprint
          ) {
            const details: MailComposerCompletionDetails = {
              kind: 'draft',
              submissions: [],
              draft: { id: draft.id, accountId: draft.accountId },
            };
            endingRef.current = true;
            clearComposerRecovery(composerAccountId);
            composerSessionRef.current += 1;
            setComposer(undefined);
            try {
              onClose();
            } catch (error) {
              reportComposerCompletionError(onCompletionError, error);
            }
            complete('draft', undefined, undefined, details);
          }
        })
        .catch(() => {
          if (composerSessionRef.current !== session) return;
          failedFingerprintRef.current = fingerprint;
          setDraftSaveStatus('failed');
        })
        .finally(() => {
          if (composerSessionRef.current === session) setAutoSaving(false);
        });
    },
    [
      onClose,
      onCompletionError,
      complete,
      composer,
      composerAccountId,
      identityId,
      composerCanDraft,
      recoveryOffer,
      sending,
      uploading,
      autoSaving,
      currentComposerFingerprint,
      persistDraft,
      composeAttachments,
      retainedAttachments,
    ],
  );

  useEffect(() => {
    if (
      !composer ||
      endingRef.current ||
      !composerAccountId ||
      !identityId ||
      !composerCanDraft ||
      recoveryOffer ||
      sending ||
      uploading
    )
      return;
    if (
      (!composerHasContent && !composer.draftMessageId) ||
      currentComposerFingerprint === lastSavedFingerprint
    ) {
      dirtySinceRef.current = undefined;
      return;
    }
    dirtySinceRef.current ??= Date.now();
    if (autoSaving) return;
    const fingerprint = currentComposerFingerprint;
    const retrying = failedFingerprintRef.current === fingerprint;
    const delay = retrying
      ? AUTO_SAVE_MAX_WAIT_MS
      : Math.max(
          0,
          Math.min(
            AUTO_SAVE_DELAY_MS,
            AUTO_SAVE_MAX_WAIT_MS - (Date.now() - dirtySinceRef.current),
          ),
        );
    const timer = window.setTimeout(() => {
      if (endingRef.current) return;
      saveComposer();
    }, delay);
    return () => window.clearTimeout(timer);
  }, [
    saveComposer,
    persistDraft,
    autoSaving,
    composeAttachments,
    composerAccountId,
    composer,
    composerHasContent,
    currentComposerFingerprint,
    composerCanDraft,
    identityId,
    signatureId,
    lastSavedFingerprint,
    recoveryOffer,
    mail,
    retainedAttachments,
    sending,
    uploading,
  ]);

  const restoreDraft = (): void => {
    if (!recoveryOffer || sending || autoSaving || uploading) return;

    composerSessionRef.current += 1;
    draftMessageIdRef.current = recoveryOffer.composer.draftMessageId;
    setSavedFingerprint(recoveryOffer.savedFingerprint);
    setComposer(recoveryOffer.composer);
    draftKeyRef.current = recoveryOffer.draftKey ?? draftKeyRef.current;
    draftRevisionRef.current =
      recoveryOffer.draftRevision ?? draftRevisionRef.current;
    setIdentityId(recoveryOffer.identityId);
    setSignatureId(
      resolveSignatureSelection(recoveryOffer.signatureId, signatures),
    );
    setCcVisible(Boolean(recoveryOffer.composer.cc.trim()));
    setBccVisible(Boolean(recoveryOffer.composer.bcc.trim()));
    setScheduleEnabled(Boolean(recoveryOffer.composer.scheduledAt));
    setComposeAttachments(recoveryOffer.composeAttachments);
    setRetainedAttachments(recoveryOffer.retainedAttachments);
    setRecoveryOffer(undefined);
  };
  const discardRecovery = (): void => {
    clearComposerRecovery(composerAccountId);
    setRecoveryOffer(undefined);
  };

  return {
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
    autoSaving,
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
    closeComposer,
    saveComposer,
    sendComposer,
    emptySubjectPending: pendingSend !== undefined,
    confirmEmptySubject,
    cancelEmptySubject,
    uploadComposerAttachments,
    uploadInlineImage,
    composerHasRequiredContent,
    composerHasUnsavedChanges,
  };
}

/** The sender a composer starts with: the recovered one, the one the message was from, the primary one or any. */
function chooseIdentityId(
  items: readonly MailIdentity[],
  recoveredId: string | undefined,
  fromAddress: string | undefined,
): string {
  const sendable = items.filter((identity) => identity.canSend);
  return (
    sendable.find((identity) => identity.id === recoveredId)?.id ??
    sendable.find(
      (identity) =>
        identity.address.toLowerCase() === fromAddress?.toLowerCase(),
    )?.id ??
    sendable.find((identity) => identity.isPrimary)?.id ??
    sendable[0]?.id ??
    ''
  );
}

function resolveSignatureSelection(
  signatureId: string | undefined,
  signatures: readonly MailSignature[],
): string {
  if (signatureId === '__none__') return signatureId;
  if (
    signatureId &&
    signatures.some((signature) => signature.id === signatureId)
  )
    return signatureId;
  return signatures.some((signature) => signature.isDefault) ? '' : '__none__';
}

export interface MailComposerController {
  readonly restoreDraft: () => void;
  readonly discardRecovery: () => void;
  readonly t: ReturnType<typeof useTranslation>['t'];
  readonly error: string | undefined;
  readonly recipientErrors: Partial<Record<RecipientField, string>>;
  readonly recipientToRef: RefObject<HTMLInputElement | null>;
  readonly recipientCcRef: RefObject<HTMLInputElement | null>;
  readonly recipientBccRef: RefObject<HTMLInputElement | null>;
  readonly validateRecipient: (field: RecipientField) => void;
  readonly composer: ComposerState | undefined;
  readonly setComposer: Dispatch<SetStateAction<ComposerState | undefined>>;
  readonly composerAccountId: string;
  readonly identityId: string;
  readonly setIdentityId: (id: string) => void;
  readonly ccVisible: boolean;
  readonly setCcVisible: Dispatch<SetStateAction<boolean>>;
  readonly bccVisible: boolean;
  readonly setBccVisible: Dispatch<SetStateAction<boolean>>;
  readonly scheduleEnabled: boolean;
  readonly setScheduleEnabled: Dispatch<SetStateAction<boolean>>;
  readonly signatures: readonly MailSignature[];
  readonly signatureId: string;
  /** Chooses a signature (`''` the default, `'__none__'` none) and puts it in place of the one in the body. */
  readonly selectSignature: (
    signatures: readonly MailSignature[],
    signatureId: string,
  ) => void;
  /** Whether the account's signatures have loaded, or failed to. */
  readonly signaturesLoaded: boolean;
  /** Replaces the subject and body with a rendered template; `keepSignature` puts the chosen signature back after it. */
  readonly applyTemplate: (
    rendered: {
      readonly subject: string;
      readonly text: string;
      readonly html: string;
    },
    keepSignature?: boolean,
  ) => void;
  readonly sending: boolean;
  readonly autoSaving: boolean;
  readonly draftSaveStatus: 'idle' | 'saving' | 'saved' | 'failed';
  readonly setDraftSaveStatus: Dispatch<
    SetStateAction<'idle' | 'saving' | 'saved' | 'failed'>
  >;
  readonly recoveryOffer: ComposerRecoverySnapshot | undefined;
  readonly templates: readonly MailTemplate[];
  readonly uploading: boolean;
  readonly composeAttachments: readonly MailOutboundAttachmentView[];
  readonly setComposeAttachments: Dispatch<
    SetStateAction<readonly MailOutboundAttachmentView[]>
  >;
  readonly retainedAttachments: MailMessage['attachments'];
  readonly setRetainedAttachments: Dispatch<
    SetStateAction<MailMessage['attachments']>
  >;
  readonly attachmentInputRef: RefObject<HTMLInputElement | null>;
  readonly sendableComposerIdentities: MailIdentity[];
  readonly composerCanSend: boolean;
  readonly composerCanDraft: boolean;
  readonly closeComposer: (force?: boolean) => void;
  readonly saveComposer: (closeAfterSave?: boolean) => void;
  /** Sends the message, after `confirmEmptySubject` when it has no subject. */
  readonly sendComposer: (mode?: 'normal' | 'bulk') => void;
  readonly emptySubjectPending: boolean;
  readonly confirmEmptySubject: () => void;
  readonly cancelEmptySubject: () => void;
  readonly uploadInlineImage: (
    file: File,
  ) => Promise<{ cid: string; src: string }>;
  readonly uploadComposerAttachments: (files: FileList | null) => void;
  readonly composerHasRequiredContent: boolean;
  readonly composerHasUnsavedChanges: boolean;
}
