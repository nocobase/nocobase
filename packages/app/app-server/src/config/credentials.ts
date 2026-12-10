import { isSecretPath } from '@nocobase/config/providers/env';

const REDACTED = '[redacted]';
const SENSITIVE =
  /(secret|password|passwd|pass|token|apikey|api_key|credential)$/iu;

/** A connection-string property or URL query parameter whose value is a credential, such as `password` or `auth`. */
export function isCredentialProperty(key: string): boolean {
  return (
    /^auth$/iu.test(key) ||
    key.split('.').some((part) => SENSITIVE.test(part) || isSecretPath(part))
  );
}

/**
 * Masks the credentials a connection string carries: a URL with a password becomes `[redacted]` as a whole, and a
 * credential in a URL query or in `key=value` properties is replaced in place. `remember` receives each credential,
 * decoded too, so callers can hide copies of it elsewhere. Text without credentials comes back unchanged.
 */
export function redactConnection(
  value: string,
  remember: (value: string) => void = () => undefined,
): string {
  return redactConnectionText(value, (secret) => {
    if (secret !== '') remember(secret);
  });
}

function decodeUrlPassword(password: string): string {
  try {
    return decodeURIComponent(password);
  } catch {
    return password;
  }
}

function redactConnectionText(
  value: string,
  remember: (value: string) => void,
): string {
  // JDBC prefixes a driver URL, such as `jdbc:postgresql://user:secret@host/db`, with a scheme of its own.
  const jdbc = /^\s*jdbc:(?=[a-z][a-z0-9+.-]*:\/\/)/iu.exec(value);
  if (jdbc) {
    const rest = redactConnectionText(value.slice(jdbc[0].length), remember);
    return rest === REDACTED ? REDACTED : jdbc[0] + rest;
  }
  const url = /^\s*[a-z][a-z0-9+.-]*:\/\/[^?#]*(?:\?([^#]*))?/iu.exec(value);
  // Driver-specific authorities, such as PostgreSQL host lists with ports, can fail WHATWG URL parsing.
  const password =
    URL.parse(value)?.password ||
    /^\s*[a-z][a-z0-9+.-]*:\/\/[^:/?#]*:([^/?#]+)@/iu.exec(value)?.[1];
  if (password) {
    remember(password);
    remember(decodeUrlPassword(password));
  }
  if (url) {
    const query = url[1];
    if (query === undefined) {
      if (password) return REDACTED;
      // SQL Server URLs carry their properties after `;`, as in `sqlserver://host:1433;password=secret`.
      const properties = url[0].indexOf(';');
      return properties < 0
        ? value
        : value.slice(0, properties) +
            redactAssignments(value.slice(properties), remember);
    }
    const redacted = query
      .split('&')
      .map((parameter) => {
        const equals = parameter.indexOf('=');
        if (equals < 0) return parameter;
        // Decode each component independently so encoded separators remain part of the key or value.
        const rawKey = parameter.slice(0, equals);
        const key = new URLSearchParams('key=' + rawKey).get('key')!;
        if (!isCredentialProperty(key)) return parameter;
        const rawValue = parameter.slice(equals + 1);
        remember(rawValue);
        remember(new URLSearchParams('value=' + rawValue).get('value')!);
        return rawKey + '=' + REDACTED;
      })
      .join('&');
    return password
      ? REDACTED
      : value.slice(0, url[0].length - query.length) +
          redacted +
          value.slice(url[0].length);
  }
  return password ? REDACTED : redactAssignments(value, remember);
}

// ADO/ODBC accepts quoted or braced values. libpq accepts single quotes and backslash escapes.
const SEMICOLON_PROPERTY =
  /((?:\s*;)*\s*([\w.-]+(?:[ \t]+[\w.-]+)*)\s*=\s*)("(?:[^"]|"")*"|'(?:[^']|'')*'|\{(?:[^}]|\}\})*\}|[^;"'{][^;]*|)\s*(?=;|$)/uy;
// A quote only opens a quoted value at its start; `password=my'secret` is a plain value. Double quotes are not libpq
// syntax, but configuration files carry them, as in `application_name="my app"`; a value that only starts with one,
// such as `"a""b"`, is a plain libpq value.
const SPACE_PROPERTY =
  /(\s*([\w.-]+)\s*=\s*)('(?:[^'\\]|\\[\s\S])*'|"(?:[^"\\]|\\[\s\S])*"(?=\s|$)|(?:[^\s'\\]|\\[\s\S])(?:[^\s\\]|\\[\s\S])*|)(?=\s|$)/uy;
