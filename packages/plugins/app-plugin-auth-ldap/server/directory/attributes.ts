/** Reading values out of a directory entry, and the Active Directory encodings that need decoding. */
import type { LdapIdentifierAttribute } from '../config.js';

export type AttributeValue = string | Buffer | readonly (string | Buffer)[];

/** A search result entry as `ldapts` returns it: the DN and attributes keyed by the server's spelling. */
export interface RawEntry {
  readonly dn: string;
  readonly [attribute: string]: AttributeValue;
}

/** An attribute's values, found case-insensitively since LDAP attribute names are not case-sensitive. */
export function attributeValues(
  entry: RawEntry,
  attribute: string,
): readonly (string | Buffer)[] {
  const wanted = attribute.toLowerCase();
  if (wanted === 'dn' || wanted === 'distinguishedname') {
    const own = Object.entries(entry).find(
      ([name]) => name.toLowerCase() === 'distinguishedname',
    )?.[1];
    return own === undefined ? [entry.dn] : toArray(own);
  }
  const value = Object.entries(entry).find(
    ([name]) => name.toLowerCase() === wanted,
  )?.[1];
  return value === undefined ? [] : toArray(value);
}

function toArray(value: AttributeValue): readonly (string | Buffer)[] {
  return Array.isArray(value)
    ? (value as readonly (string | Buffer)[])
    : [value as string | Buffer];
}

/** An attribute's first value as trimmed text, or `undefined` when it is absent or empty. */
export function firstText(
  entry: RawEntry,
  attribute: string | undefined,
): string | undefined {
  if (!attribute) return undefined;
  for (const value of attributeValues(entry, attribute)) {
    const text = (
      typeof value === 'string' ? value : value.toString('utf8')
    ).trim();
    if (text) return text;
  }
  return undefined;
}

/**
 * Every value of an attribute as the directory returned it, without blank ones. Values are not trimmed: a DN may end in
 * an escaped space that belongs to it.
 */
export function allText(entry: RawEntry, attribute: string): string[] {
  return attributeValues(entry, attribute)
    .map((value) =>
      typeof value === 'string' ? value : value.toString('utf8'),
    )
    .filter((value) => value.trim() !== '');
}

/**
 * Formats Active Directory's 16-byte `objectGUID` as the GUID string AD tools show, such as
 * `f81d4fae-7dec-11d0-a765-00a0c91e6bf6`. The first three groups are stored little-endian.
 */
export function formatObjectGuid(bytes: Buffer): string {
  if (bytes.length !== 16)
    throw new Error(`An objectGUID has 16 bytes, not ${bytes.length}.`);
  const hex = (start: number, end: number, reverse: boolean): string => {
    const part = [...bytes.subarray(start, end)];
    if (reverse) part.reverse();
    return part.map((byte) => byte.toString(16).padStart(2, '0')).join('');
  };
  return [
    hex(0, 4, true),
    hex(4, 6, true),
    hex(6, 8, true),
    hex(8, 10, false),
    hex(10, 16, false),
  ].join('-');
}

/** Attributes whose values are binary, so they are requested as buffers. */
export const BINARY_ATTRIBUTES: readonly string[] = ['objectGUID'];

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/u;

/**
 * The stable identifier of an entry, in one spelling per supported kind: an `objectGUID` formatted as a GUID, or an
 * `entryUUID` lower-cased. `undefined` when the entry has no usable value, such as an `objectGUID` that is not 16 bytes
 * or an `entryUUID` that is not a UUID.
 */
export function stableIdentifier(
  entry: RawEntry,
  attribute: LdapIdentifierAttribute,
): string | undefined {
  const [value] = attributeValues(entry, attribute);
  if (value === undefined) return undefined;
  if (attribute === 'objectGUID' && Buffer.isBuffer(value))
    return value.length === 16 ? formatObjectGuid(value) : undefined;
  const text = (typeof value === 'string' ? value : value.toString('utf8'))
    .trim()
    .toLowerCase();
  return UUID.test(text) ? text : undefined;
}

/** The `userAccountControl` flags sign-in decisions read (MS-ADTS 2.2.16). */
export const USER_ACCOUNT_CONTROL = {
  ACCOUNTDISABLE: 0x2,
  LOCKOUT: 0x10,
  PASSWORD_EXPIRED: 0x800000,
} as const;

export interface UserAccountControlState {
  readonly disabled: boolean;
  readonly lockedOut: boolean;
  readonly passwordExpired: boolean;
}

/** Reads `userAccountControl`; a missing or unparsable value reads as no flags set. */
export function parseUserAccountControl(
  value: string | undefined,
): UserAccountControlState {
  const flags = value && /^\d+$/u.test(value.trim()) ? Number(value) : 0;
  return {
    disabled: (flags & USER_ACCOUNT_CONTROL.ACCOUNTDISABLE) !== 0,
    lockedOut: (flags & USER_ACCOUNT_CONTROL.LOCKOUT) !== 0,
    passwordExpired: (flags & USER_ACCOUNT_CONTROL.PASSWORD_EXPIRED) !== 0,
  };
}

/**
 * What Active Directory's `data` code in a failed bind's diagnostic message means, such as `data 533` in
 * `80090308: LdapErr: DSID-0C09044E, comment: AcceptSecurityContext error, data 533, v4563`. Only written to the server
 * log; the person signing in always gets the same answer.
 */
const AD_BIND_REASONS: Readonly<Record<string, string>> = {
  '525': 'user not found',
  '52e': 'invalid credentials',
  '530': 'sign-in not permitted at this time',
  '531': 'sign-in not permitted from this workstation',
  '532': 'password expired',
  '533': 'account disabled',
  '568': 'too many security identifiers',
  '701': 'account expired',
  '773': 'password must be reset',
  '775': 'account locked out',
};

export function activeDirectoryBindReason(
  message: string | undefined,
): string | undefined {
  const code = /\bdata ([0-9a-f]{3})\b/iu.exec(message ?? '')?.[1];
  return code ? AD_BIND_REASONS[code.toLowerCase()] : undefined;
}
