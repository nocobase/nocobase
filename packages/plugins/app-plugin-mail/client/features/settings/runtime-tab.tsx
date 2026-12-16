import { useTranslation } from '@nocobase/i18n/client';
import { BookOpen, Pencil } from 'lucide-react';
import type { ReactElement, ReactNode } from 'react';

import { MailStatusBadge } from '../../components/mail-status-badge.js';
import { SkeletonRows } from '../../components/mail-skeleton-rows.js';
import { TabError } from '../../components/mail-tab-error.js';
import { Button } from '../../components/ui/button.js';
import type { MailSettingsResource } from '../../hooks/use-mail-settings.js';
import type { MailSettingsOverview } from '../../mail-client.js';
import { MAIL_PLUGIN_NS } from '../../namespace.js';
import {
  absoluteUrl,
  isPushOn,
  RUNTIME_ENVIRONMENT_VARIABLES,
  runtimeGroupEditable,
  type RuntimeGroup,
} from './model.js';
import { CopyField } from './shared.js';

interface RuntimeRow {
  /** The locale key of its name and explanation under `pages.settings.runtime`. */
  readonly label: string;
  /** The setting behind it, to say so when an environment variable keeps it from being changed. */
  readonly key: keyof typeof RUNTIME_ENVIRONMENT_VARIABLES;
  readonly value: ReactNode;
}

/**
 * The runtime settings an administrator acts on, each with what it does. Settings only a deployment decides, such as
 * the job queue and the credential store, are left out.
 */
export function RuntimeTab({
  overview,
  onEdit,
  onOpenGuide,
}: {
  readonly overview: MailSettingsResource<MailSettingsOverview>;
  /** Given to those who may change the settings here. */
  readonly onEdit?: (group: RuntimeGroup) => void;
  /** Given when the settings can only be changed in config.yml. */
  readonly onOpenGuide?: () => void;
}): ReactElement {
  const { t } = useTranslation(MAIL_PLUGIN_NS);
  if (!overview.data) {
    if (overview.error)
      return <TabError message={overview.error} onRetry={overview.reload} />;
    return <SkeletonRows rows={6} />;
  }
  const { runtime } = overview.data;
  const pushOn = isPushOn(runtime);
  const groups: readonly (readonly [RuntimeGroup, readonly RuntimeRow[]])[] = [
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
      'push',
      [
        {
          label: 'push',
          key: 'pushEnabled',
          value: (
            <MailStatusBadge
              label={
                pushOn
                  ? t('pages.settings.on', { defaultValue: 'On' })
                  : t('pages.settings.off', { defaultValue: 'Off' })
              }
              tone={pushOn ? 'success' : 'neutral'}
            />
          ),
        },
      ],
    ],
    [
      'oauth',
      [
        {
          label: 'oauthCallbackUrl',
          key: 'oauthCallbackUrl',
          value: (
            <CopyField
              label={t('pages.settings.copyCallbackUrl', {
                defaultValue: 'Copy the OAuth redirect URL',
              })}
              value={runtime.oauthCallbackUrl.value}
            />
          ),
        },
        {
          label: 'oauthReturnUrl',
          key: 'oauthReturnUrl',
          value: (
            <span className='break-all'>
              {absoluteUrl(runtime.oauthReturnUrl.value)}
            </span>
          ),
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
          <header className='flex min-h-12 items-center justify-between gap-3 border-b bg-muted/30 px-4 py-2'>
            <h2 className='text-sm font-semibold'>
              {t(`pages.settings.runtime.groups.${group}`, {
                defaultValue: group,
              })}
            </h2>
            {onEdit && runtimeGroupEditable(runtime, group) ? (
              <Button onClick={() => onEdit(group)} size='sm' variant='outline'>
                <Pencil aria-hidden='true' className='size-4' />
                {t('pages.settings.providers.edit', { defaultValue: 'Edit' })}
              </Button>
            ) : onOpenGuide ? (
              <Button onClick={onOpenGuide} size='sm' variant='outline'>
                <BookOpen aria-hidden='true' className='size-4' />
                {t('pages.settings.howToChange', {
                  defaultValue: 'How to change',
                })}
              </Button>
            ) : null}
          </header>
          <dl className='divide-y'>
            {rows.map((row) => (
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
                <dd className='grid min-w-0 content-start justify-items-start gap-1.5 font-medium'>
                  {row.value}
                  {runtime[row.key].source === 'environment' ? (
                    <span className='font-normal text-muted-foreground'>
                      {t('pages.settings.runtime.setByEnvironment', {
                        defaultValue:
                          'Set by the environment variable {{name}}',
                        name:
                          runtime[row.key].variable ??
                          RUNTIME_ENVIRONMENT_VARIABLES[row.key],
                      })}
                    </span>
                  ) : null}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
    </div>
  );
}
