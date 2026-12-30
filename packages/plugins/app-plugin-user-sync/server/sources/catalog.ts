/** What the configuration says about sources, and which directory each of them points at. */
import { createHash } from 'node:crypto';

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
  /** Accounts are bound under it when people sign in; otherwise it only keeps placeholder emails apart. */
  readonly providerId: string;
  readonly policy: Required<UserSyncAccountPolicy>;
}

export class SourceCatalog {
  public constructor(
    private readonly config: AppConfigAccessor,
    private readonly types: UserSyncSourceTypeRegistry,
    private readonly authenticatorTypes: () =>
      Pick<AuthenticatorTypeRegistry, 'get'> | undefined,
  ) {}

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
      providerId:
        authenticator && entry.authenticator
          ? (this.authenticatorTypes()
              ?.get(authenticator.type)
              ?.providerId?.(authenticator, entry.authenticator) ??
            entry.authenticator)
          : id,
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

  /** `settingsOf` a source as it is configured now, or `undefined` while that cannot be told. */
  public settingsOf(id: string): string | undefined {
    const entry = this.configured().get(id);
    try {
      return entry && settingsOf(this.open(id, entry));
    } catch {
      return undefined;
    }
  }
}

/**
 * What a draft of the source depends on: which directory it is and all of how it is reached, as a source may use
 * settings that are on no form. It holds secrets: keep `fingerprintOf` it instead, and never log it.
 */
export const settingsOf = ({
  identity,
  providerId,
  connection,
}: OpenSource): string =>
  // The same text for the same values, in whatever order their keys are.
  JSON.stringify([identity.key, providerId, connection], (_, part: unknown) =>
    isGroup(part)
      ? Object.fromEntries(
          Object.keys(part)
            .sort()
            .map((key) => [key, part[key]]),
        )
      : part,
  );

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
  const digest = (value: unknown): string =>
    createHash('sha256')
      .update(JSON.stringify(value) ?? '')
      .digest('hex');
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
