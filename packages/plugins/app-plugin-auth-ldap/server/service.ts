import { AsyncLocalStorage } from 'node:async_hooks';
import { statSync } from 'node:fs';
import path from 'node:path';

import type { AuthTransaction } from '@nocobase/app-plugin-authentication/server';
import type { AppAuthorization } from '@nocobase/app-plugin-authorization/server';
import { APIError } from 'better-auth/api';

import type {
  LdapConnectionTestResult,
  LdapSettingsView,
} from '../shared/types.js';
import {
  countLdapPlugins,
  LDAP_PLUGIN_ID,
  ldapConfigIssues,
  ldapPluginService,
  readCertificateAuthority,
  readClientCertificate,
  resolveLdapSettings,
  type LdapClientCertificate,
  type LdapConfig,
  type LdapConfigContext,
  type LdapConfigIssue,
  ldapConfigIssue,
  type LdapSettings,
} from './config.js';
import {
  directoryMessage,
  LdapDirectory,
  type DirectoryContents,
  type DirectoryProbe,
  type DirectoryProbeStage,
  type DirectoryReadOptions,
  type DirectoryUser,
} from './directory/client.js';
import { dnKey, leadingRdnValue } from './directory/dn.js';
import { displayLdapUrl } from './directory/url.js';
import { silentLogger, type LdapLogger } from './logger.js';
import {
  ldapError,
  type LdapSignInDecision,
  type LdapUserHooks,
  type LocalUser,
} from './users.js';

/** Told before anything is written for a sign-in; a throw refuses it and leaves the database as it was. */
export type LdapBeforeSignInListener = (
  decision: LdapSignInDecision,
) => void | Promise<void>;

/** What a completed LDAP sign-in tells the application. */
export interface LdapSignInEvent {
  readonly providerId: string;
  readonly user: LocalUser;
  readonly created: boolean;
  readonly linked: boolean;
  readonly directoryUser: DirectoryUser;
}

/** Told after an LDAP sign-in created its session. It cannot refuse the sign-in; a throw is logged. */
export type LdapSignInListener = (
  event: LdapSignInEvent,
) => void | Promise<void>;

/** The directory operations the service uses; the real `LdapDirectory` unless a test substitutes one. */
export interface LdapDirectoryAccess {
  authenticate(username: string, password: string): Promise<DirectoryUser>;
  probe(username?: string): Promise<DirectoryProbe>;
  /** Reads the users and organizational units, for a user synchronization source. */
  readAll(options: DirectoryReadOptions): Promise<DirectoryContents>;
}

/**
 * @internal How the provider builds the service; not part of the plugin's public API. Other code reaches the service
 * through `authLdapServiceToken`.
 */
export interface AuthLdapServiceOptions {
  /** The `ldap` configuration section, read each time it is needed so a reloaded configuration applies. */
  readonly config: () => LdapConfig | undefined;
  /** The Better Auth plugins the application configures in `auth.plugins`; an omitted list is none. */
  readonly authPlugins?: () => readonly unknown[] | undefined;
  /** The account provider ids other sign-in methods use, with the method (`otherProviderIds()`). */
  readonly providerIdsInUse?: () => ReadonlyMap<string, string>;
  /** Whether the authentication service really serves the `ldap()` endpoint, read from its effective plugins. */
  readonly endpointServed?: () => boolean;
  /** The application's authorization, when the authorization plugin is installed. */
  readonly authorization?: () => AppAuthorization | undefined;
  readonly logger?: LdapLogger;
  readonly directory?: (
    settings: LdapSettings,
    certificateAuthority: () => string | undefined,
    clientCertificate?: () => LdapClientCertificate | undefined,
  ) => LdapDirectoryAccess;
  /**
   * How sign-in reads and writes users: in a new database transaction, with the authentication plugin's operations on
   * it (`Auth.withTransaction()`). Without it, sign-ins are refused.
   */
  readonly writes?: {
    transaction<T>(work: (auth: AuthTransaction) => Promise<T>): Promise<T>;
  };
  /** Connection tests one person may run per minute. */
  readonly connectionTestsPerMinute?: number;
  /**
   * Counts an event under `key` in a window of `windowMs` milliseconds that starts with its first event, and returns
   * the count so far. The provider counts in the application's caching service, so instances sharing its store share
   * the limit; without it the count is this process's own.
   */
  readonly countConnectionTest?: (
    key: string,
    windowMs: number,
  ) => Promise<number>;
}

