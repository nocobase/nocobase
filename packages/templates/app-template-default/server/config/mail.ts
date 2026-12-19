import { mailConfig } from '@nocobase/app-plugin-mail/server';

import type { AppConfigFactory } from '@nocobase/app-server/config';

const mail: AppConfigFactory<ReturnType<typeof mailConfig>> = Object.assign(
  (runtime: Parameters<typeof mailConfig>[0]) => mailConfig(runtime),
  {
    rules: {
      ...mailConfig.rules!,
      fields: {
        ...mailConfig.rules?.fields,
        jobs: { references: 'jobs.backends' },
        'providers.*.enabled': { type: 'boolean', default: true },
        'providers.*.clientId': { required: true },
        'providers.*.clientSecret': { required: true },
        'providers.*.scopes': { type: 'array', advanced: true },
        'providers.*.tenant': { default: 'common' },
        'providers.*.pushTopicName': { advanced: true },
        'providers.*.pushLabelIds': { type: 'array', advanced: true },
        'providers.*.quota.projectId': { advanced: true },
        'providers.*.quota.unitsPerUserPerMinute': {
          type: 'number',
          advanced: true,
        },
        'providers.*.quota.unitsPerProjectPerMinute': {
          type: 'number',
          advanced: true,
        },
        'providers.*.authorizationEndpoint': { advanced: true },
        'providers.*.tokenEndpoint': { advanced: true },
        'providers.*.apiBaseUrl': { advanced: true },
        'providers.*.authorityBaseUrl': { advanced: true },
        'providers.*.graphBaseUrl': { advanced: true },
        'providers.*.imap.host': { required: true },
        'providers.*.imap.port': {
          type: 'number',
          required: true,
          default: 993,
        },
        'providers.*.imap.secure': {
          type: 'boolean',
          required: true,
          default: true,
        },
        'providers.*.imap.rejectUnauthorized': {
          type: 'boolean',
          default: true,
          advanced: true,
        },
        'providers.*.smtp.host': { required: true },
        'providers.*.smtp.port': {
          type: 'number',
          required: true,
          default: 465,
        },
        'providers.*.smtp.secure': {
          type: 'boolean',
          required: true,
          default: true,
        },
        'providers.*.smtp.rejectUnauthorized': {
          type: 'boolean',
          default: true,
          advanced: true,
        },
        'providers.*.sentCopyMode': {
          enum: ['server', 'client'],
          advanced: true,
        },
        'providers.*.sentFolder': { advanced: true },
        'providers.*.trashFolder': { advanced: true },
        'providers.*.draftsFolder': { advanced: true },
        'providers.*.password': { advanced: true },
      } as const,
    },
  },
);
export default mail;
