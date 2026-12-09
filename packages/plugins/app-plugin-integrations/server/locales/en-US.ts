import type { LocaleResource } from '@nocobase/i18n';

const enUS = {
  authz: {
    settings: { integrations: 'Integrations' },
    actions: { read: 'Read', manage: 'Manage' },
    sections: { integrations: 'Integrations' },
  },
};

export type IntegrationsResource = LocaleResource<typeof enUS>;

export default enUS;
