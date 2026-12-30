import {
  DirectoryRefusedError,
  DirectoryUnavailableError,
  type DirectoryContents,
  type DirectoryProbe,
  type DirectoryReadOptions,
  type DirectoryUser,
  type LdapDirectoryAccess,
  type LdapDirectoryFactory,
  type LdapSettings,
} from '../../server/index.js';

export interface FakeEntry extends Omit<DirectoryUser, 'login' | 'username'> {
  /** The name a person types; the directory's username attribute unless `directoryUsername` says otherwise. */
  readonly username: string;
  /** What the username attribute holds, or `null` when the entry has none. */
  readonly directoryUsername?: string | null;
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
  /** A real directory every sign-in goes to instead of the entries, such as `LdapDirectory` on a scripted client. */
  public delegate?: LdapDirectoryFactory;
  /** An error every sign-in throws instead of answering, such as a raw transport error. */
  public failWith?: Error;
  /** What reading the whole directory returns, and what it was asked for. */
  public contents: DirectoryContents = { units: [], users: [], references: [] };
  public readonly reads: DirectoryReadOptions[] = [];
  /** The settings each call was made with, newest last. */
  public readonly calls: LdapSettings[] = [];
  private gate?: { size: number; waiting: (() => void)[] };

  public add(entry: FakeEntry): this {
    this.entries.set(entry.username.toLowerCase(), entry);
    return this;
  }

  public update(username: string, change: Partial<FakeEntry>): void {
    const entry = this.entries.get(username.toLowerCase());
    if (!entry) throw new Error(`No fake entry ${username}.`);
    this.entries.set(username.toLowerCase(), { ...entry, ...change });
  }

  /** Holds the next `size` sign-ins until all of them have reached the directory, then answers them together. */
  public holdTogether(size: number): void {
    this.gate = { size, waiting: [] };
  }

  private async passGate(): Promise<void> {
    const gate = this.gate;
    if (!gate) return;
    await new Promise<void>((resolve) => {
      gate.waiting.push(resolve);
      if (gate.waiting.length === gate.size) {
        this.gate = undefined;
        for (const release of gate.waiting) release();
      }
    });
  }

  public factory: LdapDirectoryFactory = (
    settings: LdapSettings,
    certificateAuthority,
  ): LdapDirectoryAccess =>
    this.delegate
      ? this.delegate(settings, certificateAuthority)
      : this.fake(settings);

  private fake = (settings: LdapSettings): LdapDirectoryAccess => ({
    authenticate: async (username, password) => {
      this.calls.push(settings);
      if (this.down)
        throw new DirectoryUnavailableError('connect', 'CONNECTION_REFUSED');
      if (this.failWith) throw this.failWith;
      if (!password) throw new DirectoryRefusedError('empty-password');
      const entry = this.entries.get(username.trim().toLowerCase());
      if (!entry) throw new DirectoryRefusedError('not-found');
      if (entry.disabled) throw new DirectoryRefusedError('disabled');
      if (entry.password !== password)
        throw new DirectoryRefusedError('invalid-credentials');
      await this.passGate();
      const {
        password: _password,
        disabled: _disabled,
        directoryUsername,
        username: name,
        ...user
      } = entry;
      const returned =
        directoryUsername === null ? undefined : (directoryUsername ?? name);
      return {
        ...user,
        login: username.trim(),
        ...(returned ? { username: returned } : {}),
      };
    },
    readAll: async (options) => {
      this.calls.push(settings);
      this.reads.push(options);
      if (this.down)
        throw new DirectoryUnavailableError('connect', 'CONNECTION_REFUSED');
      if (this.failWith) throw this.failWith;
      return {
        ...this.contents,
        units: options.units ? this.contents.units : [],
        users: options.userFilter ? this.contents.users : [],
      };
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
                code: 'CONNECTION_REFUSED',
                params: {},
                message: 'The server refused the connection.',
              },
            ],
          }
        : {
            ok: true,
            url: settings.urls[0],
            stages: [
              {
                stage: 'connect',
                status: 'ok',
                code: 'CONNECTED',
                params: { url: settings.urls[0] ?? '' },
                message: `Connected to ${settings.urls[0]}.`,
              },
              {
                stage: 'search',
                status: 'ok',
                code: 'USER_FOUND',
                params: { dn: 'CN=Secret Person,OU=Staff,DC=example,DC=test' },
                message: 'Found CN=Secret Person,OU=Staff,DC=example,DC=test.',
              },
            ],
          };
    },
  });
}