/** A permission set mapping that names a group by name and matches more than one of the user's groups. */
export class AmbiguousGroupMappingError extends Error {
  public constructor(public readonly group: string) {
    super('A group mapping by name matches more than one group.');
    this.name = 'AmbiguousGroupMappingError';
  }
}

/** Too many connection tests by one person; retry after `retryAfter` seconds. */
export class ConnectionTestLimitError extends Error {
  public constructor(public readonly retryAfter: number) {
    super('Too many connection tests. Try again later.');
    this.name = 'ConnectionTestLimitError';
  }
}

interface PendingCreation {
  readonly directoryUser: DirectoryUser;
  readonly settings: LdapSettings;
  /** The permission sets the user's groups give, as the sign-in worked them out. */
  readonly permissionSets: readonly string[];
}

/**
 * LDAP sign-in as other server code sees it: the effective settings, the connection test, and the two sign-in
 * events: `onBeforeSignIn()`, which may refuse a sign-in before anything is written, and `onSignIn()`, which reports
 * a completed one.
 */
export class AuthLdapService {
  public readonly logger: LdapLogger;
  private readonly beforeListeners = new Set<LdapBeforeSignInListener>();
  private readonly listeners = new Set<LdapSignInListener>();
  private readonly creations = new AsyncLocalStorage<PendingCreation>();
  private readonly tests = new Map<
    string,
    { count: number; readonly resetAt: number }
  >();
  private checking = false;
  private certificate?: {
    readonly source: string;
    readonly revision: string;
    readonly pem: string;
  };
  private client?: {
    readonly source: string;
    readonly revision: string;
    readonly certificate: LdapClientCertificate;
  };
  private readonly directoryFor: (
    settings: LdapSettings,
    certificateAuthority: () => string | undefined,
    clientCertificate: () => LdapClientCertificate | undefined,
  ) => LdapDirectoryAccess;

  /** @internal The provider creates the service; resolve it with `authLdapServiceToken`. */
  public constructor(private readonly options: AuthLdapServiceOptions) {
    this.logger = options.logger ?? silentLogger;
    this.directoryFor =
      options.directory ??
      ((settings, certificateAuthority, clientCertificate) =>
        new LdapDirectory(settings, {
          certificateAuthority,
          clientCertificate,
        }));
  }

  public settings(): LdapSettings {
    return resolveLdapSettings(this.options.config() ?? {});
  }

  /**
   * Whether the sign-in endpoint is served: the authentication service's effective plugin with the id `ldap` is one
   * `ldap()` made, and `auth.plugins` holds no other plugin with that id.
   */
  public endpointInstalled(): boolean {
    const count = countLdapPlugins(this.options.authPlugins?.() ?? []);
    return (
      count.withId === 1 &&
      count.installed === 1 &&
      (this.options.endpointServed?.() ?? true)
    );
  }

  /**
   * The checks only the running application can make, for the `ldap` section `config`: every plugin with the id `ldap`
   * in `auth.plugins` is an `ldap(runtime)` made for this application, the authorization plugin is there when
   * permission sets are configured, and an enabled section has its endpoint served. The application does not start on
   * an error here, and once it has started, `validateLdapConfig()` refuses a reload on one.
   */
  public applicationIssues(config: LdapConfig): LdapConfigIssue[] {
    if (!this.checking) return [];
    const issues = ldapConfigIssues(config, {
      authorizationAvailable: Boolean(this.options.authorization?.()),
    }).filter((issue) => issue.code === 'AUTHORIZATION_MISSING');
    // Every one, not only the first: an ldap() made for another application, or without a runtime, would serve
    // sign-ins with another application's service.
    const foreign = (this.options.authPlugins?.() ?? []).some(
      (plugin) =>
        typeof plugin === 'object' &&
        plugin !== null &&
        Reflect.get(plugin, 'id') === LDAP_PLUGIN_ID &&
        ldapPluginService(plugin) !== this,
    );
    if (foreign)
      issues.push(ldapConfigIssue('error', 'enabled', 'ENDPOINT_FOREIGN'));
    else if (config.enabled === true && !this.endpointInstalled())
      issues.push(ldapConfigIssue('error', 'enabled', 'ENDPOINT_NOT_SERVED'));
    return issues;
  }

