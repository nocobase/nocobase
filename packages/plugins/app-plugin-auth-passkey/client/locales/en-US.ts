import type { LocaleResource } from '@nocobase/i18n';

import errorMessages from '../error-messages.js';

const messages = {
  title: 'Passkey',
  signIn: 'Sign in with a passkey',
  description:
    'Signs people in with a fingerprint, face or security key. Everyone adds their own passkeys in {{link}}.',
  panel: {
    title: 'Passkeys',
    intro:
      'Sign in with your fingerprint, face or security key instead of a password.',
    empty: 'You have no passkeys yet.',
    add: 'Add passkey',
    addTitle: 'Add a passkey',
    addDescription:
      'Enter a name that tells you where this passkey is, then follow your browser’s instructions.',
    name: 'Name',
    placeholder: 'Work laptop',
    added: 'Passkey added',
    rename: 'Rename',
    renameTitle: 'Rename passkey',
    save: 'Save',
    renamed: 'Passkey renamed',
    delete: 'Delete',
    deleteTitle: 'Delete {{name}}?',
    deleteDescription:
      'You can no longer sign in with this passkey. If your device or password manager still lists it, remove it there too.',
    deleted: 'Passkey deleted',
    unnamed: 'Unnamed passkey',
    actions: 'Actions for {{name}}',
    single: 'This device only',
    multi: 'Can sync across devices',
    backedUp: 'Backed up',
    notBackedUp: 'Not backed up',
    addedAt: 'Added {{date}}',
    cancel: 'Cancel',
    loadFailed: 'Could not load your passkeys.',
    retry: 'Retry',
  },
};

const enUS: { readonly errors: typeof errorMessages } & typeof messages = {
  errors: errorMessages,
  ...messages,
};

export type PasskeyLocaleResource = LocaleResource<typeof enUS>;

export default enUS;
