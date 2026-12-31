import {
  ListEmpty,
  ListError,
  ListNoResults,
  useToaster,
} from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import {
  AlertTriangle,
  BookOpen,
  EllipsisVertical,
  Search,
  Server,
  X,
} from 'lucide-react';
import { useState, type ReactElement, type ReactNode } from 'react';

import { MailConfirmDialog } from '../../components/mail-confirm-dialog.js';
import { MailDataList } from '../../components/mail-data-list.js';
import { MailSelect } from '../../components/mail-select.js';
import {
  MobileFilterField,
  MobileFilterSheet,
} from '../../components/mobile-filter-sheet.js';
import { useIsPhone } from '../../components/use-is-phone.js';
import { MailStatusBadge } from '../../components/mail-status-badge.js';
import { TabError } from '../../components/mail-tab-error.js';
import { MailTablePagination } from '../../components/mail-table-pagination.js';
import { Badge } from '../../components/ui/badge.js';
import { Button } from '../../components/ui/button.js';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../../components/ui/dialog.js';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../../components/ui/dropdown-menu.js';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from '../../components/ui/input-group.js';
import type { MailSettingsResource } from '../../hooks/use-mail-settings.js';
import { useMailTablePage } from '../../hooks/use-mail-table-page.js';
import {
  mailErrorMessage,
  type MailSettingsChange,
  type MailSettingsOverview,
} from '../../mail-client.js';
import { mailProviderName } from '../../lib/mail-provider-label.js';
import { MAIL_PLUGIN_NS } from '../../namespace.js';
import { useMailClient } from '../../runtime.js';
import { useProviderTitle, useSavedToast } from './hooks.js';
import {
  mailProviderNotes,
  type MailProviderNote,
  type MailSettingsProvider,
} from './model.js';
import { CopyField, DefinitionRows } from './shared.js';

function NoteText({ note }: { readonly note: MailProviderNote }): ReactElement {
  const { t } = useTranslation(MAIL_PLUGIN_NS);
  return (
    <>
      {t(`pages.settings.notes.${note.key}`, {
        defaultValue: note.key,
        count: note.count,
        // The field as the form names it, such as Client Secret, not its key in config.yml.
        secret:
          note.secret &&
          t(`pages.settings.provider.fields.${note.secret}`, {
            defaultValue: note.secret,
          }),
      })}
    </>
  );
}

