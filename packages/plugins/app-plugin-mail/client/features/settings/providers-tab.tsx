import { useTranslation } from '@nocobase/i18n/client';
import { AlertTriangle, BookOpen, Info, SlidersHorizontal } from 'lucide-react';
import type { ReactElement, ReactNode } from 'react';
import { Link } from 'react-router';

import { ConfigSectionHref } from '../../components/config-section-link.js';
import { MailStatusBadge } from '../../components/mail-status-badge.js';
import { Button } from '../../components/ui/button.js';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../../components/ui/dialog.js';
import { cn } from '../../lib/utils.js';
import type { MailSettingsOverview } from '../../mail-client.js';
import { MAIL_PLUGIN_NS } from '../../namespace.js';
import { useProviderTitle } from './hooks.js';
import {
  mailProviderNotes,
  type MailProviderNote,
  type MailSettingsProvider,
} from './model.js';
import { CopyField, DefinitionRows, ProviderIcon } from './shared.js';
import { SkeletonRows } from '../../components/mail-skeleton-rows.js';
import { TabError } from '../../components/mail-tab-error.js';
import type { MailSettingsResource } from '../../hooks/use-mail-settings.js';

function NoteText({ note }: { readonly note: MailProviderNote }): ReactElement {
  const { t } = useTranslation(MAIL_PLUGIN_NS);
  return (
    <>
      {t(`pages.settings.notes.${note.key}`, {
        defaultValue: note.key,
        count: note.count,
        secret: note.secret,
      })}
    </>
  );
}

function NoteLines({
  notes,
}: {
  readonly notes: readonly MailProviderNote[];
}): ReactElement | null {
  if (!notes.length) return null;
  return (
    <ul className='mt-1 grid gap-1 text-sm'>
      {notes.map((note) => (
        <li
          className={cn(
            'flex items-start gap-1.5',
            note.level === 'attention'
              ? 'text-(--status-warning)'
              : 'text-muted-foreground',
          )}
          data-slot='mail-provider-note'
          key={note.key + (note.secret ?? '')}
        >
          {note.level === 'attention' ? (
            <AlertTriangle
              aria-hidden='true'
              className='mt-0.5 size-4 shrink-0'
            />
          ) : (
            <Info aria-hidden='true' className='mt-0.5 size-4 shrink-0' />
          )}
          <span className='min-w-0'>
            <NoteText note={note} />
          </span>
        </li>
      ))}
    </ul>
  );
}

/**
 * The configured Providers, read only: each one's type, name, state, account counts and what needs attention, with
 * its configuration in a dialog. Nothing here adds or changes a Provider; the guide says how.
 */
