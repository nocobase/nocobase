/**
 * Why a passkey could not be added or used, in English: the fallback while the person's language is not loaded, apart
 * from `locales/en-US.ts` so that signing in does not load every English text of the plugin.
 */
const errorMessages = {
  cancelled:
    'The passkey request was cancelled or timed out. Please try again.',
  notSupported:
    'This browser cannot use passkeys here. Open the application over HTTPS in a current browser.',
  address:
    'Passkeys do not work at this address. Ask an administrator to check the passkey domain and the application’s public address.',
  alreadyAdded: 'This device already has a passkey for your account.',
  notFound:
    'This passkey is not registered here. Sign in another way, then add it again.',
  verification: 'The passkey could not be verified. Please try again.',
};

export default errorMessages;
