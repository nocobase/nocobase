import type {
  AuthenticatorTypeView,
  AuthenticatorView,
} from '../settings/authenticators.js';
import type {
  AuthenticationSettings,
  AuthenticationSignInMethod,
} from '../settings/data.js';
import { PASSWORD_ITEM } from './use-authentication-settings-page.js';

/** The two authenticators of the command line sign-in, shown as one item. */
const DEVICE = 'device-authorization';
const BEARER = 'bearer';
/** Adds user names to password sign-in, where it is changed. */
const USERNAME = 'username';
/** The second step of password sign-in, listed right after it. */
export const TWO_FACTOR = 'two-factor';

/** The methods this plugin describes itself; any other one is listed as its plugin describes it. */
const OWN_METHODS: ReadonlySet<string> = new Set([
  'password',
  'device',
  'sso',
  'social',
  'twoFactor',
  'passkey',
]);

interface ItemBase {
  /** Names the item in the page's address. */
  readonly key: string;
  readonly status: 'active' | 'disabled' | 'error';
}

/** One way to sign in or to call the API, as the list on the left shows it. */
export type AuthenticatorItem = ItemBase &
  (
    | { readonly kind: 'password'; readonly username?: AuthenticatorView }
    | {
        readonly kind: 'commandLine';
        readonly method?: AuthenticationSignInMethod;
        readonly authenticator?: AuthenticatorView;
        readonly bearer?: AuthenticatorView;
      }
    /** Another plugin's method, with the authenticator that turns it on when there is one. */
    | {
        readonly kind: 'method';
        readonly method: AuthenticationSignInMethod;
        readonly authenticator?: AuthenticatorView;
      }
    | {
        readonly kind: 'authenticator';
        readonly authenticator: AuthenticatorView;
      }
    /** A single sign-on or social provider the application's code configures. */
    | {
        readonly kind: 'provider';
        readonly provider: { readonly id: string; readonly name: string };
        readonly type: 'oidc' | 'social';
        readonly path: string;
        readonly missing: readonly string[];
      }
  );

const COMMAND_LINE = 'command-line';

/** The item an authenticator is changed in. */
export function itemKeyOf(
  { name, type }: Pick<AuthenticatorView, 'name' | 'type'>,
  methods: readonly AuthenticationSignInMethod[] = [],
): string {
  if (type === USERNAME) return PASSWORD_ITEM;
  if (type === DEVICE || type === BEARER) return COMMAND_LINE;
  const method = methods.find(
    ({ id, authenticator }) => !OWN_METHODS.has(id) && authenticator === name,
  );
  return method ? `method:${method.id}` : `authenticator:${name}`;
}

/** The item a key names; one named after an authenticator that has become another plugin's method is that method. */
export function itemOf(
  items: readonly AuthenticatorItem[],
  key: string,
): AuthenticatorItem | undefined {
  return (
    items.find((item) => item.key === key) ??
    items.find(
      (item) =>
        item.kind === 'method' &&
        item.authenticator !== undefined &&
        `authenticator:${item.authenticator.name}` === key,
    )
  );
}

/** Every way to sign in or to call the API: the built-in ones, those of other plugins, then the ones added. */
export function authenticatorItems(
  settings: Pick<AuthenticationSettings, 'methods' | 'password'>,
  authenticators: readonly AuthenticatorView[],
): readonly AuthenticatorItem[] {
  const { methods } = settings;
  const ofType = (type: string) =>
    authenticators.find((authenticator) => authenticator.type === type);
  const method = (id: string) => methods.find((item) => item.id === id);
  const statusOf = ({
    status,
  }: AuthenticationSignInMethod): AuthenticatorItem['status'] =>
    status === 'enabled'
      ? 'active'
      : status === 'error' || status === 'incomplete'
        ? 'error'
        : 'disabled';

  const items: AuthenticatorItem[] = [
    {
      key: PASSWORD_ITEM,
      kind: 'password',
      status: settings.password.enabled.value ? 'active' : 'disabled',
      username: ofType(USERNAME),
    },
  ];
  const single = (authenticator: AuthenticatorView): AuthenticatorItem => ({
    key: itemKeyOf(authenticator, methods),
    kind: 'authenticator',
    status: authenticator.status,
    authenticator,
  });
  const twoFactor = ofType(TWO_FACTOR);
  if (twoFactor) items.push(single(twoFactor));
  const device = ofType(DEVICE);
  const bearer = ofType(BEARER);
  const commandLine = method('device');
  if (device || bearer || commandLine?.status === 'enabled')
    items.push({
      key: COMMAND_LINE,
      kind: 'commandLine',
      status:
        device?.status ?? (commandLine ? statusOf(commandLine) : 'disabled'),
      method: commandLine,
      authenticator: device,
      bearer,
    });
  for (const other of methods) {
    if (OWN_METHODS.has(other.id)) continue;
    const authenticator = authenticators.find(
      ({ name }) => name === other.authenticator,
    );
    items.push({
      key: `method:${other.id}`,
      kind: 'method',
      status: authenticator?.status ?? statusOf(other),
      method: other,
      authenticator,
    });
  }
  for (const authenticator of authenticators) {
    if (authenticator === twoFactor) continue;
    const item = single(authenticator);
    if (item.key.startsWith('authenticator:')) items.push(item);
  }
  for (const [id, type, path] of [
    ['sso', 'oidc', 'auth.plugins'],
    ['social', 'social', 'auth.socialProviders'],
  ] as const) {
    const configured = method(id);
    for (const provider of configured?.codeProviders ?? []) {
      const missing =
        configured?.incompleteProviders?.find((item) => item.id === provider.id)
          ?.missing ?? [];
      items.push({
        key: `provider:${provider.id}`,
        kind: 'provider',
        status: missing.length ? 'error' : 'active',
        provider,
        type,
        path,
        missing,
      });
    }
  }
  return items;
}

/** The provider a sign-in through an authenticator names: a social one's own, else the authenticator's name. */
export function providerOf({
  name,
  type,
  values,
}: Pick<AuthenticatorView, 'name' | 'type' | 'values'>): string {
  return type === 'social' && typeof values.provider === 'string'
    ? values.provider
    : name;
}

/** What people know an authenticator by: its type when there is one of it, else its own label or the name given to it. */
export function authenticatorTitle(
  authenticator: Pick<AuthenticatorView, 'name' | 'typeLabel' | 'values'>,
  type: AuthenticatorTypeView | undefined,
): string {
  const { name, typeLabel, values } = authenticator;
  if (type && !type.multiple) return typeLabel;
  if (typeof values.label === 'string' && values.label.trim())
    return values.label.trim();
  return name;
}
