import { useTranslation } from '@nocobase/i18n/client';
import type { ReactElement } from 'react';

import { Button } from '../../components/ui/button.js';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../../components/ui/dialog.js';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '../../components/ui/tabs.js';
import { MAIL_PLUGIN_NS } from '../../namespace.js';
import { useProviderTypeTitle } from './hooks.js';
import {
  guideTabs,
  OUTLOOK_NOTE,
  RUNTIME_ENVIRONMENT_VARIABLES,
  RUNTIME_GUIDE_TAB,
  type MailGuideTab,
} from './model.js';
import { CopyButton } from '../../components/mail-copy-button.js';
import { CopyField } from './shared.js';

interface GuideContent {
  readonly steps: readonly string[];
  readonly yaml: string;
  readonly env?: string;
  readonly prompt: string;
  /** Show the OAuth redirect URL to register. */
  readonly oauth: boolean;
}

const YAML: Readonly<Record<string, string>> = {
  'imap-smtp': `mail:
  providers:
    company-imap:
      type: imap-smtp
      imap:
        host: imap.example.com
        port: 993
        secure: true
      smtp:
        host: smtp.example.com
        port: 465
        secure: true
      # When the SMTP server does not keep a copy of sent mail:
      # sentCopyMode: client
      # sentFolder: Sent`,
  gmail: `mail:
  providers:
    gmail:
      type: gmail
      # config.yml is a private server file: keep it out of the repository.
      clientId: replace-with-google-oauth-client-id
      clientSecret: replace-with-google-oauth-client-secret
      # Real-time push: also set mail.pushWebhookUrl
      # pushTopicName: projects/<project>/topics/<topic>
      # quota:
      #   projectId: <gcp-project-id>`,
  microsoft: `mail:
  providers:
    microsoft:
      type: microsoft
      # config.yml is a private server file: keep it out of the repository.
      clientId: replace-with-microsoft-application-client-id
      clientSecret: replace-with-microsoft-client-secret
      # common, organizations, or your directory (tenant) ID
      tenant: common`,
  [RUNTIME_GUIDE_TAB]: `mail:
  automaticSyncIntervalMs: 300000
  syncBatchSize: 100
  logRetentionDays: 90
  # oauthCallbackUrl: /mail/oauth/callback
  # oauthReturnUrl: /mailboxes/accounts
  # pushEnabled: true
  # pushWebhookUrl: https://app.example.com/main/mail/webhooks
  # pushWebhookSecret: set MAIL_PUSH_WEBHOOK_SECRET instead
  # jobs: default`,
};

// Only the runtime configuration has environment variables: Provider settings are read from config.yml alone.
const ENV: Readonly<Record<string, string>> = {
  [RUNTIME_GUIDE_TAB]: `${RUNTIME_ENVIRONMENT_VARIABLES.automaticSyncIntervalMinutes}=300000
${RUNTIME_ENVIRONMENT_VARIABLES.syncBatchSize}=100
${RUNTIME_ENVIRONMENT_VARIABLES.logRetentionDays}=90
${RUNTIME_ENVIRONMENT_VARIABLES.oauthCallbackUrl}=/mail/oauth/callback
${RUNTIME_ENVIRONMENT_VARIABLES.oauthReturnUrl}=/mailboxes/accounts
${RUNTIME_ENVIRONMENT_VARIABLES.pushEnabled}=true
${RUNTIME_ENVIRONMENT_VARIABLES.pushWebhookUrl}=https://app.example.com/main/mail/webhooks
# 32 to 128 letters, digits, _ or -: replace with a random string
${RUNTIME_ENVIRONMENT_VARIABLES.pushWebhookSecretConfigured}=replace-with-a-random-string-of-32-to-128-characters
${RUNTIME_ENVIRONMENT_VARIABLES.jobs}=default`,
};

/**
 * How to add or change a Provider or the runtime configuration: steps, a config.yml excerpt, the environment
 * variables of the runtime configuration and a prompt for a development agent, each ready to copy. config.yml holds
 * literal values, so the excerpts never write `${NAME}`. Nothing here changes the configuration.
 */
