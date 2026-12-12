/**
 * Distinguished names parsed as RFC 4514 defines them, so that two spellings of one entry compare equal and two
 * different entries never do: escaped separators (`\,` `\+` `\2C`), multi-valued RDNs (`CN=a+UID=b`), hex-encoded
 * values (`#04...`) and insignificant spaces are all handled. Values compare case-insensitively, as the naming
 * attributes directories use for groups (`cn`, `ou`, `dc`, `uid`) are `caseIgnoreMatch`.
 */

/** One attribute type and value of an RDN, with the value unescaped. */
export interface DnAttribute {
  /** Lower-cased; an OID stays an OID. */
  readonly type: string;
  readonly value: string;
}

/** A parsed DN: its RDNs from the entry itself up to the root, each a set of attributes. */
export type ParsedDn = readonly (readonly DnAttribute[])[];

const TYPE = /^(?:[A-Za-z][A-Za-z0-9-]*|\d+(?:\.\d+)*)$/u;
const SPECIAL = new Set([',', '+', '"', '\\', '<', '>', ';', '=', ' ', '#']);

/** Parses a DN, or returns `undefined` when it is not one. The empty DN (the root) parses to no RDNs. */
export function parseDn(dn: string): ParsedDn | undefined {
  const text = dn.trim();
  if (text === '') return [];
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
    const type = text.slice(typeStart, index).trim();
    if (!TYPE.test(type)) return undefined;
    index += 1;
    skipSpaces();
    let value = '';
    if (text[index] === '#') {
      // A BER-encoded value: compared as its hex text.
      const start = index;
      index += 1;
      while (index < text.length && /[0-9a-f]/iu.test(text[index])) index += 1;
      value = text.slice(start, index).toLowerCase();
      if (value.length < 3 || value.length % 2 === 0) return undefined;
    } else if (text[index] === '"') {
      // Quoted values are an RFC 2253 legacy form some directories still print.
      index += 1;
      while (index < text.length && text[index] !== '"') {
        if (text[index] === '\\') {
          const decoded = unescapeAt(text, index);
          if (!decoded) return undefined;
          value += decoded.text;
          index = decoded.next;
        } else {
          value += text[index];
          index += 1;
        }
      }
      if (text[index] !== '"') return undefined;
      index += 1;
    } else {
      let bytes: number[] = [];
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
            value += pendingSpaces;
            pendingSpaces = '';
            bytes.push(Number.parseInt(hex, 16));
            index += 3;
            continue;
          }
          if (!flushBytes()) return undefined;
          const next = text[index + 1];
          if (next === undefined || !SPECIAL.has(next)) return undefined;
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
        if (
          character === '"' ||
          character === '<' ||
          character === '>' ||
          character === '='
        )
          return undefined;
        value += pendingSpaces + character;
        pendingSpaces = '';
        index += 1;
      }
      if (!flushBytes()) return undefined;
    }
    rdn.push({ type: type.toLowerCase(), value });
    skipSpaces();
    if (index >= text.length) {
      rdns.push(rdn);
      return rdns;
    }
    const separator = text[index];
    index += 1;
    if (separator === '+') continue;
    rdns.push(rdn);
    rdn = [];
    if (index >= text.length) return undefined;
  }
}

function unescapeAt(
  text: string,
  index: number,
): { readonly text: string; readonly next: number } | undefined {
  const hex = text.slice(index + 1, index + 3);
  if (/^[0-9a-f]{2}$/iu.test(hex))
    return {
      text: String.fromCharCode(Number.parseInt(hex, 16)),
      next: index + 3,
    };
  const next = text[index + 1];
  return next === undefined ? undefined : { text: next, next: index + 2 };
}

function decodeUtf8(bytes: readonly number[]): string | undefined {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(
      Uint8Array.from(bytes),
    );
  } catch {
    return undefined;
  }
}

/**
 * A comparison key for a DN: equal for two spellings of the same DN, different otherwise. `undefined` when the text is
 * not a DN. Not a DN to send to a server.
 */
export function dnKey(dn: string): string | undefined {
  const parsed = parseDn(dn);
  if (!parsed) return undefined;
  return parsed
    .map((rdn) =>
      rdn
        .map(
          ({ type, value }) =>
            `${type}=${encodeURIComponent(value.normalize('NFC').toLowerCase())}`,
        )
        .sort()
        .join('+'),
    )
    .join(',');
}

/** Whether two DNs name the same entry. Two texts that are not DNs never match. */
export function sameDn(left: string, right: string): boolean {
  const key = dnKey(left);
  return key !== undefined && key === dnKey(right);
}

/** The value of a DN's leading RDN when it has a single attribute, such as `Sales` for `CN=Sales,OU=Groups,DC=example`. */
export function leadingRdnValue(dn: string): string | undefined {
  const first = parseDn(dn)?.[0];
  return first?.length === 1 ? first[0].value : undefined;
}
