import type { MailAccountView, MailAddress } from '../../shared/mail.js';

/**
 * The theme's chart series after the first, which is the primary color of the unread dot: hues that stay apart from
 * each other and from it in light and dark alike. Written out whole so Tailwind generates every class.
 */
const ACCOUNT_COLORS = [
  { dot: 'bg-chart-2', tint: 'bg-chart-2/15' },
  { dot: 'bg-chart-3', tint: 'bg-chart-3/15' },
  { dot: 'bg-chart-4', tint: 'bg-chart-4/15' },
  { dot: 'bg-chart-5', tint: 'bg-chart-5/15' },
] as const;

/** How a view tells the account a message belongs to apart from the others. */
export interface MailAccountMark {
  readonly address: string;
  /** The part of the address before its `@`, short enough for a message row; the whole address when it has none. */
  readonly alias: string;
  readonly displayName?: string;
  /** The account's color, as a background class. */
  readonly dotClassName: string;
  /** A faint tint of that color, as a background class, for a ground under text. */
  readonly tintClassName: string;
}

export function mailAccountAlias(address: string): string {
  // Tolerates an account answered without its address, which would otherwise take the whole page down.
  const value = String(address ?? '').trim();
  const at = value.lastIndexOf('@');
  return at > 0 ? value.slice(0, at) : value;
}

/**
 * Marks for accounts in the order they are listed. An account starts from the color its id hashes to, so it keeps
 * that color from one view and session to the next; one whose color an account before it took moves to the next free
 * color, so accounts listed together differ while there are no more of them than colors.
 */
export function mailAccountMarks(
  accounts: Iterable<Pick<MailAccountView, 'id' | 'address' | 'displayName'>>,
): ReadonlyMap<string, MailAccountMark> {
  const marks = new Map<string, MailAccountMark>();
  const taken = new Set<number>();
  for (const account of accounts) {
    if (marks.has(account.id)) continue;
    if (taken.size === ACCOUNT_COLORS.length) taken.clear();
    let slot = hashId(account.id) % ACCOUNT_COLORS.length;
    while (taken.has(slot)) slot = (slot + 1) % ACCOUNT_COLORS.length;
    taken.add(slot);
    marks.set(account.id, {
      address: account.address,
      alias: mailAccountAlias(account.address),
      displayName: account.displayName?.trim() || undefined,
      dotClassName: ACCOUNT_COLORS[slot].dot,
      tintClassName: ACCOUNT_COLORS[slot].tint,
    });
  }
  return marks;
}

/** The addresses of the user's own accounts, in lowercase, to tell the mail they sent from the mail they received. */
export function mailOwnAddresses(
  accounts: Iterable<Pick<MailAccountView, 'address'>>,
): ReadonlySet<string> {
  const addresses = new Set<string>();
  for (const account of accounts) {
    const address = String(account.address ?? '')
      .trim()
      .toLowerCase();
    if (address) addresses.add(address);
  }
  return addresses;
}

export function isOwnMailAddress(
  value: MailAddress | undefined,
  ownAddresses: ReadonlySet<string> | undefined,
): boolean {
  const address = value?.address.trim().toLowerCase();
  return Boolean(address && ownAddresses?.has(address));
}

/** FNV-1a: a stable, evenly spread number for an id. */
function hashId(id: string): number {
  let hash = 0x811c9dc5;
  for (let index = 0; index < id.length; index += 1) {
    hash ^= id.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}
