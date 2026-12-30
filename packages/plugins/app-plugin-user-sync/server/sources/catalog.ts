/** What the configuration says about sources, and which directory each of them points at. */
import { createHash } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';

import type {
  AuthenticatorEntry,
  AuthenticatorTypeRegistry,
} from '@nocobase/app-plugin-authentication/server';
import type { AppConfigAccessor } from '@nocobase/app-server/config';

import type { ConnectionMode } from '../../shared/contracts.js';
import {
  isEmpty,
  isGroup,
  valueAt,
  withValue,
  type Values,
} from '../../shared/values.js';
import { SOURCES_PATH, type SourceEntry } from '../config.js';
import {
  UserSyncSourceError,
  type UserSyncAccountPolicy,
  type UserSyncSourceType,
  type UserSyncSourceTypeRegistry,
} from '../source-types.js';
import { readsDiffer, readsOf, type SettingReads } from './reads.js';

export const AUTHENTICATORS = 'auth.authenticators';

/** The directory a source points at. Everything known about its people is only true for that directory. */
export interface SourceIdentity {
  readonly mode: ConnectionMode;
  readonly authenticator: string | null;
  /** The settings that decide the external ID, by path. */
  readonly values: Values;
  /** A hash of the above, kept with every record so that it is found to be stale by itself. */
  readonly key: string;
}

/** A source ready to be read. */
export interface OpenSource {
  readonly type: UserSyncSourceType;
  readonly connection: Values;
  readonly options: Values;
  readonly identity: SourceIdentity;
  /** See `settingsOf`. */
  readonly settings: string;
  readonly authenticatorReads: SettingReads | undefined;
  /** Accounts are bound under it when people sign in; otherwise it only keeps placeholder emails apart. */
  readonly providerId: string;
  readonly policy: Required<UserSyncAccountPolicy>;
}

export class SourceCatalog {
  public constructor(
    private readonly config: Pick<AppConfigAccessor, 'get'>,
    private readonly types: UserSyncSourceTypeRegistry,
    private readonly authenticatorTypes: () =>
      Pick<AuthenticatorTypeRegistry, 'get'> | undefined,
  ) {}

  /** The same catalog, with other values in one section of the configuration. */
  public withSection(section: string, values: unknown): SourceCatalog {
    return new SourceCatalog(
      {
        get: <T>(key: string) =>
          (key.startsWith(`${section}.`)
            ? valueAt(values, key.slice(section.length + 1))
            : this.config.get(key)) as T | undefined,
      },
      this.types,
      this.authenticatorTypes,
    );
  }

  public hasType({ sourceType }: Pick<SourceEntry, 'sourceType'>): boolean {
    return this.types.get(sourceType) !== undefined;
  }

  public configured(): ReadonlyMap<string, SourceEntry> {
    return new Map(
      Object.entries(
        this.config.get<Record<string, SourceEntry | undefined>>(
          SOURCES_PATH,
        ) ?? {},
      ).flatMap(([id, entry]) =>
        entry?.name && entry.sourceType ? [[id, entry] as const] : [],
      ),
    );
  }

  public authenticators(): readonly (readonly [string, AuthenticatorEntry])[] {
    return Object.entries(
      this.config.get<Record<string, AuthenticatorEntry | undefined>>(
        AUTHENTICATORS,
      ) ?? {},
    ).flatMap(([name, entry]) => (entry ? [[name, entry] as const] : []));
  }

  /** The authenticator a source uses, unless it is gone or was replaced by one of another type. */
  public linkedAuthenticator(
    entry: Pick<SourceEntry, 'authenticator' | 'sourceType'>,
  ): AuthenticatorEntry | undefined {
    const found = this.authenticators().find(
      ([name]) => name === entry.authenticator,
    )?.[1];
    return found &&
      found.type === this.types.get(entry.sourceType)?.authenticator?.type
      ? found
      : undefined;
  }

  /** How to reach a source. Throws `UserSyncSourceError` when its settings cannot be used. */
  private connect(entry: SourceEntry): {
    readonly type: UserSyncSourceType;
    readonly authenticator: AuthenticatorEntry | undefined;
    readonly connection: Values;
  } {
    const type = this.types.get(entry.sourceType);
    if (!type) throw new UserSyncSourceError('CONFIG_INVALID');
    if (entry.connectionMode !== 'authenticator')
      return {
        type,
        authenticator: undefined,
        connection: entry.connection ?? {},
      };
    const authenticator = this.linkedAuthenticator(entry);
    if (!authenticator || !type.authenticator)
      throw new UserSyncSourceError('CONFIG_INVALID');
    return {
      type,
      authenticator,
      connection: type.authenticator.toConnection(authenticator),
    };
  }

  /** Everything needed to read a source. Throws `UserSyncSourceError` when its settings cannot be used. */
  public open(id: string, entry: SourceEntry): OpenSource {
    const { type, authenticator, connection } = this.connect(entry);
    const policy =
      authenticator && type.authenticator?.accountPolicy?.(authenticator);
    const defaults = type.defaultOptions?.(connection) ?? {};
    let options: Values = {};
    for (const { path } of type.optionFields) {
      const own = valueAt(entry.options, path);
      const value = isEmpty(own) ? valueAt(defaults, path) : own;
      if (!isEmpty(value)) options = withValue(options, path, value);
    }
    return {
      type,
      connection,
      options,
      identity: identityOf(type, entry, connection),
      settings: this.settingsFrom(id, entry, type, authenticator, connection),
      authenticatorReads: this.authenticatorReads(
        id,
        entry,
        type,
        authenticator,
      ),
      providerId: this.providerId(id, entry, authenticator),
      policy: {
        updateName: policy?.updateName ?? true,
        updateEmail: policy?.updateEmail ?? false,
        permissionSets: policy?.permissionSets ?? [],
      },
    };
  }

