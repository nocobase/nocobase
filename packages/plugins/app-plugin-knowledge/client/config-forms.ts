/**
 * The `knowledge` section of System settings › Application configuration: its category, title and the titles of its
 * settings, registered through `configFormRegistryToken` when the application configuration plugin is installed. The
 * page renders the section with its generic panel.
 */
import type { ClientServiceProviderConstructor } from '@nocobase/app-client/plugins';
import {
  defineConfigFormsProvider,
  type ConfigFieldRegistration,
  type ConfigFormText,
} from '@nocobase/app-client/config';

const NAMESPACE = '@nocobase/app-plugin-knowledge';

const text = (key: string): ConfigFormText => ({
  ns: NAMESPACE,
  key: `configForms.${key}`,
});

const field = (key: string): ConfigFieldRegistration => ({
  title: text(`fields.${key}.title`),
  description: text(`fields.${key}.description`),
});

export const KnowledgeConfigFormsProvider: ClientServiceProviderConstructor =
  defineConfigFormsProvider(`${NAMESPACE}/config-forms`, {
    sections: [
      {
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
      },
    ],
  });
