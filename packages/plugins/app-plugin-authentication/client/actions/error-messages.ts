/**
 * The English messages for the errors the authentication actions report (`errors.ts`), keyed by the server's error
 * code: Better Auth's own codes, its username plugin's, and the ones this plugin's server adds. They are the fallback
 * when the person's language is not loaded yet, and live apart from `locales/en-US.ts` so the code that resolves an
 * error does not load every English message of the plugin's pages.
 */
const errorMessages = {
  generic: 'Something went wrong. Please try again.',
  network: 'Could not reach the server. Check your connection and try again.',
  rateLimited: 'Too many attempts. Please wait a moment and try again.',
  INVALID_EMAIL_OR_PASSWORD: 'Incorrect email or password.',
  INVALID_USERNAME_OR_PASSWORD: 'Incorrect username or password.',
  INVALID_PASSWORD: 'Incorrect password.',
  INVALID_EMAIL: 'Enter a valid email address.',
  INVALID_USERNAME:
    'Usernames may contain only letters, digits, underscores and dots.',
  USERNAME_TOO_SHORT: 'This username is too short.',
  USERNAME_TOO_LONG: 'This username is too long.',
  USERNAME_IS_ALREADY_TAKEN: 'This username is already taken.',
  USER_ALREADY_EXISTS: 'An account with this email already exists.',
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL:
    'An account with this email already exists. Use another email.',
  PASSWORD_TOO_SHORT: 'This password is too short.',
  RESET_PASSWORD_DISABLED:
    'Self-service password reset is not enabled. Contact an administrator to reset your password.',
  PASSWORD_TOO_LONG: 'This password is too long.',
  EMAIL_NOT_VERIFIED: 'Verify your email address before signing in.',
  verificationEmailSent:
    'Verify your email address before signing in. A verification email has been sent; check your inbox.',
  verificationEmailResent:
    'The verification email has been sent again. Check your inbox.',
  INVALID_TOKEN: 'This link is invalid or has expired.',
  TOKEN_EXPIRED: 'This link has expired.',
  ACCOUNT_DISABLED: 'This account is disabled. Contact your administrator.',
  SERVICE_ACCOUNT_NO_LOGIN:
    'A service account cannot sign in; it acts only through API keys.',
  invalidOriginWithAddress:
    'This origin is not trusted. Set app.publicOrigin in config.yml to {{origin}}, restart the application, and try again.',
  INVALID_ORIGIN:
    'This origin is not trusted. Check app.publicOrigin in config.yml, restart the application, and try again.',
  FAILED_TO_UNLINK_LAST_ACCOUNT: 'You cannot unlink your only way to sign in.',
  INVALID_CSRF_ORIGIN:
    'This request came from another site and was refused. Reload the page and try again.',
  SESSION_NOT_FRESH:
    'For your security, sign out and sign in again, then try once more.',
  ACCOUNT_NOT_FOUND:
    'This account was not found. Reload the page and try again.',
  APP_ACCESS_DENIED: 'Your account does not have access to this application.',
  SESSION_EXPIRED:
    'Your session has expired. Sign in again, then try once more.',
  SOCIAL_ACCOUNT_ALREADY_LINKED:
    'This external account is already linked to another user.',
  LINKED_ACCOUNT_ALREADY_EXISTS: 'You have already linked this account.',
  CREDENTIAL_ACCOUNT_NOT_FOUND: 'Your account has no password.',
  INVALID_CODE:
    'Incorrect code. Check that the time on your phone is right and enter the current code.',
  INVALID_BACKUP_CODE: 'This backup code is incorrect or already used.',
  TOO_MANY_ATTEMPTS_REQUEST_NEW_CODE:
    'Too many incorrect codes. Sign in with your password again.',
  ACCOUNT_TEMPORARILY_LOCKED:
    'Too many incorrect codes, so this account is locked for a while. Try again in 15 minutes.',
  INVALID_TWO_FACTOR_COOKIE:
    'Too much time has passed. Sign in with your password again.',
  TWO_FACTOR_NOT_ENABLED:
    'Two-factor authentication is not set up for this account.',
  TOTP_ALREADY_ENABLED:
    'Two-factor authentication is already set up. Reload the page.',
};

export default errorMessages;