/**
 * Any `key=value` pair, for text neither form parses completely, such as `Password=secret;Extra/Flag=1`. A value ends
 * at `;` when the text has one, and at whitespace otherwise.
 */
const LOOSE_PROPERTY = {
  semicolon:
    /(?<=^|;)(\s*([\w.-]+(?:[ \t]+[\w.-]+)*)\s*=\s*)("(?:[^"]|"")*"|'(?:[^']|'')*'|\{(?:[^}]|\}\})*\}|[^;]*)/gu,
  // A libpq value ends at unescaped whitespace, so `password=my\ secret` is one value.
  space:
    /(?<=^|\s)(\s*([\w.-]+)\s*=\s*)("(?:[^"\\]|\\[\s\S])*"|'(?:[^'\\]|\\[\s\S])*'|(?:[^\s\\]|\\[\s\S])*)/gu,
};
/** An unquoted space-separated value that swallowed further `;`-separated properties is not a libpq value. */
const SWALLOWED_PROPERTY = /;\s*[^\s;=]+\s*=/u;

/**
 * Whether text with `;` may be libpq key-value syntax, where an unquoted value runs to the next unescaped whitespace
 * and `;` is an ordinary character: it has a backslash escape, or a value followed by whitespace and another
 * assignment, as in `host=db password=…`. A key with spaces, as in ADO's `User ID=sa`, is not such a sign.
 */
const LIBPQ_SIGN = /\\|(?:=[^;\s]*|["'])\s+[\w.-]+\s*=/u;
/**
 * A libpq option, whose name is lowercase as libpq requires, with an unquoted value that runs to the next unescaped
 * whitespace. Wherever it starts, `password=sample;suffix=tail` is a libpq password `sample;suffix=tail` as much as a
 * `;`-separated `password`, so a credential read this way is masked over its whole libpq extent. The match is
 * zero-width so that options overlap: `dbname=app;password=…` yields both. Only a single quote opens a quoted libpq
 * value, which may hold escaped quotes, as in `'it\\'s'`; a double quote is an ordinary character, so
 * `password="sample";x=1` is the password `"sample";x=1`.
 */
const LIBPQ_OPTION =
  /(?<=^|[;\s])(?=(\s*([a-z_]+)\s*=\s*)('(?:[^'\\]|\\[\s\S])*'|(?:[^\s'\\]|\\[\s\S])(?:[^\s\\]|\\[\s\S])*))/gu;

/** Whether a lowercase credential option's libpq value runs past a `;`. */
function libpqCredentialSpansSemicolon(value: string): boolean {
  for (const [, , key, raw] of value.matchAll(LIBPQ_OPTION))
    if (raw.includes(';') && isCredentialProperty(key)) return true;
  return false;
}

function redactAssignments(
  value: string,
  remember: (value: string) => void,
): string {
  if (!value.includes('=')) return value;
  if (
    value.includes(';') &&
    (LIBPQ_SIGN.test(value) || libpqCredentialSpansSemicolon(value))
  )
    return redactAmbiguous(value, remember);
  // Each form that parses the whole text is a valid reading: `Password=alpha dbname=beta` is one `;`-separated
  // password `alpha dbname=beta` as much as two space-separated options, so every reading's credentials are masked.
  const spans: Span[] = [];
  for (const pattern of [SEMICOLON_PROPERTY, SPACE_PROPERTY]) {
    const semicolon = pattern === SEMICOLON_PROPERTY;
    const replacements: { start: number; secret: string }[] = [];
    let rest = 0;
    while (rest < value.length) {
      pattern.lastIndex = rest;
      const match = pattern.exec(value);
      if (!match) break;
      const [assignment, prefix, key, raw] = match;
      if (!semicolon && SWALLOWED_PROPERTY.test(raw)) break;
      if (isCredentialProperty(key)) {
        replacements.push({
          start: rest + prefix.length,
          secret: semicolon ? raw.trimEnd() : raw,
        });
      }
      rest += assignment.length;
    }
    const trailing = semicolon ? /^[;\s]*$/u : /^\s*$/u;
    if (!trailing.test(value.slice(rest))) continue;
    for (const { start, secret } of replacements) {
      rememberReadings(secret, remember);
      spans.push({ start, end: start + secret.length });
    }
  }
  // A credential every form misses still goes when the text visibly assigns it, as in `host=db Password=a b`, which the
  // `;`-separated form reads as one `host` value, and in text neither form parses completely.
  for (const match of value.matchAll(
    value.includes(';') ? LOOSE_PROPERTY.semicolon : LOOSE_PROPERTY.space,
  )) {
    const [, prefix, key, raw] = match;
    const secret = raw.trimEnd();
    if (secret === '' || !isCredentialProperty(key)) continue;
    rememberReadings(secret, remember);
    const start = match.index + prefix.length;
    spans.push({ start, end: start + secret.length });
  }
  return maskSpans(value, [...spans, ...libpqSpans(value, remember)]);
}