export function MailGuideDialog({
  open,
  onOpenChange,
  tab,
  onTabChange,
  types,
  callbackUrl,
}: {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly tab: MailGuideTab;
  readonly onTabChange: (tab: MailGuideTab) => void;
  /** The registered Provider types. */
  readonly types: readonly string[];
  readonly callbackUrl: string;
}): ReactElement {
  const { t } = useTranslation(MAIL_PLUGIN_NS);
  const typeTitle = useProviderTypeTitle();
  const tabs = guideTabs(types);
  const current = tabs.includes(tab) ? tab : tabs[0];
  const titleOf = (key: string) =>
    key === RUNTIME_GUIDE_TAB
      ? t('pages.settings.tabs.runtime', {
          defaultValue: 'Runtime configuration',
        })
      : typeTitle(
          key,
          t(`pages.settings.providerTypes.${key}`, { defaultValue: key }),
        );
  const content = (key: string): GuideContent => {
    const known = key in YAML;
    const guide = known ? key : 'custom';
    const title = titleOf(key);
    return {
      steps: [1, 2, 3]
        .map((step) =>
          t(`pages.settings.guide.${guide}.step${step}`, {
            defaultValue: '',
            type: key,
            title,
          }),
        )
        .filter(Boolean),
      yaml:
        YAML[key] ??
        `mail:
  providers:
    ${key}:
      type: ${key}`,
      env: ENV[key],
      prompt: t(`pages.settings.guide.${guide}.prompt`, {
        defaultValue: '',
        type: key,
        title,
        callbackUrl,
      }),
      oauth: key === 'gmail' || key === 'microsoft',
    };
  };
  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent
        className='flex flex-col sm:max-w-3xl'
        closeLabel={t('pages.settings.close', { defaultValue: 'Close' })}
      >
        <DialogHeader>
          <DialogTitle>
            {t('pages.settings.guide.title', {
              defaultValue: 'Configure in config.yml',
            })}
          </DialogTitle>
          <DialogDescription>
            {t('pages.settings.guide.description', {
              defaultValue:
                'Settings written in config.yml take effect after the application restarts.',
            })}
          </DialogDescription>
        </DialogHeader>
        <Tabs
          className='min-h-0 min-w-0'
          onValueChange={(value) => onTabChange(String(value))}
          value={current}
        >
          <div className='max-w-full shrink-0 overflow-x-auto'>
            <TabsList>
              {tabs.map((key) => (
                <TabsTrigger className='flex-none px-2.5' key={key} value={key}>
                  {titleOf(key)}
                </TabsTrigger>
              ))}
            </TabsList>
          </div>
          {tabs.map((key) => {
            const guide = content(key);
            return (
              <TabsContent
                className='-mx-6 mt-2 -mb-5 min-h-0 space-y-4 overflow-y-auto px-6 pb-5'
                key={key}
                value={key}
              >
                {guide.steps.length ? (
                  <ol className='list-decimal space-y-1.5 pl-5 text-sm'>
                    {guide.steps.map((step) => (
                      <li key={step}>{step}</li>
                    ))}
                  </ol>
                ) : null}
                {key === 'imap-smtp' ? (
                  <p className='text-sm text-muted-foreground'>
                    {t('pages.settings.outlookNote', {
                      defaultValue: OUTLOOK_NOTE,
                    })}
                  </p>
                ) : null}
                {guide.oauth && callbackUrl ? (
                  <p className='flex flex-wrap items-center gap-2 text-sm text-muted-foreground'>
                    {t('pages.settings.callbackUrl', {
                      defaultValue: 'OAuth redirect URL',
                    })}
                    <CopyField
                      label={t('pages.settings.copyCallbackUrl', {
                        defaultValue: 'Copy the OAuth redirect URL',
                      })}
                      value={callbackUrl}
                    />
                  </p>
                ) : null}
                <Snippet
                  code
                  title={t('pages.settings.guide.configYml', {
                    defaultValue: 'config.yml',
                  })}
                  value={guide.yaml}
                />
                {guide.env ? (
                  <Snippet
                    code
                    title={t('pages.settings.guide.environment', {
                      defaultValue: 'Environment variables',
                    })}
                    value={guide.env}
                  />
                ) : null}
                {guide.prompt ? (
                  <Snippet
                    title={t('pages.settings.guide.prompt', {
                      defaultValue: 'Prompt for a development agent',
                    })}
                    value={guide.prompt}
                  />
                ) : null}
              </TabsContent>
            );
          })}
        </Tabs>
        <DialogFooter>
          <Button onClick={() => onOpenChange(false)}>
            {t('pages.settings.close', { defaultValue: 'Close' })}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Snippet({
  title,
  value,
  code,
}: {
  readonly title: string;
  readonly value: string;
  readonly code?: boolean;
}): ReactElement {
  const { t } = useTranslation(MAIL_PLUGIN_NS);
  return (
    <section className='overflow-hidden rounded-lg border'>
      <header className='flex items-center justify-between gap-2 border-b bg-muted/40 px-3 py-2'>
        <h3 className='text-sm font-medium'>{title}</h3>
        <CopyButton
          label={t('pages.settings.copyItem', {
            defaultValue: 'Copy {{item}}',
            item: title,
          })}
          value={value}
        />
      </header>
      <pre
        className={
          code
            ? 'overflow-x-auto bg-muted p-3 font-mono text-xs leading-relaxed'
            : 'p-3 font-sans text-sm leading-relaxed break-words whitespace-pre-wrap'
        }
      >
        {value}
      </pre>
    </section>
  );
}
