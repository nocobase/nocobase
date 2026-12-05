/** The part of the application logger LDAP sign-in writes to. Never given a password. */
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
