import { useTranslation } from '@nocobase/i18n/client';
import { BookOpen, Info } from 'lucide-react';
import type { ReactElement, ReactNode } from 'react';

import { MailStatusBadge } from '../../components/mail-status-badge.js';
import { Button } from '../../components/ui/button.js';
import type { MailSettingsResource } from '../../hooks/use-mail-settings.js';
import type {
  MailSettingsOverview,
  MailSettingValue,
} from '../../mail-client.js';
import { MAIL_PLUGIN_NS } from '../../namespace.js';
import { absoluteUrl, RUNTIME_ENVIRONMENT_VARIABLES } from './model.js';
import { SkeletonRows } from '../../components/mail-skeleton-rows.js';
import { TabError } from '../../components/mail-tab-error.js';
import { CopyField, SourceBadge } from './shared.js';

type RuntimeKey = keyof typeof RUNTIME_ENVIRONMENT_VARIABLES;

interface RuntimeRow {
  /** The locale key of its name and description under `pages.settings.runtime`. */
  readonly label: string;
  readonly key: RuntimeKey | 'credentialVault';
  readonly value: ReactNode;
}

/**
 * The runtime configuration, read only, in three groups: each value with where it comes from and, for an environment
 * variable, which one. Nothing here can be edited; the guide says how.
 */
export function RuntimeTab({
  overview,
  onOpenGuide,
}: {
  readonly overview: MailSettingsResource<MailSettingsOverview>;
  readonly onOpenGuide: () => void;
}): ReactElement {
  const { t } = useTranslation(MAIL_PLUGIN_NS);
  if (!overview.data) {
    if (overview.error)
      return <TabError message={overview.error} onRetry={overview.reload} />;
    return <SkeletonRows rows={6} />;
  }
  const runtime = overview.data.runtime;
  const copyLabel = (name: string) =>
    t('pages.settings.copyItem', { defaultValue: 'Copy {{item}}', item: name });
  const url = (value: string, label: string) => (
    <CopyField label={copyLabel(label)} value={value} />
  );
  const groups: readonly (readonly [string, readonly RuntimeRow[]])[] = [
    [
      'sync',
      [
        {
          label: 'automaticSyncInterval',
          key: 'automaticSyncIntervalMinutes',
          value: t('pages.settings.runtime.minutes', {
            count: runtime.automaticSyncIntervalMinutes.value,
            defaultValue: '{{count}} minutes',
          }),
        },
        {
          label: 'syncBatchSize',
          key: 'syncBatchSize',
          value: String(runtime.syncBatchSize.value),
        },
        {
          label: 'logRetention',
          key: 'logRetentionDays',
          value:
            runtime.logRetentionDays.value > 0
              ? t('pages.settings.runtime.days', {
                  count: runtime.logRetentionDays.value,
                  defaultValue: '{{count}} days',
                })
              : t('pages.settings.runtime.keepForever', {
                  defaultValue: 'Kept forever',
                }),
        },
      ],
    ],
    [
      'oauth',
      [
        {
          label: 'oauthCallbackUrl',
          key: 'oauthCallbackUrl',
          value: url(
            runtime.oauthCallbackUrl.value,
            t('pages.settings.runtime.oauthCallbackUrl', {
              defaultValue: 'OAuth redirect URL',
            }),
          ),
        },
        {
          label: 'oauthReturnUrl',
          key: 'oauthReturnUrl',
          value: url(
            absoluteUrl(runtime.oauthReturnUrl.value),
            t('pages.settings.runtime.oauthReturnUrl', {
              defaultValue: 'Page after authorization',
            }),
          ),
        },
      ],
    ],
    [
      'push',
      [
        {
          label: 'pushWebhook',
          key: 'pushWebhookUrl',
          value: runtime.pushWebhookUrl.value
            ? url(
                runtime.pushWebhookUrl.value,
                t('pages.settings.runtime.pushWebhook', {
                  defaultValue: 'Push webhook',
                }),
              )
            : t('pages.settings.runtime.notConfigured', {
                defaultValue: 'Not configured',
              }),
        },
        {
          label: 'pushSecret',
          key: 'pushWebhookSecretConfigured',
          value: runtime.pushWebhookSecretConfigured.value ? (
            <MailStatusBadge
              label={t('pages.settings.set', { defaultValue: 'Set' })}
              tone='success'
            />
          ) : (
            t('pages.settings.notSet', { defaultValue: 'Not set' })
          ),
        },
        {
          label: 'jobs',
          key: 'jobs',
          value: runtime.jobs.value ? (
            <code className='font-mono'>{runtime.jobs.value}</code>
          ) : (
            t('pages.settings.runtime.jobsDefault', {
              defaultValue: 'Follows jobs.default',
            })
          ),
        },
        {
          label: 'credentialVault',
          key: 'credentialVault',
          value:
            runtime.credentialVault.value === 'application'
              ? t('pages.settings.runtime.vaultApplication', {
                  defaultValue: 'Registered by the application',
                })
              : t('pages.settings.runtime.vaultBuiltin', {
                  defaultValue: 'Built in, in the application database',
                }),
        },
      ],
    ],
  ];
  return (
    <div className='space-y-4'>
      {overview.error ? (
        <TabError message={overview.error} onRetry={overview.reload} />
      ) : null}
      {groups.map(([group, rows]) => (
        <section
          className='overflow-hidden rounded-xl border'
          data-slot='mail-runtime-group'
          key={group}
        >
          <h2 className='border-b bg-muted/30 px-4 py-3 text-sm font-semibold'>
            {t(`pages.settings.runtime.groups.${group}`, {
              defaultValue: group,
            })}
          </h2>
          <dl className='divide-y'>
            {rows.map((row) => {
              const setting = runtime[row.key] as MailSettingValue<unknown>;
              return (
                <div
                  className='grid gap-2 px-4 py-3 text-sm md:grid-cols-2 md:gap-6'
                  data-slot='mail-runtime-row'
                  key={row.label}
                >
                  <dt>
                    <p className='font-medium'>
                      {t(`pages.settings.runtime.${row.label}`, {
                        defaultValue: row.label,
                      })}
                    </p>
                    <p className='mt-0.5 text-muted-foreground'>
                      {t(`pages.settings.runtime.${row.label}Effect`, {
                        defaultValue: '',
                      })}
                    </p>
                  </dt>
                  <dd className='grid min-w-0 justify-items-start gap-1.5'>
                    <span className='min-w-0 max-w-full font-medium'>
                      {row.value}
                    </span>
                    {row.key === 'credentialVault' &&
                    setting.source === 'default' ? null : (
                      <SourceBadge
                        source={setting.source}
                        variable={
                          row.key === 'credentialVault'
                            ? undefined
                            : RUNTIME_ENVIRONMENT_VARIABLES[row.key]
                        }
                      />
                    )}
                  </dd>
                </div>
              );
            })}
          </dl>
        </section>
      ))}
      <footer className='flex flex-col gap-3 rounded-xl border bg-muted/30 p-4 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between'>
        <span className='flex items-start gap-2'>
          <Info aria-hidden='true' className='mt-0.5 size-4 shrink-0' />
          {t('pages.settings.runtime.readOnly', {
            defaultValue:
              'Read only: these settings come from config.yml and MAIL_* environment variables and apply after a restart.',
          })}
        </span>
        <Button
          className='self-start sm:self-auto'
          onClick={onOpenGuide}
          size='sm'
          variant='outline'
        >
          <BookOpen aria-hidden='true' className='size-4' />
          {t('pages.settings.howToChange', { defaultValue: 'How to change' })}
        </Button>
      </footer>
    </div>
  );
}
