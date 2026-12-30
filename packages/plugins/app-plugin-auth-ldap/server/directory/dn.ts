/**
 * Distinguished names parsed as RFC 4514 writes them, for comparing group DNs. Comparison is fail-closed: two DNs are
 * equal only when this module can show it, and a DN it cannot parse equals nothing.
 *
 * - Escapes: `\,` and the other special characters, and `\XX` hex pairs decoded as UTF-8; a byte-order mark they
 *   spell is part of the value.
 * - Multi-valued RDNs (`CN=a+UID=b`) compare in any order.
 * - A BER value (`#04…`) is kept as its hex text, marked as such, and never equals a string value.
 * - Spaces around separators are insignificant; an escaped trailing space (`\ `) is part of the value.
 * - Attribute types compare case-insensitively, and the standard short names equal their OIDs (`cn` = `2.5.4.3`).
 * - Values compare case-insensitively only for the naming attributes whose matching rule is `caseIgnoreMatch` (`cn`,
 *   `ou`, `o`, `dc`, `l`, `st`, `c`, `uid`); any other attribute's value compares exactly. No value is normalized:
 *   two Unicode spellings of the same text (composed and decomposed) are different values.
 * - The RFC 2253 quoted form (`CN="a, b"`) is not accepted.
 */

import { escapeDnValue } from './escape.js';

/** One attribute type and value of an RDN, with the value unescaped. */
export interface DnAttribute {
  /** Lower-cased; a known OID becomes its short name. */
  readonly type: string;
  readonly value: string;
  /** Whether the value was written as BER (`#` and hex); it then holds the lower-cased hex text. */
  readonly ber: boolean;
}

/** A parsed DN: its RDNs from the entry itself up to the root, each a set of attributes. */
export type ParsedDn = readonly (readonly DnAttribute[])[];

const TYPE = /^(?:[A-Za-z][A-Za-z0-9-]*|\d+(?:\.\d+)*)$/u;
const SPECIAL = new Set([',', '+', '"', '\\', '<', '>', ';', '=', ' ', '#']);

/** The OIDs of the naming attributes that have a short name here (RFC 4519). */
const OID_NAMES: ReadonlyMap<string, string> = new Map([
  ['2.5.4.3', 'cn'],
  ['2.5.4.11', 'ou'],
  ['2.5.4.10', 'o'],
  ['0.9.2342.19200300.100.1.25', 'dc'],
  ['2.5.4.7', 'l'],
  ['2.5.4.8', 'st'],
  ['2.5.4.6', 'c'],
  ['0.9.2342.19200300.100.1.1', 'uid'],
]);

/** Naming attributes whose equality rule is `caseIgnoreMatch` (RFC 4519). */
const CASE_IGNORE = new Set(['cn', 'ou', 'o', 'dc', 'l', 'st', 'c', 'uid']);

function decodeUtf8(bytes: readonly number[]): string | undefined {
  try {
    // `ignoreBOM` keeps a leading byte-order mark in the value instead of dropping it.
    return new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(
      Uint8Array.from(bytes),
    );
  } catch {
    return undefined;
  }
}

/** Parses a DN, or returns `undefined` when it is not one this module accepts. The empty DN parses to no RDNs. */
export function parseDn(dn: string): ParsedDn | undefined {
  const text = dn;
  if (text.trim() === '') return [];
  const rdns: DnAttribute[][] = [];
  let rdn: DnAttribute[] = [];
  let index = 0;
  const skipSpaces = (): void => {
    while (text[index] === ' ') index += 1;
  };
  for (;;) {
    skipSpaces();
    const typeStart = index;
    while (index < text.length && text[index] !== '=') index += 1;
    if (index >= text.length) return undefined;
    const rawType = text.slice(typeStart, index).trim();
    if (!TYPE.test(rawType)) return undefined;
    const lowered = rawType.toLowerCase();
    const type = OID_NAMES.get(lowered) ?? lowered;
    index += 1;
    skipSpaces();
    let value = '';
    let ber = false;
    if (text[index] === '#') {
      const start = index + 1;
      index += 1;
      while (index < text.length && /[0-9a-f]/iu.test(text[index])) index += 1;
      value = text.slice(start, index).toLowerCase();
      ber = true;
      if (value.length === 0 || value.length % 2 !== 0) return undefined;
      skipSpaces();
    } else if (text[index] === '"') {
      return undefined;
    } else {
      let bytes: number[] = [];
      // Unescaped spaces seen since the last character; kept only when more of the value follows.
      let pendingSpaces = '';
      const flushBytes = (): boolean => {
        if (bytes.length === 0) return true;
        const decoded = decodeUtf8(bytes);
        if (decoded === undefined) return false;
        value += decoded;
        bytes = [];
        return true;
      };
      while (
        index < text.length &&
        text[index] !== ',' &&
        text[index] !== ';' &&
        text[index] !== '+'
      ) {
        const character = text[index];
        if (character === '\\') {
          const hex = text.slice(index + 1, index + 3);
          if (/^[0-9a-f]{2}$/iu.test(hex)) {
            if (pendingSpaces) {
              if (!flushBytes()) return undefined;
              value += pendingSpaces;
              pendingSpaces = '';
            }
            bytes.push(Number.parseInt(hex, 16));
            index += 3;
            continue;
          }
          const next = text[index + 1];
          if (next === undefined || !SPECIAL.has(next)) return undefined;
          if (!flushBytes()) return undefined;
          value += pendingSpaces + next;
          pendingSpaces = '';
          index += 2;
          continue;
        }
        if (!flushBytes()) return undefined;
        if (character === ' ') {
          pendingSpaces += ' ';
          index += 1;
          continue;
        }
        if (character === '"' || character === '<' || character === '>')
          return undefined;
        value += pendingSpaces + character;
        pendingSpaces = '';
        index += 1;
      }
      if (!flushBytes()) return undefined;
    }
    rdn.push({ type, value, ber });
    if (index >= text.length) {
      rdns.push(rdn);
      return rdns;
    }
    const separator = text[index];
    // A BER value ends at the first character that is not hex, which may be anything.
    if (separator !== ',' && separator !== ';' && separator !== '+')
      return undefined;
    index += 1;
    if (separator === '+') continue;
    rdns.push(rdn);
    rdn = [];
    if (index >= text.length) return undefined;
  }
}

