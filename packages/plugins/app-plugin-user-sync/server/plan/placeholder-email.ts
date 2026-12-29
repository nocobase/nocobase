import { createHash } from 'node:crypto';

/** The username rules of signing in. A name that breaks them is left empty instead of changed. */
const USERNAME = /^[a-z0-9_.]{3,30}$/u;

export function usernameOf(value: string | null): string | null {
  const username = value?.toLowerCase();
  return username && USERNAME.test(username) ? username : null;
}

/**
 * An address for someone without a usable one; every account needs a unique email. It has the form signing in through
 * LDAP gives an account, so both ways of creating one lead to the same address.
 */
export function placeholderEmail(
  providerId: string,
  user: { readonly externalId: string; readonly username: string | null },
): string {
  const local =
    (user.username ?? user.externalId)
      .toLowerCase()
      .replace(/[^a-z0-9._-]+/gu, '-')
      .replace(/^[-.]+|[-.]+$/gu, '')
      .slice(0, 40) || 'user';
  const digest = createHash('sha256')
    .update(`${providerId}\0${user.externalId}`)
    .digest('hex')
    .slice(0, 10);
  return `${local}.${digest}@${providerId}.invalid`;
}
