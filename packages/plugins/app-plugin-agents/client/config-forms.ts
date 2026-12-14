/**
 * The `agents` section of System settings › Application configuration: its category, title and the titles of its
 * settings, registered through `configFormRegistryToken` when the application configuration plugin is installed. The
 * page renders the section with its generic panel.
 */
import type { ClientServiceProviderConstructor } from '@nocobase/app-client/plugins';
import {
  defineConfigFormsProvider,
  type ConfigFieldRegistration,
  type ConfigFormText,
} from '@nocobase/app-client/config';

const NAMESPACE = '@nocobase/app-plugin-agents';

const text = (key: string): ConfigFormText => ({
  ns: NAMESPACE,
  key: `configForms.${key}`,
});

const field = (key: string): ConfigFieldRegistration => ({
  title: text(`fields.${key}.title`),
  description: text(`fields.${key}.description`),
});

export const AgentsConfigFormsProvider: ClientServiceProviderConstructor =
  defineConfigFormsProvider(`${NAMESPACE}/config-forms`, {
    sections: [
      {
        section: 'agents',
        category: 'business',
        title: text('section.title'),
        description: text('section.description'),
        fields: {
          'runs.retentionDays': field('runsRetentionDays'),
          'runs.retryBaseDelayMs': field('runsRetryBaseDelayMs'),
          'conversations.archivedRetentionDays': field('archivedRetentionDays'),
          'runners.sweepIntervalMs': field('runnersSweepIntervalMs'),
          'app.id': field('appId'),
          'app.name': field('appName'),
          'cli.name': field('cliName'),
          'cli.package.kind': field('cliPackageKind'),
        },
      },
    ],
  });