function attributeKey({ type, value, ber }: DnAttribute): string {
  if (ber) return `${type}#${value}`;
  return `${type}=${encodeURIComponent(
    CASE_IGNORE.has(type) ? value.toLowerCase() : value,
  )}`;
}

/**
 * A comparison key for a DN: equal for two spellings this module can show to be the same DN, different otherwise.
 * `undefined` when the text is not a DN it accepts. Not a DN to send to a server.
 */
export function dnKey(dn: string): string | undefined {
  const parsed = parseDn(dn);
  if (!parsed) return undefined;
  return parsed.map((rdn) => rdn.map(attributeKey).sort().join('+')).join(',');
}

/** An entry above another one in the directory tree. */
export interface DnAncestor {
  /** The entry's `dnKey()`. */
  readonly key: string;
  /** Its DN, written again from the parsed parts. */
  readonly dn: string;
  /** Whether it is named by the attribute `ou`, as organizational units are. */
  readonly unit: boolean;
}

/** How many RDNs a DN has, or `undefined` when it is not one this module accepts. */
export function dnDepth(dn: string): number | undefined {
  return parseDn(dn)?.length;
}

/** The entries above a DN, nearest first, leaving out the topmost `depth` of them; `undefined` when it is not a DN. */
export function dnAncestors(
  dn: string,
  depth = 0,
): readonly DnAncestor[] | undefined {
  const parsed = parseDn(dn);
  if (!parsed) return undefined;
  const keys = parsed.map((rdn) => rdn.map(attributeKey).sort().join('+'));
  const names = parsed.map((rdn) =>
    rdn
      .map(
        ({ type, value, ber }) =>
          `${type}=${ber ? `#${value}` : escapeDnValue(value)}`,
      )
      .join('+'),
  );
  return parsed.slice(1, Math.max(1, parsed.length - depth)).map((rdn, i) => ({
    key: keys.slice(i + 1).join(','),
    dn: names.slice(i + 1).join(','),
    unit: rdn.some(({ type }) => type === 'ou'),
  }));
}

/** Whether two DNs name the same entry. Two texts that are not DNs never match. */
export function sameDn(left: string, right: string): boolean {
  const key = dnKey(left);
  return key !== undefined && key === dnKey(right);
}

/** The value of a DN's leading RDN when it is a single string value, such as `Sales` for `CN=Sales,OU=Groups,DC=example`. */
export function leadingRdnValue(dn: string): string | undefined {
  const first = parseDn(dn)?.[0];
  return first?.length === 1 && !first[0].ber ? first[0].value : undefined;
}

/**
 * A DN as configured, without the whitespace around it, except a trailing space that is escaped (`CN=Sales\\ `) and so
 * part of the last value. `undefined` for a blank text.
 */
export function trimDn(text: string | undefined): string | undefined {
  if (typeof text !== 'string') return undefined;
  let end = text.length;
  while (end > 0 && /\s/u.test(text[end - 1])) {
    let backslashes = 0;
    while (end - 2 - backslashes >= 0 && text[end - 2 - backslashes] === '\\')
      backslashes += 1;
    // An odd number of backslashes before it escapes the space.
    if (text[end - 1] === ' ' && backslashes % 2 === 1) break;
    end -= 1;
  }
  const trimmed = text.slice(0, end).trimStart();
  return trimmed ? trimmed : undefined;
}
