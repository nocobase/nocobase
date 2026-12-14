/**
 * The `mail` section of System settings › Application configuration, registered through `configFormRegistryToken` when
 * the application configuration plugin is installed: its category, titles, the Provider types with their guidance and
 * row summaries, and a panel that adds the OAuth redirect URL above the Providers card. The panel is loaded only when
 * the section is opened.
 */
import type { ServiceContainer } from '@nocobase/service-provider';
import {
  configFormRegistryToken,
  type ConfigFieldRegistration,
  type ConfigFormText,
  type ConfigNamedEntrySummaryInput,
} from '@nocobase/app-client/config';

import { MAIL_PLUGIN_NS } from '../../namespace.js';

export const MAIL_PROVIDERS_PATH = 'mail.providers';

const text = (key: string): ConfigFormText => ({
  ns: MAIL_PLUGIN_NS,
  key: `configForms.${key}`,
});

const field = (key: string, description = false): ConfigFieldRegistration => ({
  title: text(`fields.${key}.title`),
  ...(description ? { description: text(`fields.${key}.description`) } : {}),
});

/** A value a summary may show: never a secret, which the list sends as `[redacted]`. */
function shown(value: unknown): string | undefined {
  if (typeof value === 'number') return String(value);
  return typeof value === 'string' && value && value !== '[redacted]'
    ? value
    : undefined;
}

const join = (parts: readonly (string | undefined)[]): string | undefined =>
  parts.filter(Boolean).join(' · ') || undefined;

const server = (
  values: ConfigNamedEntrySummaryInput['values'],
  kind: 'imap' | 'smtp',
): string | undefined => {
  const host = shown(values[`${kind}.host`]);
  if (!host) return undefined;
  const port = shown(values[`${kind}.port`]);
  return `${kind.toUpperCase()} ${host}${port ? `:${port}` : ''}`;
};

/** Product and protocol names only, so a summary reads the same in every language. */
export function summarizeMailProvider({
  variant,
  values,
}: ConfigNamedEntrySummaryInput): string | undefined {
  if (variant === 'imap-smtp')
    return join([server(values, 'imap'), server(values, 'smtp')]);
  const clientId = shown(values.clientId);
  return join([
    clientId ? `Client ID ${clientId}` : undefined,
    variant === 'microsoft'
      ? `Tenant ${shown(values.tenant) ?? 'common'}`
      : undefined,
  ]);
}

const OAUTH_FIELDS: Readonly<Record<string, ConfigFieldRegistration>> = {
  enabled: field('enabled', true),
  clientId: field('clientId'),
  clientSecret: field('clientSecret', true),
  scopes: field('scopes', true),
};

const VARIANTS = {
  gmail: {
    fields: { ...OAUTH_FIELDS, pushTopicName: field('pushTopicName', true) },
  },
  microsoft: {
    fields: { ...OAUTH_FIELDS, tenant: field('tenant', true) },
  },
  'imap-smtp': {
    fields: {
      enabled: field('enabled', true),
      'imap.host': field('imapHost'),
      'imap.port': field('imapPort'),
      'imap.secure': field('imapSecure', true),
      'smtp.host': field('smtpHost'),
      'smtp.port': field('smtpPort'),
      'smtp.secure': field('smtpSecure', true),
      sentCopyMode: field('sentCopyMode', true),
    },
  },
} as const;

/** Registers the section when the configuration page is installed; returns a function that removes it again. */
export function registerMailConfigForms(
  container: ServiceContainer,
): () => void {
  if (!container.has(configFormRegistryToken)) return () => undefined;
  const registry = container.resolve(configFormRegistryToken);
  const removals = [
    registry.sections.register({
      section: 'mail',
      category: 'business',
      title: text('section.title'),
      description: text('section.description'),
      lazy: () => import('./mail-config-section.js'),
      fields: {
        providers: { title: text('section.providers') },
        automaticSyncIntervalMs: field('automaticSyncIntervalMs', true),
        syncBatchSize: field('syncBatchSize', true),
        logRetentionDays: field('logRetentionDays', true),
        oauthCallbackUrl: field('oauthCallbackUrl', true),
        oauthReturnUrl: field('oauthReturnUrl', true),
        pushWebhookUrl: field('pushWebhookUrl', true),
        pushWebhookSecret: field('pushWebhookSecret', true),
        jobs: field('jobs', true),
      },
    }),
    ...Object.entries(VARIANTS).map(([variant, { fields }]) =>
      registry.variants.register({
        path: MAIL_PROVIDERS_PATH,
        variant,
        title: text(`variants.${variant}.title`),
        description: text(`variants.${variant}.description`),
        hint: text(`variants.${variant}.hint`),
        summarize: summarizeMailProvider,
        fields,
      }),
    ),
  ];
  return () => removals.forEach((remove) => remove());
}