type Span = { start: number; end: number };

/**
 * The credentials libpq itself reads in the text, wherever they start and whatever the other readings decide. libpq
 * ends an unquoted value at the first unescaped whitespace, so in `password="marker dbname=demo"` its password is
 * `"marker` while a configuration-file reading gives `marker dbname=demo`; each reading's extent is masked and each
 * reading's value remembered.
 */
function libpqSpans(value: string, remember: (value: string) => void): Span[] {
  const spans: Span[] = [];
  for (const match of value.matchAll(LIBPQ_OPTION)) {
    const [, prefix, key, secret] = match;
    if (!isCredentialProperty(key)) continue;
    const start = match.index + prefix.length;
    spans.push({ start, end: start + secret.length });
    rememberReadings(secret, remember);
    // A copy may stop where a `;`-separated reading would, as in `sample` of `password=sample;`.
    if (!secret.startsWith("'") && secret.includes(';'))
      rememberReadings(secret.slice(0, secret.indexOf(';')), remember);
  }
  return spans;
}

/** Replaces the union of the spans with `[redacted]`, once per run of overlapping spans. */
function maskSpans(value: string, spans: Span[]): string {
  spans.sort((left, right) => left.start - right.start);
  let result = '';
  let end = 0;
  for (const span of spans) {
    if (span.end <= end) continue;
    result += value.slice(end, Math.max(end, span.start));
    if (span.start >= end) result += REDACTED;
    end = span.end;
  }
  return result + value.slice(end);
}

/**
 * Masks text that reads both as libpq and as `;`-separated properties, such as `host=db password=my\ secret;x=1` or
 * `password=sample;x=1`, where libpq's password is `my secret;x=1` or `sample;x=1`. Every credential either reading finds is masked over its widest extent,
 * and each reading of it is remembered.
 */
function redactAmbiguous(
  value: string,
  remember: (value: string) => void,
): string {
  const spans: Span[] = [];
  for (const pattern of [LOOSE_PROPERTY.semicolon, LOOSE_PROPERTY.space]) {
    const libpq = pattern === LOOSE_PROPERTY.space;
    for (const match of value.matchAll(pattern)) {
      const [, prefix, key, raw] = match;
      const secret = libpq ? raw : raw.trimEnd();
      if (secret === '' || !isCredentialProperty(key)) continue;
      const start = match.index + prefix.length;
      spans.push({ start, end: start + secret.length });
      rememberReadings(secret, remember);
    }
  }
  return maskSpans(value, [...spans, ...libpqSpans(value, remember)]);
}

/**
 * Remembers a credential value as each syntax that may hold it decodes it, since a copy elsewhere holds the decoded
 * password: as written; as libpq reads it, where only a single quote opens a quoted value and a backslash escapes the
 * next character, so `"a\ b"` is `"a b"`; as configuration files quote it, so `"a\ b"` is `a b`; and as ADO/ODBC
 * quotes it, with a doubled quote or brace standing for one, so `"a""b"` is `a"b` and `{a}}b}` is `a}b`.
 */
function rememberReadings(
  value: string,
  remember: (value: string) => void,
): void {
  const unescape = (text: string): string => text.replace(/\\([\s\S])/gu, '$1');
  remember(value);
  remember(
    /^'(?:[^'\\]|\\[\s\S])*'$/u.test(value)
      ? unescape(value.slice(1, -1))
      : unescape(value),
  );
  if (/^"(?:[^"\\]|\\[\s\S])*"$/u.test(value))
    remember(unescape(value.slice(1, -1)));
  if (/^"(?:[^"]|"")*"$|^'(?:[^']|'')*'$|^\{(?:[^}]|\}\})*\}$/u.test(value)) {
    const quote = value.startsWith('{') ? '}' : value[0];
    remember(value.slice(1, -1).replaceAll(quote + quote, quote));
  }
}
