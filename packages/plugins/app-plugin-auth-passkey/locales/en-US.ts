import type { LocaleResource } from '@nocobase/i18n';

const enUS = {
  type: 'Passkey',
  signIn: 'Sign in with a passkey',
  fields: {
    rpName: 'Name shown by the browser',
    rpNameHint:
      'What people see when they add or use a passkey. The application’s name when empty.',
    rpID: 'Domain',
    rpIDHint:
      'The domain passkeys belong to, such as example.com. The public address’s domain when empty. Changing it makes every passkey already added unusable.',
    origin: 'Sign-in address',
    originHint:
      'The address people open, such as https://app.example.com. The public address when empty. Passkeys need HTTPS, except on localhost.',
  },
  problems: {
    rpID: '{{label}} must be a domain such as example.com, without https:// or a port.',
    origin:
      '{{label}} must be an https address without a path, such as https://app.example.com. http works only on localhost.',
  },
};

export type PasskeyServerLocaleResource = LocaleResource<typeof enUS>;

export default enUS;
