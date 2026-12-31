import type {
  AuthenticationSignInMethod,
  SignInEntryLabel,
} from '../settings/data.js';

/** The methods this plugin describes itself; the sign-in page panel represents each of them in its own way. */
const BUILT_IN_METHODS: ReadonlySet<string> = new Set([
  'password',
  'device',
  'sso',
  'social',
  'twoFactor',
  'passkey',
]);

/**
 * What the sign-in page shows besides the password form. For the configured single sign-on and social providers, the
 * server knows what is configured; only the application knows which buttons its sign-in page renders, which it
 * declares with `authentication({ signInButtons })`. A method another plugin adds, such as LDAP or a platform's own
 * sign-in, says itself whether it has an entry on the sign-in page (`signInEntry`), and the application declares
 * which of them its page renders with `authentication({ signInMethods })`: an enabled method it declares is shown,
 * and one with an entry it does not declare is `notRendered`. Without that declaration, every enabled method with an
 * entry counts as shown, and so does every provider among `offered`, those the server offers the sign-in page, which
 * its hooks render; `undefined` until they are read.
 */
export function providerEntries(
  methods: readonly AuthenticationSignInMethod[],
  signInButtons?: readonly string[],
  signInMethods?: readonly string[],
  offered?: readonly string[],
): {
  readonly shown: readonly string[];
  readonly withoutButton: readonly string[];
  readonly methods: readonly AuthenticationSignInMethod[];
  readonly notRendered: readonly AuthenticationSignInMethod[];
} {
  // A provider lacking a setting is still configured, and the sign-in page still shows its button.
  const configured = methods
    .filter((method) => method.status !== 'notConfigured')
    .flatMap((method) => method.providers);
  const buttons = new Set(signInButtons ?? offered);
  const known = signInButtons !== undefined || offered !== undefined;
  const declared = signInMethods ? new Set(signInMethods) : undefined;
  const added = methods.filter(
    (method) =>
      !BUILT_IN_METHODS.has(method.id) &&
      method.status === 'enabled' &&
      (method.signInEntry || declared?.has(method.id)),
  );
  return {
    shown: configured.filter((id) => buttons.has(id)),
    withoutButton: known ? configured.filter((id) => !buttons.has(id)) : [],
    methods: declared
      ? added.filter((method) => declared.has(method.id))
      : added,
    notRendered: declared
      ? added.filter((method) => !declared.has(method.id))
      : [],
  };
}

/**
 * The name the application configured for a method's sign-in entry, for `locale`: the `labels` name for that locale;
 * one for the same language in another region (not between Simplified and Traditional Chinese); `label`; the `en-US`
 * name. `undefined` when it configured none, so the method's title applies. Blank names count as absent.
 */
export function signInEntryName(
  entryLabel: SignInEntryLabel | undefined,
  locale: string,
): string | undefined {
  const named = (value: unknown): string | undefined =>
    typeof value === 'string' && value.trim() ? value.trim() : undefined;
  const labels = entryLabel?.labels ?? {};
  const language = locale.split('-')[0];
  const sameLanguage =
    language === 'zh'
      ? undefined
      : Object.entries(labels).find(
          ([key, value]) => key.split('-')[0] === language && named(value),
        )?.[1];
  return (
    named(labels[locale]) ??
    named(sameLanguage) ??
    named(entryLabel?.label) ??
    named(labels['en-US'])
  );
}
