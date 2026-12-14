/**
 * The `knowledge` section of System settings › Application configuration: its category, title and the titles of its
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

const NAMESPACE = '@nocobase/app-plugin-knowledge';

const text = (key: string): ConfigFormText => ({
  ns: NAMESPACE,
  key: `configForms.${key}`,
});

const field = (key: string): ConfigFieldRegistration => ({
  title: text(`fields.${key}.title`),
  description: text(`fields.${key}.description`),
});

export class KnowledgeConfigFormsProvider extends ServiceProvider<ClientApplication> {
  public readonly name: string = '@nocobase/app-plugin-knowledge/config-forms';

  public override boot(): Promise<void> {
    const { container } = this.app;
    if (container.has(configFormRegistryToken))
      container.resolve(configFormRegistryToken).sections.register({
        section: 'knowledge',
        category: 'extensions',
        title: text('section.title'),
        description: text('section.description'),
        fields: {
          proposals: field('proposals'),
          disk: field('disk'),
          indexing: { title: text('fields.indexing.title') },
          jobs: field('jobs'),
          maxFileSize: field('maxFileSize'),
          'cleanup.intervalMinutes': field('cleanupIntervalMinutes'),
          'cleanup.graceHours': field('cleanupGraceHours'),
        },
      });
    return Promise.resolve();
  }
}