  /**
   * Turns on `applicationIssues()` once the application can answer them; the provider calls it while it boots. Until
   * then a validation of the configuration leaves them out, and startup runs them itself.
   */
  public startChecking(): void {
    this.checking = true;
  }

  /** What validation knows about the application: the installed endpoint and whether permission sets can be assigned. */
  public configContext(): LdapConfigContext {
    return {
      authPlugins: this.options.authPlugins?.() ?? [],
      authorizationAvailable: Boolean(this.options.authorization?.()),
      ...(this.options.providerIdsInUse
        ? { providerIdsInUse: this.options.providerIdsInUse() }
        : {}),
    };
  }

  /** Drops what was cached for the previous configuration, such as the CA certificates read from a file. */
  public configurationChanged(): void {
    this.certificate = undefined;
    this.client = undefined;
  }

  /** The settings without the bind password, with sanitized server URLs and the configuration problems to fix. */
  public async view(): Promise<LdapSettingsView> {
    const config = this.options.config() ?? {};
    const settings = resolveLdapSettings(config);
    const permissionSets = await this.describePermissionSets(settings);
    return {
      permissionSets,
      enabled: settings.enabled,
      endpointInstalled: this.endpointInstalled(),
      label: settings.label ?? null,
      labels: settings.labels ?? null,
      directoryType: settings.directoryType,
      providerId: settings.providerId,
      urls: settings.urls.map(displayLdapUrl),
      startTls: settings.startTls,
      allowInsecureTransport: settings.allowInsecureTransport,
      tls: {
        caConfigured: Boolean(settings.tls.ca),
        clientCertificateConfigured: Boolean(
          settings.tls.cert && settings.tls.key,
        ),
        rejectUnauthorized: settings.tls.rejectUnauthorized,
        serverName: settings.tls.serverName ?? null,
      },
      connectTimeout: settings.connectTimeout,
      timeout: settings.timeout,
      deadline: settings.deadline,
      bindDn: settings.bindDn ?? null,
      bindPasswordConfigured: Boolean(settings.bindPassword),
      userSearch: { ...settings.userSearch },
      userDnTemplate: settings.userDnTemplate ?? null,
      attributes: {
        ...settings.attributes,
        phone: settings.attributes.phone ?? null,
      },
      users: {
        autoCreate: settings.users.autoCreate,
        linkExistingBy: [...settings.users.linkExistingBy],
        syncName: settings.users.syncName,
        syncEmail: settings.users.syncEmail,
        defaultPermissionSets: [...settings.users.defaultPermissionSets],
      },
      groups: {
        mode: settings.groups.mode,
        attribute: settings.groups.attribute,
        nested: settings.groups.nested,
        searchBase: settings.groups.searchBase ?? null,
        searchFilter: settings.groups.searchFilter,
        matchByName: settings.groups.matchByName,
        mappings: settings.groups.mappings.map((mapping) => ({
          group: mapping.group,
          permissionSets: [...mapping.permissionSets],
        })),
      },
      issues: [
        ...ldapConfigIssues(config, this.configContext()),
        ...missingPermissionSetIssues(settings, permissionSets),
      ].map(({ level, path, code, params, message }) => ({
        level,
        path,
        code,
        params: { ...params },
        message,
      })),
    };
  }

  /**
   * Internal to the plugin's connection-test route, which awaits it.
   *
   * Counts a connection test by `actor`, refusing more than the allowed number in a minute that starts with their first
   * test: each test binds the service account and searches the directory.
   *
   * @internal
   */
  public async admitConnectionTest(actor: string): Promise<void> {
    const limit = this.options.connectionTestsPerMinute ?? 6;
    const count = await (this.options.countConnectionTest ?? this.countHere)(
      actor,
      60_000,
    );
    // The window's start is not known here; a minute from now is when it has surely passed.
    if (count > limit) throw new ConnectionTestLimitError(60);
  }

