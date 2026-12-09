import type { LocaleResource } from '@nocobase/i18n';

const enUS = {
  authz: {
    settings: { connections: 'Connections' },
    actions: { read: 'Read', manage: 'Manage' },
    sections: { integrations: 'Integrations' },
  },
};

export type ConnectionsResource = LocaleResource<typeof enUS>;

export default enUS;