export function ProvidersTab({
  overview,
  onShowAccounts,
  onShowProvider,
  onOpenGuide,
}: {
  readonly overview: MailSettingsResource<MailSettingsOverview>;
  readonly onShowAccounts: (provider: string, status?: string) => void;
  readonly onShowProvider: (provider: MailSettingsProvider) => void;
  readonly onOpenGuide: () => void;
}): ReactElement {
  const { t } = useTranslation(MAIL_PLUGIN_NS);
  const title = useProviderTitle();
  if (!overview.data) {
    if (overview.error)
      return <TabError message={overview.error} onRetry={overview.reload} />;
    return <SkeletonRows rows={4} />;
  }
  const providers = overview.data.providers.filter(
    (provider) => provider.source === 'config',
  );
  const callbackUrl = overview.data.runtime.oauthCallbackUrl.value;
  const guideLabel = t('pages.settings.providers.howTo', {
    defaultValue: 'How to add or change Providers',
  });
  return (
    <div className='space-y-4'>
      {overview.error ? (
        <TabError message={overview.error} onRetry={overview.reload} />
      ) : null}
      {providers.length ? (
        <ul
          className='divide-y overflow-hidden rounded-xl border'
          data-slot='mail-provider-list'
        >
          {providers.map((provider) => {
            const notes = mailProviderNotes(provider);
            const attention = notes.some((note) => note.level === 'attention');
            return (
              <li
                className={cn(
                  'flex gap-3 p-4 sm:items-center sm:gap-4',
                  !provider.enabled && 'bg-muted/40',
                )}
                data-slot='mail-provider-row'
                key={`${provider.type}:${provider.name}`}
              >
                <ProviderIcon
                  className={cn(!provider.enabled && 'opacity-60')}
                  type={provider.type}
                />
                <div className='grid min-w-0 flex-1 gap-3 sm:flex sm:items-center sm:gap-4'>
                  <div
                    className={cn(
                      'min-w-0 flex-1',
                      !provider.enabled && 'opacity-70',
                    )}
                  >
                    <p className='flex flex-wrap items-center gap-x-2 gap-y-1'>
                      <button
                        className='font-semibold hover:underline focus-visible:underline focus-visible:outline-none'
                        onClick={() => onShowProvider(provider)}
                        type='button'
                      >
                        {title(provider)}
                      </button>
                      <code className='break-all font-mono text-sm text-muted-foreground'>
                        {provider.name}
                      </code>
                      {!provider.enabled ? (
                        <MailStatusBadge
                          label={t('pages.settings.providers.disabled', {
                            defaultValue: 'Disabled',
                          })}
                        />
                      ) : null}
                      {attention ? (
                        <MailStatusBadge
                          label={t('pages.settings.providers.attention', {
                            defaultValue: 'Needs attention',
                          })}
                          tone='warning'
                        />
                      ) : null}
                    </p>
                    <NoteLines notes={notes} />
                  </div>
                  <div className='flex items-center justify-between gap-4 sm:justify-end'>
                    <div className='flex flex-wrap items-center gap-x-2 text-sm sm:grid sm:justify-items-end sm:gap-0.5'>
                      <AccountCountLink
                        count={provider.accountCount}
                        onClick={() => onShowAccounts(provider.name)}
                      />
                      {provider.attentionCount > 0 ? (
                        <button
                          className='text-(--status-warning) hover:underline'
                          onClick={() =>
                            onShowAccounts(
                              provider.name,
                              'reauthorizationRequired',
                            )
                          }
                          type='button'
                        >
                          {t('pages.settings.providers.reauthorization', {
                            count: provider.attentionCount,
                            defaultValue: '{{count}} need reauthorization',
                          })}
                        </button>
                      ) : provider.enabled && provider.accountCount > 0 ? (
                        <span className='text-muted-foreground'>
                          {t('pages.settings.providers.allHealthy', {
                            defaultValue: 'All healthy',
                          })}
                        </span>
                      ) : null}
                    </div>
                    <Button
                      aria-label={t('pages.settings.providers.viewNamed', {
                        defaultValue: 'View {{name}}',
                        name: provider.name,
                      })}
                      onClick={() => onShowProvider(provider)}
                      size='sm'
                      variant='outline'
                    >
                      {t('pages.settings.providers.view', {
                        defaultValue: 'View',
                      })}
                    </Button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <div
          className='rounded-xl border border-dashed px-6 py-10 text-center'
          data-slot='mail-providers-empty'
        >
          <p className='font-semibold'>
            {t('pages.settings.providers.emptyTitle', {
              defaultValue: 'No mail Providers yet',
            })}
          </p>
          <p className='mx-auto mt-2 max-w-2xl text-sm text-muted-foreground'>
            {t('pages.settings.providers.emptyDescription', {
              defaultValue:
                'Members need a Provider before they can connect a mailbox in Personal settings › Mail accounts. Add Providers under mail.providers in config.yml and restart the application.',
            })}
          </p>
          <ConfigSectionHref section='mail'>
            {(access) => (
              <div className='mt-4 flex flex-wrap justify-center gap-2'>
                {access?.canManage ? (
                  <Button
                    nativeButton={false}
                    render={<Link to={access.href} />}
                    role='link'
                    data-config-section-link='mail'
                  >
                    <SlidersHorizontal aria-hidden='true' className='size-4' />
                    {t('configForms.links.addProvider')}
                  </Button>
                ) : null}
                <Button
                  onClick={onOpenGuide}
                  variant={access?.canManage ? 'outline' : 'default'}
                >
                  <BookOpen aria-hidden='true' className='size-4' />
                  {t('pages.settings.providers.howToAdd', {
                    defaultValue: 'How to add a Provider',
                  })}
                </Button>
              </div>
            )}
          </ConfigSectionHref>
        </div>
      )}
      <footer className='flex flex-col gap-3 rounded-xl border bg-muted/30 p-4 text-sm sm:flex-row sm:flex-wrap sm:items-center'>
        <span className='text-muted-foreground'>
          {t('pages.settings.callbackUrl', {
            defaultValue: 'OAuth redirect URL',
          })}
        </span>
        <CopyField
          label={t('pages.settings.copyCallbackUrl', {
            defaultValue: 'Copy the OAuth redirect URL',
          })}
          value={callbackUrl}
        />
        {providers.length ? (
          <Button
            className='self-start sm:ml-auto sm:self-auto'
            onClick={onOpenGuide}
            size='sm'
            variant='outline'
          >
            <BookOpen aria-hidden='true' className='size-4' />
            {guideLabel}
          </Button>
        ) : null}
      </footer>
    </div>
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
  const label = t('pages.settings.providers.accountCount', {
    count,
    defaultValue: '{{count}} accounts',
  });
  if (count === 0)
    return <span className='text-muted-foreground'>{label}</span>;
  return (
    <button
      className='font-medium text-primary hover:underline'
      onClick={onClick}
      type='button'
    >
      {label}
    </button>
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
  readonly onOpenGuide: (type: string) => void;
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
        className='max-w-2xl'
        closeLabel={t('pages.settings.close', { defaultValue: 'Close' })}
      >
        {provider ? (
          <>
            <DialogHeader className='pr-10'>
              <DialogTitle>
                {t('pages.settings.provider.title', {
                  defaultValue: 'Provider configuration',
                })}
              </DialogTitle>
              <DialogDescription>
                {t('pages.settings.provider.description', {
                  defaultValue:
                    'Read only. To change it, edit config.yml and restart the application.',
                })}
              </DialogDescription>
            </DialogHeader>
            <div className='mt-4 space-y-5'>
              {notes.some((note) => note.level === 'attention') ? (
                <ul
                  className='grid gap-1 rounded-lg border border-(--status-warning)/40 bg-(--status-warning-background) p-3 text-sm text-(--status-warning)'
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
                      defaultValue: 'Instance name',
                    }),
                    <code className='font-mono' key='name'>
                      {provider.name}
                    </code>,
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
                    t('pages.settings.provider.source', {
                      defaultValue: 'Source',
                    }),
                    <MailStatusBadge
                      key='source'
                      label={t(`pages.settings.sources.${provider.source}`, {
                        defaultValue: provider.source,
                      })}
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
                      <span
                        className='rounded-md bg-muted px-2 py-0.5 text-xs'
                        key={name}
                      >
                        {t(`capabilities.${name}`, { defaultValue: name })}
                      </span>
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
            <DialogFooter className='justify-between'>
              <Button
                onClick={() => onOpenGuide(provider.type)}
                variant='outline'
              >
                <BookOpen aria-hidden='true' className='size-4' />
                {t('pages.settings.howToChange', {
                  defaultValue: 'How to change',
                })}
              </Button>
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