/** The configured Providers as a table; those who may not change them open them read only. */
export function ProvidersTab({
  overview,
  canEdit,
  onShowAccounts,
  onShowProvider,
  onEditProvider,
}: {
  readonly overview: MailSettingsResource<MailSettingsOverview>;
  /** Whether the viewer may change Providers. */
  readonly canEdit: boolean;
  readonly onShowAccounts: (provider: string, status?: string) => void;
  readonly onShowProvider: (provider: MailSettingsProvider) => void;
  readonly onEditProvider: (provider: MailSettingsProvider) => void;
}): ReactElement {
  const { t } = useTranslation(MAIL_PLUGIN_NS);
  const title = useProviderTitle();
  const isPhone = useIsPhone();
  const [query, setQuery] = useState('');
  const [type, setType] = useState('');
  const [status, setStatus] = useState('');
  const providers = (overview.data?.providers ?? []).filter(
    (provider) => provider.source === 'config',
  );
  const search = query.trim().toLowerCase();
  const matches = providers.filter(
    (provider) =>
      (!type || provider.type === type) &&
      (!status || provider.enabled === (status === 'enabled')) &&
      (!search ||
        `${mailProviderName(provider, t)} ${title(provider)}`
          .toLowerCase()
          .includes(search)),
  );
  const table = useMailTablePage(matches);
  if (!overview.data && overview.error)
    return (
      <ListError
        description={overview.error}
        onRetry={overview.reload}
        retrying={overview.loading}
      />
    );
  const filtered = Boolean(query || type || status);
  const clearFilters = () => {
    setQuery('');
    setType('');
    setStatus('');
  };
  // Nothing to search or filter until a Provider exists.
  const isEmpty = overview.data !== undefined && providers.length === 0;
  const filterCount = (type ? 1 : 0) + (status ? 1 : 0);
  const typeOptions = [
    {
      value: '',
      label: t('pages.settings.providers.allTypes', {
        defaultValue: 'All types',
      }),
    },
    ...[...new Map(providers.map((item) => [item.type, item]))].map(
      ([value, item]) => ({ value, label: title(item) }),
    ),
  ];
  const enabledLabel = t('pages.settings.provider.enabled', {
    defaultValue: 'Enabled',
  });
  const disabledLabel = t('pages.settings.providers.disabled', {
    defaultValue: 'Disabled',
  });
  const statusOptions = [
    {
      value: '',
      label: t('pages.settings.providers.allStatuses', {
        defaultValue: 'All statuses',
      }),
    },
    { value: 'enabled', label: enabledLabel },
    { value: 'disabled', label: disabledLabel },
  ];
  const open = (provider: MailSettingsProvider) =>
    canEdit && provider.editable
      ? onEditProvider(provider)
      : onShowProvider(provider);
  const searchInput = (className: string) => (
    <InputGroup className={className}>
      <InputGroupAddon>
        <Search aria-hidden='true' />
      </InputGroupAddon>
      <InputGroupInput
        aria-label={t('pages.settings.providers.search', {
          defaultValue: 'Search Providers',
        })}
        onChange={(event) => setQuery(event.target.value)}
        placeholder={t('pages.settings.providers.search', {
          defaultValue: 'Search Providers',
        })}
        value={query}
      />
      {query ? (
        <InputGroupAddon align='inline-end'>
          <InputGroupButton
            aria-label={t('pages.settings.clearSearch', {
              defaultValue: 'Clear search',
            })}
            onClick={() => setQuery('')}
            size='icon-xs'
          >
            <X aria-hidden='true' />
          </InputGroupButton>
        </InputGroupAddon>
      ) : null}
    </InputGroup>
  );
  return (
    <div className='space-y-4'>
      {overview.error ? (
        <TabError message={overview.error} onRetry={overview.reload} />
      ) : null}
      {isEmpty ? null : isPhone ? (
        <div className='flex items-center gap-2'>
          {searchInput('min-w-0 flex-1')}
          <MobileFilterSheet
            title={t('workspace.filter', { defaultValue: 'Filter' })}
            count={filterCount}
            clearLabel={t('pages.settings.clearFilters', {
              defaultValue: 'Clear filters',
            })}
            onClear={clearFilters}
          >
            <MobileFilterField
              label={t('pages.settings.provider.type', {
                defaultValue: 'Type',
              })}
            >
              <MailSelect
                aria-label={t('pages.settings.provider.type', {
                  defaultValue: 'Type',
                })}
                className='w-full data-placeholder:text-foreground'
                onValueChange={setType}
                options={typeOptions}
                value={type}
              />
            </MobileFilterField>
            <MobileFilterField
              label={t('pages.settings.provider.status', {
                defaultValue: 'Status',
              })}
            >
              <MailSelect
                aria-label={t('pages.settings.provider.status', {
                  defaultValue: 'Status',
                })}
                className='w-full data-placeholder:text-foreground'
                onValueChange={setStatus}
                options={statusOptions}
                value={status}
              />
            </MobileFilterField>
          </MobileFilterSheet>
        </div>
      ) : (
        <div className='flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center'>
          {searchInput('sm:w-72')}
          <MailSelect
            aria-label={t('pages.settings.provider.type', {
              defaultValue: 'Type',
            })}
            className='sm:w-44 data-placeholder:text-foreground'
            onValueChange={setType}
            options={typeOptions}
            value={type}
          />
          <MailSelect
            aria-label={t('pages.settings.provider.status', {
              defaultValue: 'Status',
            })}
            className='sm:w-44 data-placeholder:text-foreground'
            onValueChange={setStatus}
            options={statusOptions}
            value={status}
          />
          {/* Without a match the message below the filters clears them. */}
          {filtered && matches.length > 0 ? (
            <Button onClick={clearFilters} variant='ghost'>
              {t('pages.settings.clearFilters', {
                defaultValue: 'Clear filters',
              })}
            </Button>
          ) : null}
        </div>
      )}
      <MailDataList
        columns={[
          {
            key: 'name',
            header: t('pages.settings.provider.name', { defaultValue: 'Name' }),
            cell: (provider) => (
              <Button
                className='h-auto p-0 text-left break-all whitespace-normal text-foreground'
                onClick={() => open(provider)}
                variant='link'
              >
                {mailProviderName(provider, t)}
              </Button>
            ),
          },
          {
            key: 'type',
            header: t('pages.settings.provider.type', { defaultValue: 'Type' }),
            cell: title,
          },
          {
            key: 'status',
            header: t('pages.settings.provider.status', {
              defaultValue: 'Status',
            }),
            cell: (provider) => (
              <span className='grid justify-items-start gap-1'>
                <MailStatusBadge
                  label={provider.enabled ? enabledLabel : disabledLabel}
                  tone={provider.enabled ? 'success' : 'neutral'}
                />
                {mailProviderNotes(provider)
                  .filter((note) => note.level === 'attention')
                  .map((note) => (
                    <span
                      className='flex items-start gap-1.5 text-(--status-warning)'
                      data-slot='mail-provider-note'
                      key={note.key + (note.secret ?? '')}
                    >
                      <AlertTriangle
                        aria-hidden='true'
                        className='mt-0.5 size-3.5 shrink-0'
                      />
                      {note.key === 'reauthorization' ? (
                        <Button
                          className='h-auto p-0 text-left font-normal whitespace-normal text-(--status-warning)'
                          onClick={() =>
                            onShowAccounts(
                              provider.name,
                              'reauthorizationRequired',
                            )
                          }
                          variant='link'
                        >
                          <NoteText note={note} />
                        </Button>
                      ) : (
                        <span>
                          <NoteText note={note} />
                        </span>
                      )}
                    </span>
                  ))}
              </span>
            ),
          },
          {
            key: 'accounts',
            header: t('pages.settings.provider.accounts', {
              defaultValue: 'Connected accounts',
            }),
            cell: (provider) => (
              <AccountCountLink
                count={provider.accountCount}
                onClick={() => onShowAccounts(provider.name)}
              />
            ),
          },
          {
            key: 'actions',
            header: '',
            className: 'w-px',
            cell: (provider) => (
              <ProviderActions
                canEdit={canEdit && Boolean(provider.editable)}
                onChanged={overview.reload}
                onOpen={() => open(provider)}
                onView={() => onShowProvider(provider)}
                onShowAccounts={() => onShowAccounts(provider.name)}
                provider={provider}
                revision={overview.data?.configuration?.revision ?? ''}
              />
            ),
          },
        ]}
        empty={
          isEmpty ? (
            <ListEmpty
              description={t('pages.settings.providers.emptyHint', {
                defaultValue:
                  'Members can connect their mailboxes once a Provider is added.',
              })}
              icon={<Server />}
              title={t('pages.settings.providers.emptyTitle', {
                defaultValue: 'No mail Providers yet',
              })}
            />
          ) : (
            <ListNoResults onClear={clearFilters} />
          )
        }
        loading={!overview.data}
        rowKey={(provider) => provider.name}
        rows={table.rows}
        slot='mail-provider-row'
      />
      <MailTablePagination
        onPageChange={table.onPageChange}
        onPageSizeChange={table.onPageSizeChange}
        page={table.page}
        pageSize={table.pageSize}
        total={table.total}
      />
    </div>
  );
}

