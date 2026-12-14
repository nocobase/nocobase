/**
 * The `agents` section of System settings › Application configuration: its category, title and the titles of its
 * settings, registered through `configFormRegistryToken` when the application configuration plugin is installed. The
 * page renders the section with its generic panel.
 */
import type { ClientApplication } from '@nocobase/app-client';
import {
  configFormRegistryToken,
  type ConfigFieldRegistration,
  type ConfigFormText,
} from '@nocobase/app-client/config';
import { ServiceProvider } from '@nocobase/service-provider';

const NAMESPACE = '@nocobase/app-plugin-agents';

const text = (key: string): ConfigFormText => ({
  ns: NAMESPACE,
  key: `configForms.${key}`,
});

const field = (key: string): ConfigFieldRegistration => ({
  title: text(`fields.${key}.title`),
  description: text(`fields.${key}.description`),
});

export class AgentsConfigFormsProvider extends ServiceProvider<ClientApplication> {
  public readonly name: string = '@nocobase/app-plugin-agents/config-forms';

  public override boot(): Promise<void> {
    const { container } = this.app;
    if (container.has(configFormRegistryToken))
      container.resolve(configFormRegistryToken).sections.register({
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
      });
    return Promise.resolve();
  }
}
