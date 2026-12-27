/** One of the person's accounts, as Better Auth's `listAccounts` returns it. */
export interface LinkedAccountRecord {
  readonly id: string;
  readonly providerId: string;
}

/** The ways to sign in the application offers right now. */
export interface AvailableSignInMethods {
  /** Whether password sign-in is known to be on. */
  readonly password: boolean;
  /** The single sign-on and social providers the application configures. */
  readonly providers: readonly string[];
}

/** Whether an account is still a way to sign in: its method is on and, for a provider, still configured. */
export function isUsable(
  account: LinkedAccountRecord,
  available: AvailableSignInMethods,
): boolean {
  return account.providerId === 'credential'
    ? available.password
    : available.providers.includes(account.providerId);
}

/**
 * Whether the person can unlink an account and still sign in: another account of theirs must be usable. An account
 * whose provider the administrator removed, or a password while password sign-in is off, does not count, although
 * Better Auth's own check counts every stored account.
 */
export function canUnlink(
  target: LinkedAccountRecord,
  accounts: readonly LinkedAccountRecord[],
  available: AvailableSignInMethods,
): boolean {
  return accounts.some(
    (account) => account.id !== target.id && isUsable(account, available),
  );
}

/**
 * Where a provider returns after linking: this page without the `error` a failed earlier link appended, so a later
 * success does not come back still reporting it.
 */
export function linkCallbackUrl(href: string): string {
  const url = new URL(href);
  url.searchParams.delete('error');
  url.searchParams.delete('error_description');
  return url.href;
}