/** A row's menu: edit, enable or disable, and delete one added at runtime, or only View for who may not change it. */
function ProviderActions({
  provider,
  revision,
  canEdit,
  onOpen,
  onView,
  onChanged,
  onShowAccounts,
}: {
  readonly provider: MailSettingsProvider;
  readonly revision: string;
  readonly canEdit: boolean;
  readonly onOpen: () => void;
  /** Opens it read only, with what an editor cannot see in the form, such as its key and capabilities. */
  readonly onView: () => void;
  readonly onChanged: () => void;
  readonly onShowAccounts: () => void;
}): ReactElement {
  const { t } = useTranslation(MAIL_PLUGIN_NS);
  const mail = useMailClient();
  const toaster = useToaster();
  const showSaved = useSavedToast();
  const [asking, setAsking] = useState<'disable' | 'delete'>();
  const [busy, setBusy] = useState(false);
  const { name: id } = provider;
  const name = mailProviderName(provider, t);
  const inUse = provider.accountCount > 0;
  const run = async (
    action: () => Promise<MailSettingsChange | void>,
    done: string,
  ): Promise<void> => {
    setBusy(true);
    try {
      const change = await action();
      if (change) showSaved(done, change);
      else toaster.show({ type: 'success', title: done });
    } catch (cause) {
      toaster.show({
        type: 'error',
        title: mailErrorMessage(
          cause,
          t('errors.requestFailed', { defaultValue: 'Mail request failed.' }),
        ),
      });
    } finally {
      setBusy(false);
      setAsking(undefined);
      onChanged();
    }
  };
  const setEnabled = (enabled: boolean) =>
    run(
      () => mail.updateSettingsProvider(id, { revision, enabled }),
      enabled
        ? t('pages.settings.providers.enabledDone', {
            defaultValue: '{{name}} enabled',
            name,
          })
        : t('pages.settings.providers.disabledDone', {
            defaultValue: '{{name}} disabled',
            name,
          }),
    );
  const cancelLabel = t('pages.settings.form.cancel', {
    defaultValue: 'Cancel',
  });
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              aria-label={t('pages.settings.providers.actionsFor', {
                defaultValue: 'Actions for {{name}}',
                name,
              })}
              disabled={busy}
              size='icon-sm'
              variant='ghost'
            />
          }
        >
          <EllipsisVertical aria-hidden='true' />
        </DropdownMenuTrigger>
        <DropdownMenuContent align='end' className='w-auto min-w-40'>
          <DropdownMenuItem onClick={onOpen}>
            {canEdit
              ? t('pages.settings.providers.edit', { defaultValue: 'Edit' })
              : t('pages.settings.providers.view', { defaultValue: 'View' })}
          </DropdownMenuItem>
          {canEdit ? (
            <>
              <DropdownMenuItem onClick={onView}>
                {t('pages.settings.providers.view', { defaultValue: 'View' })}
              </DropdownMenuItem>
              <DropdownMenuItem
                disabled={provider.readonlyFields?.includes('enabled')}
                onClick={() => {
                  if (!provider.enabled) void setEnabled(true);
                  else if (inUse) setAsking('disable');
                  else void setEnabled(false);
                }}
              >
                {provider.enabled
                  ? t('pages.settings.providers.disable', {
                      defaultValue: 'Disable',
                    })
                  : t('pages.settings.providers.enable', {
                      defaultValue: 'Enable',
                    })}
              </DropdownMenuItem>
              {provider.deletable ? (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={() => setAsking('delete')}
                    variant='destructive'
                  >
                    {t('pages.settings.providers.delete', {
                      defaultValue: 'Delete',
                    })}
                  </DropdownMenuItem>
                </>
              ) : null}
            </>
          ) : null}
        </DropdownMenuContent>
      </DropdownMenu>
      <MailConfirmDialog
        busy={busy}
        cancelLabel={cancelLabel}
        confirmLabel={t('pages.settings.providers.disable', {
          defaultValue: 'Disable',
        })}
        description={t('pages.settings.providers.disableDescription', {
          count: provider.accountCount,
          defaultValue:
            '{{count}} connected accounts stop synchronizing and sending until you enable it again.',
        })}
        destructive
        onCancel={() => setAsking(undefined)}
        onConfirm={() => void setEnabled(false)}
        open={asking === 'disable'}
        title={t('pages.settings.providers.disableTitle', {
          defaultValue: 'Disable {{name}}?',
          name,
        })}
      />
      {inUse ? (
        <MailConfirmDialog
          cancelLabel={cancelLabel}
          confirmLabel={t('pages.settings.alerts.showAccounts', {
            defaultValue: 'View accounts',
          })}
          description={t('pages.settings.providers.inUseDescription', {
            count: provider.accountCount,
            defaultValue:
              '{{count}} accounts are still connected. Their members have to remove them first.',
          })}
          onCancel={() => setAsking(undefined)}
          onConfirm={() => {
            setAsking(undefined);
            onShowAccounts();
          }}
          open={asking === 'delete'}
          title={t('pages.settings.providers.inUseTitle', {
            defaultValue: '{{name}} is in use',
            name,
          })}
        />
      ) : (
        <MailConfirmDialog
          busy={busy}
          cancelLabel={cancelLabel}
          confirmLabel={t('pages.settings.providers.delete', {
            defaultValue: 'Delete',
          })}
          description={t('pages.settings.providers.deleteDescription', {
            defaultValue: 'Members can no longer connect mailboxes through it.',
          })}
          destructive
          onCancel={() => setAsking(undefined)}
          onConfirm={() =>
            void run(
              () => mail.deleteSettingsProvider(id, revision),
              t('pages.settings.providers.deleted', {
                defaultValue: '{{name}} deleted',
                name,
              }),
            )
          }
          open={asking === 'delete'}
          title={t('pages.settings.providers.deleteTitle', {
            defaultValue: 'Delete {{name}}?',
            name,
          })}
        />
      )}
    </>
  );
}

