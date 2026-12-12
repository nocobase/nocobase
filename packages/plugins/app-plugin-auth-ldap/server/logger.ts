/**
 * The part of the application logger LDAP sign-in writes to. It is never given a password, a raw exception message or
 * a server's diagnostic text: only codes, identifiers and the bounded values `logText()` makes, among them the typed
 * user name, which may be an email-shaped user principal name.
 */
export interface LdapLogger {
  info(details: Record<string, unknown>, message: string): void;
  warn(details: Record<string, unknown>, message: string): void;
  error(details: Record<string, unknown>, message: string): void;
}

export const silentLogger: LdapLogger = {
  info: () => undefined,
  warn: () => undefined,
  error: () => undefined,
};

/** Control characters, including the line and paragraph separators, which could forge log lines. */
const isControl = (code: number): boolean =>
  code < 0x20 ||
  (code >= 0x7f && code <= 0x9f) ||
  code === 0x2028 ||
  code === 0x2029;

/** The longest identity value a log line holds. */
export const MAX_LOGGED_LENGTH = 128;

/**
 * A value someone typed or a directory returned, made safe for a log line: control characters replaced, and cut to
 * `MAX_LOGGED_LENGTH` characters with a marker, so a crafted name can neither forge log lines nor flood them.
 */
export function logText(value: string | undefined): string | undefined {
  if (value === undefined) return undefined;
  const clean = [...value]
    .map((character) => (isControl(character.charCodeAt(0)) ? '?' : character))
    .join('');
  return clean.length > MAX_LOGGED_LENGTH
    ? `${clean.slice(0, MAX_LOGGED_LENGTH)}…`
    : clean;
}
