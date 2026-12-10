import type { LocaleResource } from '@nocobase/i18n';

const enUS = {
  access: {
    section: 'System',
    settings: { application: 'Application configuration' },
    actions: { read: 'View', update: 'Change' },
  },
};

export type ConfigResource = LocaleResource<typeof enUS>;

export default enUS;
