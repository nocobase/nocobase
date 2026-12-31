import type { LocaleResource } from '@nocobase/i18n';

const enUS = {
  type: 'Passkey',
  fields: {
    rpName: 'Name shown by the browser',
    rpNameHint:
      'What people see when they add or use a passkey. The application’s name when empty.',
  },
};

export type PasskeyServerLocaleResource = LocaleResource<typeof enUS>;

export default enUS;