function AccountCountLink({
  count,
  onClick,
}: {
  readonly count: number;
  readonly onClick: () => void;
}): ReactElement {
  const { t } = useTranslation(MAIL_PLUGIN_NS);
  if (count === 0) return <span className='text-muted-foreground'>0</span>;
  return (
    <Button
      className='h-auto p-0'
      onClick={onClick}
      aria-label={t('pages.settings.providers.accountCount', {
        count,
        defaultValue: '{{count}} accounts',
      })}
      variant='link'
    >
      {count}
    </Button>
  );
}

/** One Provider's configuration, read only, with its secrets shown only as set or not. */
export function ProviderDialog({
  provider,
  callbackUrl,
  onClose,
  onOpenGuide,
}: {
  readonly provider?: MailSettingsProvider;
  readonly callbackUrl: string;
  readonly onClose: () => void;
  /** Given when Providers can only be changed in config.yml. */
  readonly onOpenGuide?: (type: string) => void;
}): ReactElement {
  const { t } = useTranslation(MAIL_PLUGIN_NS);
  const title = useProviderTitle();
  const notes = provider ? mailProviderNotes(provider) : [];
  return (
    <Dialog
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      open={Boolean(provider)}
    >
      <DialogContent
        className='sm:max-w-2xl'
        closeLabel={t('pages.settings.close', { defaultValue: 'Close' })}
      >
        {provider ? (
          <>
            <DialogHeader>
              <DialogTitle>
                {t('pages.settings.provider.title', {
                  defaultValue: 'Provider configuration',
                })}
              </DialogTitle>
            </DialogHeader>
            <div className='min-w-0 space-y-5'>
              {notes.some((note) => note.level === 'attention') ? (
                <ul
                  className='grid gap-1 rounded-lg border border-(--status-warning)/30 bg-(--status-warning-background) px-4 py-2.5 text-sm text-(--status-warning)'
                  role='note'
                >
                  {notes
                    .filter((note) => note.level === 'attention')
                    .map((note) => (
                      <li
                        className='flex items-start gap-2'
                        key={note.key + (note.secret ?? '')}
                      >
                        <AlertTriangle
                          aria-hidden='true'
                          className='mt-0.5 size-4 shrink-0'
                        />
                        <NoteText note={note} />
                      </li>
                    ))}
                </ul>
              ) : null}
              <DefinitionRows
                rows={[
                  [
                    t('pages.settings.provider.name', {
                      defaultValue: 'Name',
                    }),
                    mailProviderName(provider, t),
                  ],
                  [
                    t('pages.settings.provider.key', {
                      defaultValue: 'Configuration key',
                    }),
                    <CopyField
                      key='key'
                      label={t('pages.settings.provider.copyKey', {
                        defaultValue: 'Copy the configuration key',
                      })}
                      value={provider.name}
                    />,
                  ],
                  [
                    t('pages.settings.provider.type', { defaultValue: 'Type' }),
                    title(provider),
                  ],
                  [
                    t('pages.settings.provider.status', {
                      defaultValue: 'Status',
                    }),
                    <MailStatusBadge
                      key='status'
                      label={
                        provider.enabled
                          ? t('pages.settings.provider.enabled', {
                              defaultValue: 'Enabled',
                            })
                          : t('pages.settings.providers.disabled', {
                              defaultValue: 'Disabled',
                            })
                      }
                      tone={provider.enabled ? 'success' : 'neutral'}
                    />,
                  ],
                  [
                    t('pages.settings.provider.accounts', {
                      defaultValue: 'Connected accounts',
                    }),
                    String(provider.accountCount),
                  ],
                ]}
              />
              <section className='space-y-2'>
                <h3 className='text-sm font-semibold'>
                  {t('pages.settings.provider.settings', {
                    defaultValue: 'Settings',
                  })}
                </h3>
                <ProviderSettingRows provider={provider} />
              </section>
              <section className='space-y-2'>
                <h3 className='text-sm font-semibold'>
                  {t('pages.settings.provider.capabilities', {
                    defaultValue: 'Capabilities',
                  })}
                </h3>
                <div className='flex flex-wrap gap-1.5'>
                  {Object.entries(provider.capabilities)
                    .filter(([, enabled]) => enabled)
                    .map(([name]) => (
                      <Badge key={name} variant='secondary'>
                        {t(`capabilities.${name}`, { defaultValue: name })}
                      </Badge>
                    ))}
                </div>
              </section>
              {provider.connection === 'oauth' ? (
                <section className='space-y-2'>
                  <h3 className='text-sm font-semibold'>
                    {t('pages.settings.callbackUrl', {
                      defaultValue: 'OAuth redirect URL',
                    })}
                  </h3>
                  <CopyField
                    label={t('pages.settings.copyCallbackUrl', {
                      defaultValue: 'Copy the OAuth redirect URL',
                    })}
                    value={callbackUrl}
                  />
                </section>
              ) : null}
            </div>
            <DialogFooter>
              {onOpenGuide ? (
                <Button
                  className='sm:mr-auto'
                  onClick={() => onOpenGuide(provider.type)}
                  variant='outline'
                >
                  <BookOpen aria-hidden='true' />
                  {t('pages.settings.howToChange', {
                    defaultValue: 'How to change',
                  })}
                </Button>
              ) : null}
              <Button onClick={onClose}>
                {t('pages.settings.close', { defaultValue: 'Close' })}
              </Button>
            </DialogFooter>
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function ProviderSettingRows({
  provider,
}: {
  readonly provider: MailSettingsProvider;
}): ReactElement {
  const { t } = useTranslation(MAIL_PLUGIN_NS);
  const { settings } = provider;
  const notSet = (
    <span className='text-muted-foreground'>
      {t('pages.settings.notSet', { defaultValue: 'Not set' })}
    </span>
  );
  const secret = (name: string): ReactNode =>
    settings.secrets[name] === undefined ? (
      notSet
    ) : settings.secrets[name] ? (
      <MailStatusBadge
        label={t('pages.settings.set', { defaultValue: 'Set' })}
        tone='success'
      />
    ) : (
      <span className='text-(--status-warning)'>
        {t('pages.settings.notSet', { defaultValue: 'Not set' })}
      </span>
    );
  const server = (value: typeof settings.imap): ReactNode =>
    value?.host ? (
      <code className='break-all font-mono'>
        {`${value.host}${value.port ? `:${value.port}` : ''} · ${
          value.secure === false ? 'STARTTLS' : 'TLS'
        }`}
      </code>
    ) : (
      notSet
    );
  const label = (key: string, defaultValue: string) =>
    t(`pages.settings.provider.fields.${key}`, { defaultValue });
  const rows: (readonly [string, ReactNode])[] = [];
  if (provider.type === 'imap-smtp') {
    const certificateOff =
      settings.imap?.rejectUnauthorized === false ||
      settings.smtp?.rejectUnauthorized === false;
    rows.push(
      [label('imap', 'IMAP server'), server(settings.imap)],
      [label('smtp', 'SMTP server'), server(settings.smtp)],
      [
        label('certificateCheck', 'Certificate verification'),
        certificateOff ? (
          <span className='text-(--status-warning)'>
            {t('pages.settings.off', { defaultValue: 'Off' })}
          </span>
        ) : (
          t('pages.settings.on', { defaultValue: 'On' })
        ),
      ],
      [
        label('sentCopy', 'Sent copies'),
        settings.sentCopyMode === 'client'
          ? t('pages.settings.provider.sentCopyClient', {
              defaultValue: 'Saved by the application to {{folder}}',
              folder: settings.sentFolder ?? 'Sent',
            })
          : t('pages.settings.provider.sentCopyServer', {
              defaultValue: 'Saved by the mail server',
            }),
      ],
    );
  } else {
    if (settings.clientId !== undefined || provider.connection === 'oauth')
      rows.push([
        label('clientId', 'Client ID'),
        settings.clientId ? (
          <code className='break-all font-mono'>{settings.clientId}</code>
        ) : (
          notSet
        ),
      ]);
    if ('clientSecret' in settings.secrets)
      rows.push([
        label('clientSecret', 'Client Secret'),
        secret('clientSecret'),
      ]);
    if (provider.type === 'gmail') {
      rows.push([
        label('pushTopic', 'Push topic'),
        settings.pushTopicName ? (
          <code className='break-all font-mono'>{settings.pushTopicName}</code>
        ) : (
          <span className='text-muted-foreground'>
            {t('pages.settings.provider.noPushTopic', {
              defaultValue: 'Not set; new mail is checked at the sync interval',
            })}
          </span>
        ),
      ]);
      rows.push([
        label('quota', 'Quota'),
        settings.quota ? (
          <span className='grid'>
            {settings.quota.projectId ? (
              <code className='font-mono'>{settings.quota.projectId}</code>
            ) : null}
            {settings.quota.unitsPerUserPerMinute ? (
              <span>
                {t('pages.settings.provider.quotaPerUser', {
                  defaultValue: '{{count}} units per user per minute',
                  count: settings.quota.unitsPerUserPerMinute,
                })}
              </span>
            ) : null}
            {settings.quota.unitsPerProjectPerMinute ? (
              <span>
                {t('pages.settings.provider.quotaPerProject', {
                  defaultValue: '{{count}} units per project per minute',
                  count: settings.quota.unitsPerProjectPerMinute,
                })}
              </span>
            ) : null}
          </span>
        ) : (
          <span className='text-muted-foreground'>
            {t('pages.settings.provider.defaultQuota', {
              defaultValue: 'Gmail defaults',
            })}
          </span>
        ),
      ]);
    }
    if (provider.type === 'microsoft')
      rows.push([
        label('tenant', 'Tenant'),
        <code className='font-mono' key='tenant'>
          {settings.tenant ?? 'common'}
        </code>,
      ]);
  }
  for (const name of Object.keys(settings.secrets))
    if (name !== 'clientSecret') rows.push([label(name, name), secret(name)]);
  if (!rows.length)
    return (
      <p className='rounded-lg border p-4 text-sm text-muted-foreground'>
        {t('pages.settings.provider.noSettings', {
          defaultValue: 'This Provider has no settings to show.',
        })}
      </p>
    );
  return <DefinitionRows className='rounded-lg border p-4' rows={rows} />;
}
