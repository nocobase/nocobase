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
    if (query === undefined) return password ? REDACTED : value;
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
const SPACE_PROPERTY =
  /(\s*([\w.-]+)\s*=\s*)('(?:[^'\\]|\\[\s\S])*'|(?:[^\s'\\]|\\[\s\S])*)(?=\s|$)/uy;

function redactAssignments(
  value: string,
  remember: (value: string) => void,
): string {
  if (!value.includes('=')) return value;
  const patterns = value.includes(';')
    ? [SEMICOLON_PROPERTY, SPACE_PROPERTY]
    : [SPACE_PROPERTY, SEMICOLON_PROPERTY];
  for (const pattern of patterns) {
    const semicolon = pattern === SEMICOLON_PROPERTY;
    const replacements: { start: number; secret: string }[] = [];
    let rest = 0;
    while (rest < value.length) {
      pattern.lastIndex = rest;
      const match = pattern.exec(value);
      if (!match) break;
      const [assignment, prefix, key, raw] = match;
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
    let result = '';
    let end = 0;
    for (const { start, secret } of replacements) {
      remember(secret);
      if (!semicolon) {
        const content = secret.startsWith("'") ? secret.slice(1, -1) : secret;
        remember(content.replace(/\\([\s\S])/gu, '$1'));
      } else if (/^["'{]/u.test(secret)) {
        const quote = secret.startsWith('{') ? '}' : secret[0];
        remember(secret.slice(1, -1).replaceAll(quote + quote, quote));
      }
      result += value.slice(end, start) + REDACTED;
      end = start + secret.length;
    }
    return result + value.slice(end);
  }
  return value;
}