  /** The count of `admitConnectionTest()` without a shared one: in this process only. */
  private readonly countHere = (
    key: string,
    windowMs: number,
  ): Promise<number> => {
    const now = Date.now();
    if (this.tests.size > 1000)
      for (const [entry, { resetAt }] of this.tests)
        if (resetAt <= now) this.tests.delete(entry);
    const current = this.tests.get(key);
    if (current && current.resetAt > now) {
      current.count += 1;
      return Promise.resolve(current.count);
    }
    this.tests.set(key, { count: 1, resetAt: now + windowMs });
    return Promise.resolve(1);
  };

  /** Checks the connection, TLS, the service account and the search base, and finds `username` when given one. */
  public async testConnection(
    username?: string,
  ): Promise<LdapConnectionTestResult> {
    const config = this.options.config() ?? {};
    const { authorizationAvailable, providerIdsInUse } = this.configContext();
    const errors = ldapConfigIssues(
      { ...config, enabled: true },
      {
        authorizationAvailable,
        ...(providerIdsInUse ? { providerIdsInUse } : {}),
      },
    ).filter((issue) => issue.level === 'error');
    if (errors.length)
      return {
        ok: false,
        url: null,
        stages: errors.map(({ path, code, params, message }) => ({
          stage: 'config' as const,
          status: 'failed' as const,
          code,
          params: { ...params, path },
          message: `ldap.${path} ${message}`,
        })),
        groups: null,
      };
    return this.testSettings(
      resolveLdapSettings({ ...config, enabled: true }),
      username,
    );
  }

  /** @internal The directory of settings that hold no configuration problem. */
  public directory(settings: LdapSettings): LdapDirectoryAccess {
    return this.directoryFor(
      settings,
      () => this.certificateAuthority(settings),
      () => this.clientCertificate(settings),
    );
  }

  /** `testConnection()` for settings that hold no configuration problem, such as those of an authenticator. */
  public async testSettings(
    settings: LdapSettings,
    username?: string,
  ): Promise<LdapConnectionTestResult> {
    const probe = await this.directory(settings).probe(username);
    const missing = missingPermissionSetIssues(
      settings,
      await this.describePermissionSets(settings),
    );
    let groups: LdapConnectionTestResult['groups'] = null;
    // The whole membership, as sign-in sees it: a mapping by name that matches two of the user's groups refuses them.
    const mappingIssues: DirectoryProbeStage[] = [];
    if (probe.groups) {
      try {
        groupPermissionSets(
          settings.groups.mappings,
          probe.groups,
          settings.groups.matchByName,
        );
      } catch (error) {
        if (!(error instanceof AmbiguousGroupMappingError)) throw error;
        const params = { group: error.group };
        mappingIssues.push({
          stage: 'groups',
          status: 'failed',
          code: 'GROUPS_MAPPING_AMBIGUOUS',
          params,
          message: directoryMessage('GROUPS_MAPPING_AMBIGUOUS', params),
        });
      }
      // What each group gives on its own; one group cannot be ambiguous.
      groups = probe.groups.map((dn) => ({
        dn,
        permissionSets: groupPermissionSets(
          settings.groups.mappings,
          [dn],
          settings.groups.matchByName,
        ),
      }));
    }
    return {
      ok: probe.ok && missing.length === 0 && mappingIssues.length === 0,
      url: probe.url ?? null,
      stages: [
        ...[...probe.stages, ...mappingIssues].map((stage) => ({
          ...stage,
          params: { ...stage.params },
        })),
        ...missing.map(({ path, code, params, message }) => ({
          stage: 'config' as const,
          status: 'failed' as const,
          code,
          params: { ...params, path },
          message: `ldap.${path} ${message}`,
        })),
      ],
      groups,
    };
  }

  public authenticate(
    settings: LdapSettings,
    username: string,
    password: string,
  ): Promise<DirectoryUser> {
    return this.directory(settings).authenticate(username, password);
  }

  /**
   * Adds a check that runs before an LDAP sign-in writes anything: after the directory accepted the password and the
   * local user is known, before linking, creating, permission sets or the profile. A throw refuses the sign-in with
   * `403 LDAP_SIGN_IN_REFUSED`. Returns a function that removes the check.
   */
  public onBeforeSignIn(listener: LdapBeforeSignInListener): () => void {
    this.beforeListeners.add(listener);
    return () => {
      this.beforeListeners.delete(listener);
    };
  }

