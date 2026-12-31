import { ListError } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { BookOpen } from 'lucide-react';
import type { ReactElement } from 'react';

import { SkeletonRows } from '../../components/mail-skeleton-rows.js';
import { MailStatusBadge } from '../../components/mail-status-badge.js';
import { TabError } from '../../components/mail-tab-error.js';
import { Button } from '../../components/ui/button.js';
import type { MailSettingsResource } from '../../hooks/use-mail-settings.js';
import type { MailSettingsOverview } from '../../mail-client.js';
import { MAIL_PLUGIN_NS } from '../../namespace.js';
import { absoluteUrl, isPushOn } from './model.js';
import { RuntimeEditor } from './runtime-editor.js';
import { RuntimeRow, RuntimeSection } from './runtime-rows.js';
import { CopyField } from './shared.js';

/**
 * The runtime settings an administrator acts on, each with what it does, changed in place by those who may. Settings
 * only a deployment decides, such as the job queue and the credential store, are left out.
 */
export function RuntimeTab({
  overview,
  canEdit,
  onOpenGuide,
}: {
  readonly overview: MailSettingsResource<MailSettingsOverview>;
  /** Whether the viewer may change the settings here. */
  readonly canEdit: boolean;
  /** Given when the settings can only be changed in config.yml. */
  readonly onOpenGuide?: () => void;
}): ReactElement {
  if (!overview.data) {
    if (overview.error)
      return (
        <ListError
          description={overview.error}
          onRetry={overview.reload}
          retrying={overview.loading}
        />
      );
    return <SkeletonRows rows={6} />;
  }
  return (
    <div className='space-y-4'>
      {overview.error ? (
        <TabError message={overview.error} onRetry={overview.reload} />
      ) : null}
      {canEdit ? (
        <RuntimeEditor
          overview={overview.data}
          reload={overview.reload}
          reloading={overview.loading}
        />
      ) : (
        <RuntimeValues
          onOpenGuide={onOpenGuide}
          runtime={overview.data.runtime}
        />
      )}
    </div>
  );
}

/** The settings as text, for those who may not change them here. */
function RuntimeValues({
  runtime,
  onOpenGuide,
}: {
  readonly runtime: MailSettingsOverview['runtime'];
  readonly onOpenGuide?: () => void;
}): ReactElement {
  const { t } = useTranslation(MAIL_PLUGIN_NS);
  const pushOn = isPushOn(runtime);
  const action = onOpenGuide ? (
    <Button onClick={onOpenGuide} size='sm' variant='outline'>
      <BookOpen aria-hidden='true' />
      {t('pages.settings.howToChange', { defaultValue: 'How to change' })}
    </Button>
  ) : null;
  return (
    <>
      <RuntimeSection action={action} group='sync'>
        <RuntimeRow
          label='automaticSyncInterval'
          setting={runtime.automaticSyncIntervalMinutes}
          settingKey='automaticSyncIntervalMinutes'
        >
          {t('pages.settings.runtime.minutes', {
            count: runtime.automaticSyncIntervalMinutes.value,
            defaultValue: '{{count}} minutes',
          })}
        </RuntimeRow>
        <RuntimeRow
          label='syncBatchSize'
          setting={runtime.syncBatchSize}
          settingKey='syncBatchSize'
        >
          {runtime.syncBatchSize.value}
        </RuntimeRow>
        <RuntimeRow
          label='logRetention'
          setting={runtime.logRetentionDays}
          settingKey='logRetentionDays'
        >
          {runtime.logRetentionDays.value > 0
            ? t('pages.settings.runtime.days', {
                count: runtime.logRetentionDays.value,
                defaultValue: '{{count}} days',
              })
            : t('pages.settings.runtime.keepForever', {
                defaultValue: 'Kept forever',
              })}
        </RuntimeRow>
      </RuntimeSection>
      <RuntimeSection action={action} group='push'>
        <RuntimeRow
          label='push'
          setting={runtime.pushEnabled}
          settingKey='pushEnabled'
        >
          <MailStatusBadge
            label={
              pushOn
                ? t('pages.settings.on', { defaultValue: 'On' })
                : t('pages.settings.off', { defaultValue: 'Off' })
            }
            tone={pushOn ? 'success' : 'neutral'}
          />
        </RuntimeRow>
        {pushOn && runtime.pushWebhookUrl.value ? (
          <RuntimeRow
            explained={false}
            label='pushAddress'
            setting={runtime.pushWebhookUrl}
            settingKey='pushWebhookUrl'
          >
            <CopyField
              label={t('pages.settings.runtime.copyPushAddress', {
                defaultValue:
                  'Copy the address that receives the notifications',
              })}
              value={runtime.pushWebhookUrl.value}
            />
          </RuntimeRow>
        ) : null}
      </RuntimeSection>
      <RuntimeSection action={action} group='oauth'>
        <RuntimeRow
          label='oauthCallbackUrl'
          setting={runtime.oauthCallbackUrl}
          settingKey='oauthCallbackUrl'
        >
          <CopyField
            label={t('pages.settings.copyCallbackUrl', {
              defaultValue: 'Copy the OAuth redirect URL',
            })}
            value={runtime.oauthCallbackUrl.value}
          />
        </RuntimeRow>
        <RuntimeRow
          label='oauthReturnUrl'
          setting={runtime.oauthReturnUrl}
          settingKey='oauthReturnUrl'
        >
          <span className='break-all'>
            {absoluteUrl(runtime.oauthReturnUrl.value)}
          </span>
        </RuntimeRow>
      </RuntimeSection>
    </>
  );
}
