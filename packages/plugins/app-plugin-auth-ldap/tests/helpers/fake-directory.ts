import {
  DirectoryRefusedError,
  DirectoryUnavailableError,
  type DirectoryProbe,
  type DirectoryUser,
  type LdapDirectoryAccess,
  type LdapSettings,
} from '../../server/index.js';

export interface FakeEntry extends DirectoryUser {
  readonly password: string;
  readonly disabled?: boolean;
}

/**
 * An in-memory directory standing in for an LDAP server in tests that are about the application side of sign-in.
 * It answers the way `LdapDirectory` does: refusals for the person, unavailability for the administrator.
 */
export class FakeDirectory {
  public readonly entries: Map<string, FakeEntry> = new Map();
  public down = false;
  /** The settings each call was made with, newest last. */
  public readonly calls: LdapSettings[] = [];

  public add(entry: FakeEntry): this {
    this.entries.set(entry.username.toLowerCase(), entry);
    return this;
  }

  public update(username: string, change: Partial<FakeEntry>): void {
    const entry = this.entries.get(username.toLowerCase());
    if (!entry) throw new Error(`No fake entry ${username}.`);
    this.entries.set(username.toLowerCase(), { ...entry, ...change });
  }

  public factory = (settings: LdapSettings): LdapDirectoryAccess => ({
    authenticate: async (username, password) => {
      this.calls.push(settings);
      if (this.down)
        throw new DirectoryUnavailableError(
          'connect',
          'The server refused the connection.',
        );
      if (!password) throw new DirectoryRefusedError('empty-password');
      const entry = this.entries.get(username.trim().toLowerCase());
      if (!entry) throw new DirectoryRefusedError('not-found');
      if (entry.disabled) throw new DirectoryRefusedError('disabled');
      if (entry.password !== password)
        throw new DirectoryRefusedError('invalid-credentials');
      const { password: _password, disabled: _disabled, ...user } = entry;
      return user;
    },
    probe: async (): Promise<DirectoryProbe> => {
      this.calls.push(settings);
      return this.down
        ? {
            ok: false,
            stages: [
              {
                stage: 'connect',
                status: 'failed',
                message: 'The server refused the connection.',
              },
            ],
          }
        : {
            ok: true,
            url: settings.urls[0],
            stages: [{ stage: 'connect', status: 'ok', message: 'Connected.' }],
          };
    },
  });
}