  /** Which directory a source points at now, or `undefined` while that cannot be told. */
  public identityKey(entry: SourceEntry): string | undefined {
    try {
      const { type, connection } = this.connect(entry);
      return identityOf(type, entry, connection).key;
    } catch {
      return undefined;
    }
  }

  /**
   * What a draft of the source depends on now, or `undefined` while that cannot be told. When any of it changes, the
   * draft is over. It holds secrets: keep `fingerprintOf` it instead, and never log it.
   */
  public settingsOf(entry: SourceEntry, id: string): string | undefined {
    try {
      const { type, authenticator, connection } = this.connect(entry);
      return this.settingsFrom(id, entry, type, authenticator, connection);
    } catch {
      return undefined;
    }
  }

  /**
   * Whether the plugins behind a source are there to tell what its settings mean. They register while booting, which
   * the `config` commands never do, and a plugin can be off.
   */
  public understands(entry: SourceEntry): boolean {
    if (!this.hasType(entry)) return false;
    const authenticator =
      entry.connectionMode === 'authenticator'
        ? this.linkedAuthenticator(entry)
        : undefined;
    return (
      !authenticator ||
      this.authenticatorTypes()?.get(authenticator.type) !== undefined
    );
  }

  /**
   * Whether the settings of a source moved on, for a process that does not understand it. `reads` is what the source
   * type looked at when the draft started; without it, every setting of the authenticator counts but its name and
   * whether people may sign in with it.
   */
  public movedOn(
    entry: SourceEntry,
    next: { readonly catalog: SourceCatalog; readonly entry: SourceEntry },
    reads?: SettingReads,
  ): boolean {
    const before = this.rawSettingsOf(entry);
    const after = next.catalog.rawSettingsOf(next.entry);
    return (
      !isDeepStrictEqual(before.source, after.source) ||
      (reads
        ? readsDiffer(reads, before.authenticator, after.authenticator)
        : !isDeepStrictEqual(before.authenticator, after.authenticator))
    );
  }

  /** Only ever compared in memory, as it holds secrets. */
  private rawSettingsOf(entry: SourceEntry): {
    readonly source: Values;
    readonly authenticator: Values;
  } {
    const { sourceType, connectionMode, connection, connectionVersion } = entry;
    const linked = connectionMode === 'authenticator';
    const name = linked ? entry.authenticator : undefined;
    const found = this.authenticators().find(([other]) => other === name)?.[1];
    const {
      type,
      label: _label,
      enabled: _enabled,
      ...authenticator
    }: Partial<AuthenticatorEntry> = found ?? {};
    return {
      source: {
        sourceType,
        connectionMode,
        connectionVersion,
        connection: linked ? undefined : connection,
        name,
        type,
      },
      authenticator,
    };
  }

  private settingsFrom(
    id: string,
    entry: SourceEntry,
    type: UserSyncSourceType,
    authenticator: AuthenticatorEntry | undefined,
    connection: Values,
  ): string {
    return textOf([
      identityOf(type, entry, connection).key,
      entry.connectionVersion ?? null,
      this.providerId(id, entry, authenticator),
      // All of it, as a source may use settings that are on no form.
      connection,
    ]);
  }

  /** Which settings of its authenticator a source depends on, found out by watching them being used. */
  private authenticatorReads(
    id: string,
    entry: SourceEntry,
    type: UserSyncSourceType,
    authenticator: AuthenticatorEntry | undefined,
  ): SettingReads | undefined {
    const support = type.authenticator;
    if (!authenticator || !support) return undefined;
    try {
      return readsOf(authenticator, (settings) =>
        // Written out as text, so that whatever the connection contains counts as read.
        this.settingsFrom(
          id,
          entry,
          type,
          settings as AuthenticatorEntry,
          support.toConnection(settings),
        ),
      );
    } catch {
      return undefined;
    }
  }

  private providerId(
    id: string,
    { authenticator: name }: SourceEntry,
    authenticator: AuthenticatorEntry | undefined,
  ): string {
    if (!authenticator || !name) return id;
    return (
      this.authenticatorTypes()
        ?.get(authenticator.type)
        ?.providerId?.(authenticator, name) ?? name
    );
  }
}

/** The same text for the same values, in whatever order their keys are. */
const textOf = (value: unknown): string =>
  JSON.stringify(value, (_, part: unknown) =>
    isGroup(part)
      ? Object.fromEntries(
          Object.keys(part)
            .sort()
            .map((key) => [key, part[key]]),
        )
      : part,
  );

const digest = (value: unknown): string =>
  createHash('sha256')
    .update(JSON.stringify(value) ?? '')
    .digest('hex');

export function authenticatorLabel(
  name: string,
  entry: AuthenticatorEntry,
): string {
  return typeof entry.label === 'string' && entry.label.trim()
    ? entry.label.trim()
    : name;
}

function identityOf(
  type: UserSyncSourceType,
  entry: SourceEntry,
  connection: Values,
): SourceIdentity {
  const secrets = new Set(
    type.connectionFields?.filter(({ secret }) => secret).map((f) => f.path),
  );
  const values = Object.fromEntries(
    (type.identityFields ?? []).map((path) => {
      const value = valueAt(connection, path) ?? null;
      return [path, secrets.has(path) ? digest(value) : value];
    }),
  );
  const mode = entry.connectionMode;
  const authenticator =
    mode === 'authenticator' ? (entry.authenticator ?? null) : null;
  return {
    mode,
    authenticator,
    values,
    key: digest([type.type, mode, authenticator, Object.entries(values)]),
  };
}
