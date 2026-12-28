import { passkey } from '@better-auth/passkey';
import {
  defineAuthenticatorVariant,
  type AuthenticatorBuildContext,
  type AuthenticatorEntry,
  type AuthenticatorSettingField,
  type AuthenticatorType,
  type SignInMethodText,
} from '@nocobase/app-plugin-authentication/server';
import type { NormalizedConfigVariant } from '@nocobase/app-server/config';

import enUS from '../locales/en-US.js';

export const PASSKEY_TYPE = 'passkey';

/** The settings of the `passkey` authenticator. */
export interface PasskeyEntry extends AuthenticatorEntry {
  /** The name the browser shows; the application's name when empty. */
  readonly rpName?: string;
  /** The domain passkeys belong to; that of the sign-in address when empty. */
  readonly rpID?: string;
  /** The address people sign in at; `app.publicOrigin` when empty. */
  readonly origin?: string;
}

const DEFAULT_RP_NAME = 'NocoBase';
/** The name of an application nobody named. */
const UNNAMED_APP = 'main';

const FIELDS = ['rpName', 'rpID', 'origin'] as const;

const text = (key: string, defaultValue: string): SignInMethodText => ({
  ns: '@nocobase/app-plugin-auth-passkey',
  key,
  defaultValue,
});

/** A setting without surrounding spaces; `undefined` when it is empty. */
function settingOf(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() ? value.trim() : undefined;
}

const isLocal = (hostname: string): boolean =>
  hostname === 'localhost' || hostname.endsWith('.localhost');

/** Whether a value is a domain a browser accepts as the owner of passkeys: lower case, no scheme, port or IP address. */
function isDomain(value: string): boolean {
  if (!/^[a-z0-9.-]+$/u.test(value) || !URL.canParse(`https://${value}`))
    return false;
  const { hostname } = new URL(`https://${value}`);
  return (
    hostname === value &&
    !/^[\d.]+$/u.test(value) &&
    value.split('.').every(Boolean) &&
    (value.includes('.') || isLocal(value))
  );
}

/** Whether a value is an address a browser allows passkeys at. */
function isOrigin(value: string): boolean {
  if (!URL.canParse(value)) return false;
  const url = new URL(value);
  return (
    (url.protocol === 'https:' ||
      (url.protocol === 'http:' && isLocal(url.hostname))) &&
    url.href === `${url.origin}/` &&
    !value.endsWith('?') &&
    !value.endsWith('#')
  );
}

const MESSAGES = {
  rpID: 'must be a domain such as example.com, without a scheme or a port.',
  origin:
    'must be an https address without a path, such as https://app.example.com; http works only on localhost.',
} as const;
const CHECKS = { rpID: isDomain, origin: isOrigin } as const;

function problemOf(field: (typeof FIELDS)[number], value: unknown) {
  const setting = settingOf(value);
  return field !== 'rpName' && setting && !CHECKS[field](setting)
    ? MESSAGES[field]
    : null;
}

/** Why passkeys of a domain cannot be used where people sign in: an address outside it. `null` when they can. */
function coverageProblem(
  rpID: string | undefined,
  hostname: string | undefined,
): string | null {
  return rpID && hostname && hostname !== rpID && !hostname.endsWith(`.${rpID}`)
    ? `does not cover ${hostname}, where people sign in.`
    : null;
}

export const passkeyVariant: NormalizedConfigVariant =
  defineAuthenticatorVariant({
    type: PASSKEY_TYPE,
    fields: {
      rpName: {
        type: 'string',
        writable: true,
        description:
          "The name the browser shows; the application's name when empty.",
      },
      rpID: {
        type: 'string',
        writable: true,
        description:
          'The domain passkeys belong to; that of app.publicOrigin when empty. Changing it makes existing passkeys unusable.',
      },
      origin: {
        type: 'string',
        writable: true,
        description:
          'The address people sign in at; app.publicOrigin when empty.',
      },
    },
    validate(entry, context) {
      for (const field of FIELDS) {
        const problem = problemOf(field, entry[field]);
        if (problem) context.error(field, problem);
      }
      // Each has its own problem above when it is not valid by itself.
      const rpID = settingOf(entry.rpID);
      const origin = settingOf(entry.origin);
      if (!rpID || !origin || !isDomain(rpID) || !isOrigin(origin)) return;
      const problem = coverageProblem(rpID, new URL(origin).hostname);
      if (problem) context.error('rpID', problem);
    },
  });

type App = AuthenticatorBuildContext['app'];

const publicUrl = ({ publicOrigin }: App): URL | undefined => {
  const address = settingOf(publicOrigin);
  return address && URL.canParse(address) ? new URL(address) : undefined;
};

/** What is in effect while a setting is empty; `undefined` without `app.publicOrigin`: Better Auth then takes the address of the request. */
const DEFAULTS = {
  rpName: ({ name }) => {
    const appName = settingOf(name);
    return appName && appName !== UNNAMED_APP ? appName : DEFAULT_RP_NAME;
  },
  rpID: (app) => publicUrl(app)?.hostname,
  origin: (app) => publicUrl(app)?.origin,
} as const satisfies Record<
  (typeof FIELDS)[number],
  (app: App) => string | undefined
>;

function field(path: (typeof FIELDS)[number]): AuthenticatorSettingField {
  return {
    path,
    type: 'string',
    label: text(`fields.${path}`, enUS.fields[path]),
    description: text(`fields.${path}Hint`, enUS.fields[`${path}Hint`]),
    placeholder: DEFAULTS[path],
    ...(path === 'rpName'
      ? {}
      : {
          advanced: true,
          validate: (value: unknown) =>
            problemOf(path, value)
              ? text(`problems.${path}`, enUS.problems[path])
              : null,
        }),
  };
}

/** The settings as Better Auth takes them. Throws when a browser could use no passkey with them. */
function relyingParty(entry: PasskeyEntry, app: App) {
  for (const name of FIELDS) {
    const value: unknown = entry[name];
    if (value !== undefined && value !== null && typeof value !== 'string')
      throw new Error(`${name} must be a text.`);
    const problem = problemOf(name, value);
    if (problem) throw new Error(`${name} ${problem}`);
  }
  const configured = settingOf(entry.origin);
  const origin = configured ? new URL(configured).origin : undefined;
  const hostname = (origin ? new URL(origin) : publicUrl(app))?.hostname;
  const rpID = settingOf(entry.rpID) ?? hostname;
  const uncovered = coverageProblem(rpID, hostname);
  if (uncovered) throw new Error(`rpID ${uncovered}`);
  return {
    rpName: settingOf(entry.rpName) ?? DEFAULTS.rpName(app),
    ...(rpID ? { rpID } : {}),
    // Without one Better Auth takes `app.publicOrigin`, or on a local application the address of the request.
    ...(origin ? { origin } : {}),
  };
}

export const passkeyAuthenticator: AuthenticatorType<PasskeyEntry> = {
  type: PASSKEY_TYPE,
  multiple: false,
  label: text('type', enUS.type),
  fields: FIELDS.map(field),
  build: (entry, { app }) => ({
    plugins: [
      passkey({
        ...relyingParty(entry, app),
        schema: { passkey: { fields: { credentialID: 'credentialId' } } },
      }),
    ],
    publicSignIn: {
      mode: 'button',
      label: text('type', enUS.type),
      // A passkey is added only while signed in, so it cannot be the only way into the application.
      countsAsFallbackSignIn: false,
    },
  }),
};
