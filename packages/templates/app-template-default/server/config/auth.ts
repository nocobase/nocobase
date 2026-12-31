import type { AppConfigFactory } from '@nocobase/app-server/config';
import {
  defineAuthConfig,
  type AuthConfig,
} from '@nocobase/app-plugin-authentication/server';

import manifest from '../../package.json' with { type: 'json' };

/**
 * The command-line clients that may sign in through the browser (the `device` authenticator): reads this application's
 * `nocobase.cli.auth.clientId` from `package.json` (`nocobase-cli` by default). Add any extra client ids here.
 */
const configuredClientId = manifest.nocobase?.cli?.auth?.clientId;
const CLI_CLIENT_IDS: readonly string[] = [
  ...new Set([
    ...(typeof configuredClientId === 'string' && configuredClientId.trim()
      ? [configuredClientId.trim()]
      : []),
    'nocobase-cli',
  ]),
];

// Select a named sender with passwordReset.mailer; defineAuthConfig retains AUTH_EMAIL_* for legacy inline senders.
// Automatic recovery requires passwordReset.enabled: true; leave the switch absent for custom callback compatibility.
const auth: AppConfigFactory<AuthConfig> = defineAuthConfig({
  fields: {
    'passwordReset.mailer': {
      type: 'string',
      references: 'mailers',
      description: 'Name of an application mailer.',
    },
  },
  defaults: {
    // The ways to sign in, by name, as plain data: `config.yml`, saved settings and environment variables change them
    // without a restart, and `enabled: false` turns one off. Add a social or OIDC provider the same way, with `type:
    // social` or `type: oidc`, and keep its secrets out of this file. `plugins` and `socialProviders` for Better Auth
    // still work here and win over an authenticator with the same id.
    authenticators: {
      username: { type: 'username', enabled: true, displayUsername: false },
      // A code from an authenticator app after the password, for the people who set it up in Account and security. Off
      // until an administrator turns it on in System settings › Authentication.
      'two-factor': {
        type: 'two-factor',
        enabled: false,
        issuer: 'NocoBase',
        trustDeviceDays: 30,
      },
      'api-key': { type: 'api-key', enabled: true },
      // A CLI signs in through the browser (RFC 8628): it shows a code the person approves on `/device`, below the
      // application's base path, and receives a session token it sends as `Authorization: Bearer` (`bearer`).
      device: {
        type: 'device-authorization',
        enabled: true,
        verificationUri: '/device',
        expiresIn: '10m',
        interval: '5s',
        clientIds: CLI_CLIENT_IDS,
      },
      bearer: { type: 'bearer', enabled: true },
    },
    emailAndPassword: { enabled: true, autoSignIn: true },
    session: { storeSessionInDatabase: true },
    account: { encryptOAuthTokens: true },
  },
});

export default auth;
