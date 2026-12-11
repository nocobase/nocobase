import type { AuthenticationSignInMethod } from '../settings/data.js';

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
 * declares with `authentication({ signInButtons })`. A method another plugin adds, such as a platform's own sign-in,
 * says itself whether it adds an entry to the sign-in page (`signInEntry`), and counts once it is enabled.
 */
export function providerEntries(
  methods: readonly AuthenticationSignInMethod[],
  signInButtons: readonly string[],
): {
  readonly shown: readonly string[];
  readonly withoutButton: readonly string[];
  readonly methods: readonly AuthenticationSignInMethod[];
} {
  const configured = methods
    .filter((method) => method.status === 'enabled')
    .flatMap((method) => method.providers);
  const buttons = new Set(signInButtons);
  return {
    shown: configured.filter((id) => buttons.has(id)),
    withoutButton: configured.filter((id) => !buttons.has(id)),
    methods: methods.filter(
      (method) =>
        !BUILT_IN_METHODS.has(method.id) &&
        method.signInEntry &&
        method.status === 'enabled',
    ),
  };
}
