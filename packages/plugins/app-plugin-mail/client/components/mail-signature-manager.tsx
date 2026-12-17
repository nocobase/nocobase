import { useToaster } from '@nocobase/app-client';
import { mailEditorLabels } from '../lib/mail-editor-labels.js';
import { ChevronDown, Mail, PenLine, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import type { ReactElement } from 'react';
import { useTranslation } from '@nocobase/i18n/client';

import type { MailAccountView, MailSignature } from '../mail-client.js';
import { mailErrorMessage } from '../mail-client.js';
import { useMailClient } from '../runtime.js';
import { MAIL_PLUGIN_NS } from '../namespace.js';
import { cn } from '../lib/utils.js';
import {
  comparableMailHtml,
  plainTextToMailHtml,
} from '../lib/mail-template.js';
import { useMailDiscardConfirm } from '../hooks/use-mail-discard-confirm.js';
import { useMailEmbeddedImage } from '../hooks/use-mail-embedded-image.js';
import { useReportDirty } from '../hooks/use-report-dirty.js';
import { Button } from './ui/button.js';
import { Card } from './ui/card.js';
import { Checkbox } from './ui/checkbox.js';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from './ui/dialog.js';
import { Input } from './ui/input.js';
import { MailRichTextEditor } from './mail-rich-text-editor.js';
import { MailManagementFormActions } from './mail-management-form-actions.js';
import { MailManagementListItem } from './mail-management-list-item.js';
import { MailManagementListHeader } from './mail-management-list-header.js';
import { matchesMailSearch } from '../lib/mail-search.js';
import { MailSelect } from './mail-select.js';

export interface MailSignatureManagerProps {
  readonly accounts: readonly MailAccountView[];
  readonly onError: (message: string) => void;
  /** Told whether the form holds changes that are not saved, such as to ask before the page moves on. */
  readonly onDirtyChange?: (dirty: boolean) => void;
}

interface SignatureDraft {
  readonly id?: string;
  readonly name: string;
  readonly text: string;
  readonly html: string;
  readonly isDefault: boolean;
}

const EMPTY_SIGNATURE: SignatureDraft = {
  name: '',
  text: '',
  html: '',
  isDefault: false,
};

export function MailSignatureManager({
  accounts,
  onError,
  onDirtyChange,
}: MailSignatureManagerProps): ReactElement {
  const mail = useMailClient();
  const { t } = useTranslation(MAIL_PLUGIN_NS);
  const toaster = useToaster();
  const uploadImage = useMailEmbeddedImage();
  const [query, setQuery] = useState('');
  const [signaturesByAccount, setSignaturesByAccount] = useState<
    Readonly<Record<string, readonly MailSignature[]>>
  >({});
  const [selectedAccountId, setSelectedAccountId] = useState<string>();
  const [draft, setDraft] = useState<SignatureDraft>(EMPTY_SIGNATURE);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [signatureToDelete, setSignatureToDelete] = useState<MailSignature>();
  const [deleteError, setDeleteError] = useState<string>();
  const [collapsedAccountIds, setCollapsedAccountIds] = useState<
    ReadonlySet<string>
  >(() => new Set());

  const showError = useCallback(
    (cause: unknown): void =>
      onError(
        mailErrorMessage(
          cause,
          t('errors.requestFailed', { defaultValue: 'Mail request failed.' }),
        ),
      ),
    [onError, t],
  );

  const loadSignatures = useCallback((): void => {
    setLoading(true);
    void Promise.all(
      accounts.map(
        async (account) =>
          [account.id, await mail.listSignatures(account.id)] as const,
      ),
    )
      .then((entries) => {
        setSignaturesByAccount(Object.fromEntries(entries));
      })
      .catch(showError)
      .finally(() => setLoading(false));
  }, [accounts, mail, showError]);

  useEffect(() => {
    void Promise.resolve().then(loadSignatures);
  }, [loadSignatures]);

  const activeAccountId = accounts.some(
    (account) => account.id === selectedAccountId,
  )
    ? selectedAccountId
    : accounts[0]?.id;
  const selectedAccount = accounts.find(
    (account) => account.id === activeAccountId,
  );
  const selectedSignatures = selectedAccount
    ? (signaturesByAccount[selectedAccount.id] ?? [])
    : [];
  const selectedSignature = draft.id
    ? selectedSignatures.find((signature) => signature.id === draft.id)
    : undefined;
  const isEditing = selectedSignature !== undefined;
  const baseline = selectedSignature
    ? signatureDraft(selectedSignature)
    : EMPTY_SIGNATURE;
  const dirty =
    draft.name !== baseline.name ||
    draft.isDefault !== baseline.isDefault ||
    comparableMailHtml(draft.html) !== comparableMailHtml(baseline.html);
  useReportDirty(dirty, onDirtyChange);
  const discard = useMailDiscardConfirm(dirty);
  // While searching, only the accounts with a matching signature are listed.
  const visibleAccounts = query.trim()
    ? accounts.filter((account) =>
        (signaturesByAccount[account.id] ?? []).some((signature) =>
          matchesMailSearch(query, signature.name),
        ),
      )
    : accounts;
  const signatureCount = accounts.reduce(
    (count, account) => count + (signaturesByAccount[account.id]?.length ?? 0),
    0,
  );

  const resetDraft = (): void => {
    setDraft(EMPTY_SIGNATURE);
  };

  const toggleAccount = (accountId: string): void => {
    setCollapsedAccountIds((current) => {
      const next = new Set(current);
      if (next.has(accountId)) {
        next.delete(accountId);
      } else {
        next.add(accountId);
      }
      return next;
    });
  };

  const selectAccount = (accountId: string): void => {
    setSelectedAccountId(accountId);
    setDraft(EMPTY_SIGNATURE);
  };

  const selectSignature = (
    account: MailAccountView,
    signature: MailSignature,
  ): void => {
    setSelectedAccountId(account.id);
    setDraft(signatureDraft(signature));
  };

  const updateSavedSignature = (
    accountId: string,
    saved: MailSignature,
  ): void => {
    setSignaturesByAccount((current) => {
      const currentSignatures = current[accountId] ?? [];
      const nextSignatures = currentSignatures.some(
        (signature) => signature.id === saved.id,
      )
        ? currentSignatures.map((signature) =>
            signature.id === saved.id ? saved : signature,
          )
        : [...currentSignatures, saved];
      return {
        ...current,
        [accountId]: saved.isDefault
          ? nextSignatures.map((signature) => ({
              ...signature,
              isDefault: signature.id === saved.id,
            }))
          : nextSignatures,
      };
    });
  };

  const save = (): void => {
    if (!selectedAccount || !draft.name.trim() || busy) return;
    const isDefault = draft.isDefault;
    setBusy(true);
    const input = {
      accountId: selectedAccount.id,
      name: draft.name.trim(),
      text: draft.text,
      html: draft.html,
      isDefault,
      ...(selectedSignature ? { id: selectedSignature.id } : {}),
    };
    void mail
      .saveSignature(input)
      .then((saved) => {
        updateSavedSignature(selectedAccount.id, saved);
        // The saved signature stays open, ready for another change.
        setDraft(signatureDraft(saved));
        toaster.show({
          type: 'success',
          title: t('personal.signatureSaved', {
            defaultValue: 'Signature saved',
          }),
        });
        loadSignatures();
      })
      .catch(showError)
      .finally(() => setBusy(false));
  };

  const toggleDefault = (
    account: MailAccountView,
    signature: MailSignature,
  ): void => {
    if (busy) return;
    setBusy(true);
    void mail
      .saveSignature({
        accountId: account.id,
        id: signature.id,
        name: signature.name,
        text: signature.text,
        html: signature.html,
        isDefault: !signature.isDefault,
      })
      .then((saved) => {
        updateSavedSignature(account.id, saved);
        // An open form keeps its unsaved edits; only the default it shows follows the change.
        setDraft((current) =>
          current.id === saved.id
            ? { ...current, isDefault: saved.isDefault }
            : current,
        );
        loadSignatures();
      })
      .catch(showError)
      .finally(() => setBusy(false));
  };

  const confirmDelete = (): void => {
    const signature = signatureToDelete;
    if (!signature || busy) return;
    setDeleteError(undefined);
    setBusy(true);
    void mail
      .deleteSignature(signature.accountId, signature.id)
      .then(() => {
        if (draft.id === signature.id) resetDraft();
        setSignatureToDelete(undefined);
        loadSignatures();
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

  return (
    <div className='grid min-h-0 w-full gap-4 lg:h-full lg:grid-cols-[18rem_minmax(0,1fr)]'>
      <Card className='flex min-h-0 flex-col overflow-hidden shadow-sm'>
        <MailManagementListHeader
          clearSearchLabel={t('personal.clearSearch', {
            defaultValue: 'Clear search',
          })}
          count={signatureCount}
          icon={<PenLine aria-hidden='true' className='size-4' />}
          newDisabled={busy || !selectedAccount}
          newLabel={t('settings.identities.new', {
            defaultValue: 'New signature',
          })}
          onNew={() => discard.confirm(resetDraft)}
          onQueryChange={setQuery}
          query={query}
          searchLabel={t('personal.searchSignatures', {
            defaultValue: 'Search signatures',
          })}
          title={t('settings.identities.list', { defaultValue: 'Signatures' })}
        />

        {loading ? (
          <p className='p-4 text-sm text-muted-foreground'>
            {t('settings.identities.loading', {
              defaultValue: 'Loading signatures…',
            })}
          </p>
        ) : accounts.length === 0 ? (
          <div className='grid min-h-48 flex-1 place-items-center p-4 text-center'>
            <div>
              <span className='mx-auto grid size-10 place-items-center rounded-full bg-muted text-muted-foreground'>
                <PenLine aria-hidden='true' className='size-4' />
              </span>
              <p className='mt-3 text-sm font-medium'>
                {t('settings.accounts.emptyTitle', {
                  defaultValue: 'No accounts connected.',
                })}
              </p>
            </div>
          </div>
        ) : (
          <div
            aria-label={t('settings.identities.list', {
              defaultValue: 'Signatures',
            })}
            className='min-h-0 flex-1 divide-y overflow-y-auto overscroll-contain'
            role='region'
          >
            {visibleAccounts.length === 0 ? (
              <p className='p-4 text-sm text-muted-foreground'>
                {t('pages.settings.noMatches', { defaultValue: 'No matches' })}
              </p>
            ) : null}
            {visibleAccounts.map((account) => {
              const signatures = (signaturesByAccount[account.id] ?? []).filter(
                (signature) => matchesMailSearch(query, signature.name),
              );
              const collapsed = collapsedAccountIds.has(account.id);
              const accountPanelId = `mail-signatures-account-${encodeURIComponent(account.id)}`;

              return (
                <div key={account.id}>
                  <Button
                    aria-controls={accountPanelId}
                    aria-expanded={!collapsed}
                    className='h-auto w-full justify-between gap-3 border-0 bg-muted/20 px-4 py-2.5 text-left font-normal hover:bg-muted/40 focus-visible:ring-2 focus-visible:ring-inset'
                    onClick={() => toggleAccount(account.id)}
                    type='button'
                    variant='ghost'
                  >
                    <span className='flex min-w-0 items-center gap-2'>
                      <span className='grid size-7 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary'>
                        <Mail aria-hidden='true' className='size-3.5' />
                      </span>
                      <span className='min-w-0'>
                        <span className='block truncate text-xs font-medium'>
                          {account.address}
                        </span>
                        {account.displayName ? (
                          <span className='block truncate text-[11px] text-muted-foreground'>
                            {account.displayName}
                          </span>
                        ) : null}
                      </span>
                    </span>
                    <span className='flex shrink-0 items-center gap-2'>
                      <span className='text-xs text-muted-foreground'>
                        {signatures.length}
                      </span>
                      <ChevronDown
                        aria-hidden='true'
                        className={cn(
                          'size-4 transition-transform',
                          !collapsed && 'rotate-180',
                        )}
                      />
                    </span>
                  </Button>
                  <div
                    className='divide-y'
                    hidden={collapsed}
                    id={accountPanelId}
                  >
                    {signatures.length === 0 ? (
                      <p className='px-4 py-3 text-xs text-muted-foreground'>
                        {t('settings.identities.empty', {
                          defaultValue: 'No signatures yet.',
                        })}
                      </p>
                    ) : (
                      signatures.map((signature) => {
                        const selected = draft.id === signature.id;
                        return (
                          <MailManagementListItem
                            key={signature.id}
                            onSelect={() => {
                              if (signature.id !== draft.id)
                                discard.confirm(() =>
                                  selectSignature(account, signature),
                                );
                            }}
                            selected={selected}
                            actions={
                              <>
                                {signature.isDefault ? (
                                  <Button
                                    aria-label={t(
                                      'settings.identities.clearDefault',
                                      {
                                        defaultValue: 'Clear default',
                                      },
                                    )}
                                    className='h-auto shrink-0 rounded-full bg-primary/10 px-2 py-0.5 text-[11px] text-primary hover:bg-primary/20 focus-visible:ring-2'
                                    disabled={busy}
                                    onClick={() =>
                                      toggleDefault(account, signature)
                                    }
                                    title={t(
                                      'settings.identities.clearDefault',
                                      {
                                        defaultValue: 'Clear default',
                                      },
                                    )}
                                    type='button'
                                    variant='ghost'
                                  >
                                    {t('settings.identities.default', {
                                      defaultValue: 'Default',
                                    })}
                                  </Button>
                                ) : (
                                  <Button
                                    className='h-auto shrink-0 border-0 px-1 py-1 text-xs font-normal text-muted-foreground underline-offset-4 hover:bg-transparent hover:text-primary hover:underline'
                                    disabled={busy}
                                    onClick={() =>
                                      toggleDefault(account, signature)
                                    }
                                    type='button'
                                    variant='ghost'
                                  >
                                    {t('settings.identities.makeDefault', {
                                      defaultValue: 'Make default',
                                    })}
                                  </Button>
                                )}
                                <Button
                                  aria-label={t('settings.identities.delete', {
                                    defaultValue: 'Delete signature',
                                  })}
                                  className='size-8 shrink-0 p-0'
                                  disabled={busy}
                                  onClick={() => {
                                    setDeleteError(undefined);
                                    setSignatureToDelete(signature);
                                  }}
                                  type='button'
                                  variant='ghost'
                                >
                                  <Trash2
                                    aria-hidden='true'
                                    className='size-3.5'
                                  />
                                </Button>
                              </>
                            }
                          >
                            <PenLine
                              aria-hidden='true'
                              className='size-3.5 shrink-0 text-muted-foreground'
                            />
                            <span className='min-w-0 flex-1 truncate text-sm font-medium'>
                              {signature.name}
                            </span>
                          </MailManagementListItem>
                        );
                      })
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      <Card className='min-h-0 space-y-5 overflow-y-auto p-5 shadow-sm'>
        <div className='flex shrink-0 items-start justify-between gap-3'>
          <div>
            <p className='text-xs font-medium tracking-wide text-muted-foreground uppercase'>
              {t('settings.identities.formEyebrow', {
                defaultValue: 'Signature setup',
              })}
            </p>
            <h2 className='mt-1 font-semibold'>
              {t(
                isEditing
                  ? 'settings.identities.edit'
                  : 'settings.identities.new',
                {
                  defaultValue: isEditing ? 'Edit signature' : 'New signature',
                },
              )}
            </h2>
          </div>
        </div>

        <div className='grid gap-2'>
          <span className='text-sm font-medium' id='mail-signature-account'>
            {t('settings.identities.account', {
              defaultValue: 'Mail account',
            })}
          </span>
          <MailSelect
            aria-labelledby='mail-signature-account'
            disabled={busy || accounts.length === 0}
            onValueChange={(accountId) => {
              if (accountId !== activeAccountId)
                discard.confirm(() => selectAccount(accountId));
            }}
            options={accounts.map((account) => ({
              value: account.id,
              label: account.displayName
                ? `${account.displayName} · ${account.address}`
                : account.address,
            }))}
            placeholder={t('settings.identities.chooseAccount', {
              defaultValue: 'Select a mail account',
            })}
            value={activeAccountId ?? ''}
          />
        </div>

        <div className='grid gap-2'>
          <label className='text-sm font-medium' htmlFor='mail-signature-name'>
            {t('settings.identities.name', {
              defaultValue: 'Signature name',
            })}
          </label>
          <Input
            disabled={busy || !selectedAccount}
            id='mail-signature-name'
            onChange={(event) =>
              setDraft((current) => ({
                ...current,
                name: event.target.value,
              }))
            }
            placeholder={t('settings.identities.name', {
              defaultValue: 'Signature name',
            })}
            value={draft.name}
          />
        </div>

        <div className='grid gap-2'>
          <span
            className='text-sm font-medium'
            id='mail-signature-editor-label'
          >
            {t('settings.identities.signatureFor', {
              defaultValue: 'Signature content',
            })}
          </span>
          <MailRichTextEditor
            ariaLabel={t('settings.identities.signatureFor', {
              defaultValue: 'Signature content',
            })}
            disabled={busy || !selectedAccount}
            labelledBy='mail-signature-editor-label'
            labels={mailEditorLabels(t)}
            onUploadImage={uploadImage}
            onChange={(value) =>
              setDraft((current) => ({
                ...current,
                html: value.html,
                text: value.text,
              }))
            }
            placeholder={t('settings.identities.signaturePlaceholder', {
              defaultValue: 'Signature appended to outgoing messages',
            })}
            value={draft.html}
          />
        </div>

        <label className='flex items-start gap-3 text-sm'>
          <Checkbox
            checked={draft.isDefault}
            className='mt-0.5'
            disabled={busy || !selectedAccount}
            onCheckedChange={(checked) =>
              setDraft((current) => ({ ...current, isDefault: checked }))
            }
          />
          <span className='grid gap-0.5'>
            <span className='font-medium'>
              {t('personal.defaultSignature', {
                defaultValue: 'Use as the default signature',
              })}
            </span>
            <span className='text-xs text-muted-foreground'>
              {t('personal.defaultSignatureHint', {
                defaultValue:
                  'Added to new messages written from this account. An account has one default signature.',
              })}
            </span>
          </span>
        </label>

        <MailManagementFormActions
          editing={isEditing}
          busy={busy}
          disabled={!selectedAccount || !draft.name.trim()}
          submitLabel={t(
            isEditing ? 'settings.identities.save' : 'settings.identities.add',
            {
              defaultValue: isEditing ? 'Save signature' : 'Add signature',
            },
          )}
          savingLabel={t('settings.identities.saving', {
            defaultValue: 'Saving…',
          })}
          cancelLabel={t('settings.identities.cancel', {
            defaultValue: 'Cancel',
          })}
          onSubmit={save}
          onCancel={resetDraft}
        />
      </Card>

      <Dialog
        open={Boolean(signatureToDelete)}
        onOpenChange={(open) => {
          if (!open && !busy) setSignatureToDelete(undefined);
        }}
      >
        <DialogContent
          closeLabel={t('settings.identities.close', { defaultValue: 'Close' })}
        >
          <DialogHeader>
            <DialogTitle>
              {t('settings.identities.deleteTitle', {
                defaultValue: 'Delete signature?',
              })}
            </DialogTitle>
            <DialogDescription>
              {t('settings.identities.deleteDescription', {
                defaultValue:
                  'This permanently deletes the signature. This action cannot be undone.',
              })}
            </DialogDescription>
          </DialogHeader>
          <p className='mt-4 text-sm font-medium break-words'>
            {signatureToDelete?.name}
          </p>
          {deleteError ? (
            <p role='alert' className='mt-4 text-sm text-destructive'>
              {deleteError}
            </p>
          ) : null}
          <DialogFooter>
            <Button
              disabled={busy}
              onClick={() => setSignatureToDelete(undefined)}
              type='button'
              variant='outline'
            >
              {t('settings.identities.cancel', { defaultValue: 'Cancel' })}
            </Button>
            <Button
              disabled={busy}
              onClick={confirmDelete}
              type='button'
              variant='destructive'
            >
              <Trash2 aria-hidden='true' className='size-4' />
              {busy
                ? t('settings.identities.deleting', {
                    defaultValue: 'Deleting…',
                  })
                : t('settings.identities.delete', {
                    defaultValue: 'Delete signature',
                  })}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {discard.dialog}
    </div>
  );
}

function signatureDraft(signature: MailSignature): SignatureDraft {
  return {
    id: signature.id,
    name: signature.name,
    text: signature.text,
    html: signature.html ?? plainTextToMailHtml(signature.text),
    isDefault: signature.isDefault,
  };
}
