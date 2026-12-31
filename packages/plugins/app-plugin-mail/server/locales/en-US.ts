import type { LocaleResource } from '@nocobase/i18n';

import pagesEnUS from '../../shared/locales/pages.en-US.js';

const ownEnUS = {
  errors: {
    originalNotFound:
      'The original message is no longer available at the mail provider.',
    originalTooLarge: 'The original message exceeds the 40 MiB download limit.',
    operationUnsupported: 'This mail operation is unavailable.',
    connectionAuthenticationFailed:
      '{{protocol}} authentication failed. Check the login name and password or app password.',
    connectionHostNotFound:
      '{{protocol}} host could not be resolved. Check the server hostname.',
    connectionConnectionRefused:
      '{{protocol}} connection was refused. Check the host, port and server availability.',
    connectionConnectionTimeout:
      '{{protocol}} connection timed out. Check the server and network settings.',
    connectionCertificateInvalid:
      '{{protocol}} certificate validation failed. Check the certificate and hostname.',
    connectionTlsFailed:
      '{{protocol}} TLS negotiation failed. Check the SSL/STARTTLS settings and port.',
    connectionConnectionFailed:
      '{{protocol}} connection failed. Check the server and network settings.',
    connectionHostNotAllowed:
      "{{protocol}} server address is not allowed. Use the mail provider's public server address.",
    connectionConnectionLost: '{{protocol}} connection was lost. Try again.',

    imapMoveLocationChanged:
      'The selected folder or copy changed. Synchronize and open the source folder again.',
    imapMoveNotWritable:
      'The selected folder does not allow this operation. Check its mailbox permissions.',
    imapMoveSourceRequired:
      'Open the source folder before moving or deleting this message.',
    imapMoveUnsupported:
      'This server cannot safely move messages. Use your mail client.',
    imapTrashNotFound:
      'This account has no Trash folder. Use your mail client.',
    imapMoveOutcomeUnknown:
      'The move is incomplete or its result is unknown. Verify the mailbox before retrying.',

    invalidRecipient:
      'Correct the recipient email addresses and display names before sending.',
    accessDenied: 'Mail access is required.',
    idempotencyConflict:
      'The idempotency key is already associated with another request.',
    invalidRequest: 'The mail request is invalid.',
    accountCredentialsInvalid:
      'Mailbox authentication failed. Check your login name and password or authorization code, and confirm that IMAP/SMTP is enabled. Gmail and other services may require an app password.',
    requestFailed: 'The mail request could not be completed.',
    providerRateLimited:
      'The mail service is receiving too many requests. Try again later.',
    providerUnavailable:
      'The mail service could not be reached. Try again later.',
    reauthorizationRequired:
      'This mail account must be reconnected before it can be used.',
    syncRunNotFound: 'Mail sync run was not found.',
    forwardAttachmentUnavailable:
      'Could not download an original attachment. Check the original message and try again.',
    attachmentsTooLarge: 'Attachments must not exceed 25 MB in total.',
    messageNotFound: 'Mail message was not found.',
    authorizationStateRequired: 'Mail authorization state is required.',
    settingsChanged:
      'The configuration was just changed by someone else. Reload and try again.',
    settingsStoreDisabled:
      'This application has no configuration store, so its settings can only be changed in config.yml.',
    settingsSecretKeys:
      'Set secrets.keys in config.yml before saving a secret here.',
    settingsRejected:
      'The configuration did not accept these settings. Check the values and try again.',
    providerNameTaken: 'This name is already in use.',
    providerInUse: 'Accounts are still connected through this Provider.',
    providerNotDeletable:
      'This Provider is part of the deployment and can only be disabled.',
    providerNotFound: 'This Provider no longer exists.',
  },
};

const enUS: typeof ownEnUS & { readonly access: typeof pagesEnUS.access } = {
  ...ownEnUS,
  access: pagesEnUS.access,
};

export type MailServerResource = LocaleResource<typeof enUS>;
export default enUS;
