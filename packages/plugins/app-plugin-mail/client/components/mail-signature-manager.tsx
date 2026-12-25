import {
  ListEmpty,
  ListError,
  ListNoResults,
  useToaster,
} from '@nocobase/app-client';
import { mailEditorLabels } from '../lib/mail-editor-labels.js';
import { ChevronDown, Mail, PenLine } from 'lucide-react';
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
import { Input } from './ui/input.js';
import { MailConfirmDialog } from './mail-confirm-dialog.js';
import { MailFormError } from './mail-form-error.js';
import { MailRichTextEditor } from './mail-rich-text-editor.js';
import { MailManagementFormActions } from './mail-management-form-actions.js';
import { MailManagementListItem } from './mail-management-list-item.js';
import { MailManagementListHeader } from './mail-management-list-header.js';
import { MailManagementListLoading } from './mail-management-list-state.js';
import { matchesMailSearch } from '../lib/mail-search.js';
import { MailSelect } from './mail-select.js';
import { StatusBadge } from './status-badge.js';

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
  // Until the first read succeeds nothing is known about the signatures, so neither a count nor an empty state is shown.
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [signatureToDelete, setSignatureToDelete] = useState<MailSignature>();
  const [deleteError, setDeleteError] = useState<string>();
  const [collapsedAccountIds, setCollapsedAccountIds] = useState<
    ReadonlySet<string>
  >(() => new Set());

  const describeError = useCallback(
    (cause: unknown): string =>
      mailErrorMessage(
        cause,
        t('errors.requestFailed', { defaultValue: 'Mail request failed.' }),
      ),
    [t],
  );
  const showError = useCallback(
    (cause: unknown): void => onError(describeError(cause)),
    [describeError, onError],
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
        setLoaded(true);
        setLoadError(undefined);
      })
      .catch((cause: unknown) => setLoadError(describeError(cause)))
      .finally(() => setLoading(false));
  }, [accounts, describeError, mail]);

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
      .catch((cause: unknown) => setDeleteError(describeError(cause)))
      .finally(() => setBusy(false));
  };

  if (!loaded && loadError)
    return (
      <ListError
        description={loadError}
        onRetry={loadSignatures}
        retrying={loading}
      />
    );

  return (
    <>
      <Card className='grid min-h-0 w-full overflow-hidden lg:h-full lg:grid-cols-[18rem_minmax(0,1fr)]'>
        <section className='flex min-h-0 min-w-0 flex-col'>
          <MailManagementListHeader
            clearSearchLabel={t('personal.clearSearch', {
              defaultValue: 'Clear search',
            })}
            count={loaded ? signatureCount : undefined}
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
            title={t('settings.identities.list', {
              defaultValue: 'Signatures',
            })}
          />

          {loadError ? (
            <div className='px-3 pb-3'>
              <MailFormError message={loadError} />
            </div>
          ) : null}
          {!loaded || (loading && signatureCount === 0) ? (
            <MailManagementListLoading
              label={t('settings.identities.loading', {
                defaultValue: 'Loading signatures…',
              })}
            />
          ) : accounts.length === 0 ? (
            <ListEmpty
              density='inline'
              icon={<Mail />}
              title={t('settings.accounts.emptyTitle', {
                defaultValue: 'No accounts connected.',
              })}
            />
          ) : signatureCount === 0 ? (
            <ListEmpty
              density='inline'
              description={t('settings.identities.emptyHint', {
                defaultValue: 'Create one for a connected mail account.',
              })}
              icon={<PenLine />}
              title={t('settings.identities.empty', {
                defaultValue: 'No signatures yet.',
              })}
            />
          ) : visibleAccounts.length === 0 ? (
            <ListNoResults density='inline' onClear={() => setQuery('')} />
          ) : (
            <div
              aria-label={t('settings.identities.list', {
                defaultValue: 'Signatures',
              })}
              className='flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto overscroll-contain px-3 pb-3'
              role='region'
            >
              {visibleAccounts.map((account) => {
                const signatures = (
                  signaturesByAccount[account.id] ?? []
                ).filter((signature) =>
                  matchesMailSearch(query, signature.name),
                );
                const collapsed = collapsedAccountIds.has(account.id);
                const accountPanelId = `mail-signatures-account-${encodeURIComponent(account.id)}`;

                return (
                  <div key={account.id}>
                    <Button
                      aria-controls={accountPanelId}
                      aria-expanded={!collapsed}
                      className='h-auto w-full justify-between gap-2 px-3 py-2 text-left text-xs font-normal text-muted-foreground hover:bg-accent aria-expanded:bg-transparent aria-expanded:text-muted-foreground aria-expanded:hover:bg-accent'
                      onClick={() => toggleAccount(account.id)}
                      type='button'
                      variant='ghost'
                    >
                      <span className='min-w-0'>
                        <span className='block truncate font-medium text-foreground'>
                          {account.address}
                        </span>
                        {account.displayName ? (
                          <span className='block truncate'>
                            {account.displayName}
                          </span>
                        ) : null}
                      </span>
                      <span className='flex shrink-0 items-center gap-2'>
                        <span className='tabular-nums'>
                          {signatures.length}
                        </span>
                        <ChevronDown
                          aria-hidden='true'
                          className={cn(
                            'transition-transform',
                            !collapsed && 'rotate-180',
                          )}
                        />
                      </span>
                    </Button>
                    <div
                      className='flex flex-col gap-0.5'
                      hidden={collapsed}
                      id={accountPanelId}
                    >
                      {signatures.length === 0 ? (
                        <p className='px-3 py-2 text-xs text-muted-foreground'>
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
                              actions={[
                                {
                                  key: 'default',
                                  label: signature.isDefault
                                    ? t('settings.identities.clearDefault', {
                                        defaultValue: 'Clear default',
                                      })
                                    : t('settings.identities.makeDefault', {
                                        defaultValue: 'Make default',
                                      }),
                                  disabled: busy,
                                  onClick: () =>
                                    toggleDefault(account, signature),
                                },
                                {
                                  key: 'delete',
                                  label: t('settings.identities.delete', {
                                    defaultValue: 'Delete signature',
                                  }),
                                  destructive: true,
                                  disabled: busy,
                                  onClick: () => {
                                    setDeleteError(undefined);
                                    setSignatureToDelete(signature);
                                  },
                                },
                              ]}
                              actionsLabel={t('personal.actionsFor', {
                                name: signature.name,
                                defaultValue: `Actions for ${signature.name}`,
                              })}
                            >
                              <span className='min-w-0 flex-1 truncate'>
                                {signature.name}
                              </span>
                              {signature.isDefault ? (
                                <StatusBadge>
                                  {t('settings.identities.default', {
                                    defaultValue: 'Default',
                                  })}
                                </StatusBadge>
                              ) : null}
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
        </section>

        <section className='flex min-h-0 min-w-0 flex-col border-t lg:border-t-0 lg:border-l'>
          <div className='min-h-0 flex-1 space-y-5 overflow-y-auto p-4'>
            <h2 className='text-base font-semibold'>
              {t(
                isEditing
                  ? 'settings.identities.edit'
                  : 'settings.identities.new',
                {
                  defaultValue: isEditing ? 'Edit signature' : 'New signature',
                },
              )}
            </h2>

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
              <label
                className='text-sm font-medium'
                htmlFor='mail-signature-name'
              >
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
          </div>
          <MailManagementFormActions
            editing={isEditing}
            busy={busy}
            disabled={!selectedAccount || !draft.name.trim()}
            submitLabel={t(
              isEditing
                ? 'settings.identities.save'
                : 'settings.identities.add',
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
        </section>
      </Card>

      <MailConfirmDialog
        busy={busy}
        busyLabel={t('settings.identities.deleting', {
          defaultValue: 'Deleting…',
        })}
        cancelLabel={t('settings.identities.cancel', {
          defaultValue: 'Cancel',
        })}
        confirmLabel={t('settings.identities.delete', {
          defaultValue: 'Delete signature',
        })}
        description={t('settings.identities.deleteDescription', {
          defaultValue:
            'This permanently deletes the signature. This action cannot be undone.',
        })}
        destructive
        error={deleteError}
        onCancel={() => setSignatureToDelete(undefined)}
        onConfirm={confirmDelete}
        open={Boolean(signatureToDelete)}
        title={t('settings.identities.deleteTitle', {
          defaultValue: 'Delete signature?',
        })}
      >
        <p className='text-sm font-medium wrap-anywhere'>
          {signatureToDelete?.name}
        </p>
      </MailConfirmDialog>
      {discard.dialog}
    </>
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