  /**
   * Adds a listener told about every completed LDAP sign-in, after its session exists, with the user, whether this
   * sign-in created or linked it, and the directory user with their groups. It cannot refuse the sign-in (use
   * `onBeforeSignIn()`); a throw is logged. Returns a function that removes the listener.
   */
  public onSignIn(listener: LdapSignInListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  /** Tells the `onSignIn()` listeners about a completed sign-in. */
  public async signedIn(event: LdapSignInEvent): Promise<void> {
    for (const listener of this.listeners) {
      try {
        await listener(event);
      } catch {
        this.logger.error(
          { userId: event.user.id },
          'An LDAP onSignIn() listener failed after the sign-in.',
        );
      }
    }
  }

  /** What resolving the NocoBase user of a sign-in asks of the application. */
  public userHooks(settings: LdapSettings): LdapUserHooks {
    // The permission sets of the sign-in's groups, worked out once: the check before anything is written and the
    // writes use the same list. Mapping never reads the database, so the existence of the sets is still checked in
    // the transaction that assigns them.
    let mapped:
      | { readonly user: DirectoryUser; readonly sets: readonly string[] }
      | undefined;
    const setsOf = (directoryUser: DirectoryUser): readonly string[] => {
      if (mapped?.user !== directoryUser)
        mapped = {
          user: directoryUser,
          sets: groupPermissionSets(
            settings.groups.mappings,
            directoryUser.groups,
            settings.groups.matchByName,
          ),
        };
      return mapped.sets;
    };
    return {
      beforeWrite: async (decision) => {
        for (const listener of this.beforeListeners) {
          try {
            await listener(decision);
          } catch (error) {
            if (error instanceof APIError) throw error;
            this.logger.info(
              { action: decision.action, userId: decision.user?.id ?? null },
              'An onBeforeSignIn() check refused the LDAP sign-in.',
            );
            throw ldapError('FORBIDDEN', 'LDAP_SIGN_IN_REFUSED');
          }
        }
        await this.checkPermissionSets(settings, decision, setsOf);
      },
      read: (work) => this.inTransaction(work),
      atomically: (work) =>
        this.inTransaction(async (auth) => {
          const authorization = this.authorizationFor(settings);
          return work({
            auth,
            syncPermissionSets: async (userId, directoryUser) => {
              if (!authorization) return;
              await this.replaceGroupSets(
                authorization.permissionSets.withTransaction(auth.connection),
                settings,
                userId,
                setsOf(directoryUser),
              );
            },
          });
        }),
      creating: (directoryUser, work) =>
        this.creations.run(
          { directoryUser, settings, permissionSets: setsOf(directoryUser) },
          () => this.inTransaction(work),
        ),
    };
  }

  /** Runs `work` in one database transaction, with the authentication plugin's user and account operations on it. */
  private inTransaction<T>(
    work: (auth: AuthTransaction) => Promise<T>,
  ): Promise<T> {
    const writes = this.options.writes;
    if (!writes)
      return Promise.reject(
        new Error(
          'LDAP sign-in needs the database and authentication services to write users.',
        ),
      );
    return writes.transaction(work);
  }

  /**
   * Gives a user an LDAP sign-in is creating its default and group permission sets, in the transaction that inserts
   * the user, so that a failure leaves no user behind. The provider registers it as a user initializer.
   */
  public async initializeCreatedUser(
    user: Record<string, unknown>,
    transaction: Parameters<
      AppAuthorization['permissionSets']['withTransaction']
    >[0],
  ): Promise<void> {
    const pending = this.creations.getStore();
    if (!pending) return;
    const authorization = this.authorizationFor(pending.settings);
    if (!authorization) return;
    const sets = authorization.permissionSets.withTransaction(transaction);
    const userId = String(user.id);
    const subject = { type: 'user', id: userId };
    const defaults = pending.settings.users.defaultPermissionSets;
    try {
      if (defaults.length) {
        // Earlier user initializers may already have granted some defaults in this transaction.
        const held = new Set(
          (await sets.getEffective({ principal: subject })).map(
            ({ key }) => key,
          ),
        );
        for (const permissionSet of defaults)
          if (!held.has(permissionSet))
            await sets.assign({ subject, permissionSet });
      }
    } catch (error) {
      this.rethrowMissingSet(error, userId);
    }
    await this.replaceGroupSets(
      sets,
      pending.settings,
      userId,
      pending.permissionSets,
    );
  }

  /**
   * A permission set deleted while a sign-in assigns it refuses that sign-in like a set that was missing before it
   * started; any other failure stays what it is.
   */
  private rethrowMissingSet(error: unknown, userId: string): never {
    if (
      !(error instanceof Error) ||
      error.name !== 'PermissionSetNotFoundError'
    )
      throw error;
    this.logger.error(
      { userId },
      'LDAP sign-in refused: a permission set the user would get was deleted during the sign-in.',
    );
    throw ldapError('FORBIDDEN', 'LDAP_SIGN_IN_REFUSED');
  }

  private authorizationFor(
    settings: LdapSettings,
  ): AppAuthorization | undefined {
    const configured =
      settings.users.defaultPermissionSets.length > 0 ||
      settings.groups.mappings.length > 0;
    return configured ? this.options.authorization?.() : undefined;
  }

  /**
   * Refuses, before anything is written, a sign-in whose permission sets cannot be applied: the authorization plugin is
   * missing, a set does not exist, or a mapping by name matches more than one of the user's groups.
   */
  private async checkPermissionSets(
    settings: LdapSettings,
    decision: LdapSignInDecision,
    setsOf: (directoryUser: DirectoryUser) => readonly string[],
  ): Promise<void> {
    const managed = managedPermissionSets(settings);
    const defaults =
      decision.action === 'create' ? settings.users.defaultPermissionSets : [];
    if (managed.length === 0 && defaults.length === 0) return;
    const authorization = this.options.authorization?.();
    if (!authorization) {
      this.logger.error(
        {},
        'LDAP sign-in refused: permission sets are configured, but the authorization plugin is not installed.',
      );
      throw ldapError('FORBIDDEN', 'LDAP_SIGN_IN_REFUSED');
    }
    let wanted: readonly string[];
    try {
      wanted = setsOf(decision.directoryUser);
    } catch (error) {
      if (!(error instanceof AmbiguousGroupMappingError)) throw error;
      this.logger.error(
        { group: error.group },
        'LDAP sign-in refused: a group mapping by name matches more than one of the user’s groups.',
      );
      throw ldapError('FORBIDDEN', 'LDAP_SIGN_IN_REFUSED');
    }
    // Only the sets this sign-in would give matter: a mapping that names an unknown set refuses its group's members,
    // not everybody.
    const missing: string[] = [];
    for (const key of new Set([...wanted, ...defaults]))
      if (!(await authorization.permissionSets.get(key))) missing.push(key);
    if (missing.length) {
      this.logger.error(
        { permissionSets: missing },
        'LDAP sign-in refused: permission sets the user would get do not exist.',
      );
      throw ldapError('FORBIDDEN', 'LDAP_SIGN_IN_REFUSED');
    }
  }

  /**
   * Gives a user exactly `permissionSets`, the mapped sets of their groups; sets no mapping names are left alone.
   */
  private async replaceGroupSets(
    sets: AppAuthorization['permissionSets'],
    settings: LdapSettings,
    userId: string,
    permissionSets: readonly string[],
  ): Promise<void> {
    const managed = managedPermissionSets(settings);
    if (managed.length === 0) return;
    // The whole configured scope and every set the user's groups give, unfiltered: the authorization service refuses a
    // requested set that no longer exists, which rolls the sign-in's transaction back. A managed set that does not
    // exist is only part of the scope, so it refuses nobody who would not get it.
    try {
      await sets.replaceSubjectAssignments({
        subject: { type: 'user', id: userId },
        managedPermissionSets: managed,
        permissionSets: [...permissionSets],
      });
    } catch (error) {
      this.rethrowMissingSet(error, userId);
    }
  }

  /** Every permission set the configuration names, with its title and whether it exists. */
  private async describePermissionSets(
    settings: LdapSettings,
  ): Promise<LdapSettingsView['permissionSets']> {
    const keys = [
      ...new Set([
        ...settings.users.defaultPermissionSets,
        ...managedPermissionSets(settings),
      ]),
    ];
    const authorization = this.options.authorization?.();
    const described: LdapSettingsView['permissionSets'][number][] = [];
    for (const key of keys) {
      const found = authorization
        ? await authorization.permissionSets.get(key)
        : undefined;
      described.push({
        key,
        title: found?.title ?? null,
        exists: Boolean(found),
      });
    }
    return described;
  }

  /**
   * The configured CA certificates. A file is read again when its size or modification time changes, so replacing it
   * at the same path takes effect without a configuration change.
   */
  private certificateAuthority(settings: LdapSettings): string | undefined {
    const source = settings.tls.ca;
    if (!source) return undefined;
    let revision = 'inline';
    if (!source.includes('-----BEGIN')) {
      const stat = statSync(path.resolve(source));
      revision = `${stat.size}:${stat.mtimeMs}`;
    }
    if (
      this.certificate?.source !== source ||
      this.certificate.revision !== revision
    )
      this.certificate = {
        source,
        revision,
        pem: readCertificateAuthority(source)!,
      };
    return this.certificate.pem;
  }

  /**
   * The configured client certificate and key. Like the CA, files are read again when their size or modification time
   * changes, so a renewed certificate at the same path applies without a configuration change.
   */
  private clientCertificate(
    settings: LdapSettings,
  ): LdapClientCertificate | undefined {
    const { cert, key, passphrase } = settings.tls;
    if (!cert || !key) return undefined;
    const revisionOf = (value: string): string => {
      if (value.includes('-----BEGIN')) return 'inline';
      const stat = statSync(path.resolve(value));
      return `${stat.size}:${stat.mtimeMs}`;
    };
    const source = `${cert}\0${key}\0${passphrase ?? ''}`;
    const revision = `${revisionOf(cert)}/${revisionOf(key)}`;
    if (this.client?.source !== source || this.client.revision !== revision)
      this.client = {
        source,
        revision,
        certificate: readClientCertificate(settings.tls)!,
      };
    return this.client.certificate;
  }
}

/** Every permission set a group mapping names: the sets sign-in manages. */
export function managedPermissionSets(settings: LdapSettings): string[] {
  return [
    ...new Set(
      settings.groups.mappings.flatMap((mapping) => mapping.permissionSets),
    ),
  ];
}

/**
 * The permission sets the mappings give a member of `groups`. A mapping names a group by its full DN, compared as a
 * DN; with `matchByName` it may name one by the value of its first RDN, and then must not match two of the user's
 * groups (`AmbiguousGroupMappingError`).
 */
export function groupPermissionSets(
  mappings: LdapSettings['groups']['mappings'],
  groups: readonly string[],
  matchByName = false,
): string[] {
  const keys = new Set(
    groups.map(dnKey).filter((key): key is string => key !== undefined),
  );
  const sets = new Set<string>();
  for (const mapping of mappings) {
    let matches = false;
    if (mapping.group.includes('=')) {
      const key = dnKey(mapping.group);
      matches = key !== undefined && keys.has(key);
    } else if (matchByName) {
      const wanted = mapping.group.trim().toLowerCase();
      const named = new Set(
        groups
          .filter((dn) => leadingRdnValue(dn)?.toLowerCase() === wanted)
          .map((dn) => dnKey(dn)),
      );
      if (named.size > 1) throw new AmbiguousGroupMappingError(mapping.group);
      matches = named.size === 1;
    }
    if (matches) for (const key of mapping.permissionSets) sets.add(key);
  }
  return [...sets];
}

/** The configuration issues of permission sets the settings name but that do not exist, by the setting naming them. */
function missingPermissionSetIssues(
  settings: LdapSettings,
  sets: LdapSettingsView['permissionSets'],
): LdapConfigIssue[] {
  const missing = new Set(
    sets.filter((set) => !set.exists).map((set) => set.key),
  );
  const issues: LdapConfigIssue[] = [];
  const report = (path: string, keys: readonly string[]) => {
    const unknown = [...new Set(keys)].filter((key) => missing.has(key));
    if (unknown.length)
      issues.push(
        ldapConfigIssue('error', path, 'PERMISSION_SET_MISSING', {
          keys: unknown.join(', '),
        }),
      );
  };
  report('users.defaultPermissionSets', settings.users.defaultPermissionSets);
  report('groups.mappings', managedPermissionSets(settings));
  return issues;
}
