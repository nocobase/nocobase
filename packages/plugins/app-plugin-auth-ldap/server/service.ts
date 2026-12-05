import type { AppAuthorization } from '@nocobase/app-plugin-authorization/server';

import type {
  LdapConnectionTestResult,
  LdapSettingsView,
} from '../shared/types.js';
import type { LdapSignInEvent, LdapSignInRuntime } from './better-auth.js';
import {
  ldapConfigIssues,
  resolveLdapSettings,
  type LdapConfig,
  type LdapSettings,
} from './config.js';
import {
  LdapDirectory,
  type DirectoryProbe,
  type DirectoryUser,
} from './directory/client.js';
import { firstRdnValue, normalizeDn } from './directory/escape.js';
import { silentLogger, type LdapLogger } from './logger.js';

/** Told about every successful LDAP sign-in before its session is created. A throw refuses the sign-in. */
export type LdapSignInListener = (
  event: LdapSignInEvent,
) => void | Promise<void>;

/** The directory operations the service uses; the real `LdapDirectory` unless a test substitutes one. */
export interface LdapDirectoryAccess {
  authenticate(username: string, password: string): Promise<DirectoryUser>;
  probe(username?: string): Promise<DirectoryProbe>;
}

export interface AuthLdapServiceOptions {
  /** The `ldap` configuration section, read each time it is needed so a reloaded configuration applies. */
  readonly config: () => LdapConfig | undefined;
  /** The application's authorization, when the authorization plugin is installed. */
  readonly authorization?: () => AppAuthorization | undefined;
  readonly logger?: LdapLogger;
  readonly directory?: (settings: LdapSettings) => LdapDirectoryAccess;
}

/**
 * LDAP sign-in as other server code sees it: the effective settings, the connection test, and the sign-in event an
 * application listens to for anything beyond users and permission sets, such as copying groups into its own model.
 */
export class AuthLdapService implements LdapSignInRuntime {
  public readonly logger: LdapLogger;
  private readonly listeners = new Set<LdapSignInListener>();
  private readonly directoryFor: (
    settings: LdapSettings,
  ) => LdapDirectoryAccess;

  public constructor(private readonly options: AuthLdapServiceOptions) {
    this.logger = options.logger ?? silentLogger;
    this.directoryFor =
      options.directory ?? ((settings) => new LdapDirectory(settings));
  }

  public settings(): LdapSettings {
    return resolveLdapSettings(this.options.config() ?? {});
  }

  /** The settings without the bind password, and the configuration problems to fix. */
  public view(): LdapSettingsView {
    const config = this.options.config() ?? {};
    const settings = resolveLdapSettings(config);
    return {
      enabled: settings.enabled,
      label: settings.label ?? null,
      directoryType: settings.directoryType,
      providerId: settings.providerId,
      urls: [...settings.urls],
      startTls: settings.startTls,
      tls: {
        caConfigured: Boolean(settings.tls.ca),
        rejectUnauthorized: settings.tls.rejectUnauthorized,
        serverName: settings.tls.serverName ?? null,
      },
      connectTimeout: settings.connectTimeout,
      timeout: settings.timeout,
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
        updateOnSignIn: settings.users.updateOnSignIn,
        defaultPermissionSets: [...settings.users.defaultPermissionSets],
      },
      groups: {
        mode: settings.groups.mode,
        attribute: settings.groups.attribute,
        nested: settings.groups.nested,
        searchBase: settings.groups.searchBase ?? null,
        searchFilter: settings.groups.searchFilter,
        mappings: settings.groups.mappings.map((mapping) => ({
          group: mapping.group,
          permissionSets: [...mapping.permissionSets],
        })),
      },
      issues: ldapConfigIssues(config).map(([path, message]) => ({
        path,
        message,
      })),
    };
  }

  /** Checks the connection, TLS, the service account and the search base, and finds `username` when given one. */
  public async testConnection(
    username?: string,
  ): Promise<LdapConnectionTestResult> {
    const config = this.options.config() ?? {};
    const issues = ldapConfigIssues({ ...config, enabled: true });
    if (issues.length)
      return {
        ok: false,
        url: null,
        stages: issues.map(([path, message]) => ({
          stage: 'config' as const,
          status: 'failed' as const,
          message: `ldap.${path} ${message}`,
        })),
      };
    const probe = await this.directoryFor(resolveLdapSettings(config)).probe(
      username,
    );
    return { ok: probe.ok, url: probe.url ?? null, stages: probe.stages };
  }

  public authenticate(
    settings: LdapSettings,
    username: string,
    password: string,
  ): Promise<DirectoryUser> {
    return this.directoryFor(settings).authenticate(username, password);
  }

  /** Adds a listener for successful sign-ins and returns a function that removes it. */
  public onSignIn(listener: LdapSignInListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public async beforeSession(event: LdapSignInEvent): Promise<void> {
    await this.syncPermissionSets(event);
    for (const listener of this.listeners) await listener(event);
  }

  /**
   * Gives a new user the default permission sets, and every user exactly the mapped sets of their groups. Sets no
   * mapping names are never touched, so assignments an administrator made by hand survive.
   */
  private async syncPermissionSets(event: LdapSignInEvent): Promise<void> {
    const settings = this.settings();
    const managed = [
      ...new Set(
        settings.groups.mappings.flatMap((mapping) => mapping.permissionSets),
      ),
    ];
    const defaults = event.created ? settings.users.defaultPermissionSets : [];
    if (managed.length === 0 && defaults.length === 0) return;
    const authorization = this.options.authorization?.();
    if (!authorization) {
      this.logger.warn(
        {},
        'LDAP permission sets are configured, but the authorization plugin is not installed; none were assigned.',
      );
      return;
    }
    const subject = { type: 'user', id: String(event.user.id) };
    for (const permissionSet of defaults)
      await authorization.permissionSets.assign({ subject, permissionSet });
    if (managed.length === 0) return;
    const wanted = groupPermissionSets(
      settings.groups.mappings,
      event.directoryUser.groups,
    );
    await authorization.permissionSets.replaceSubjectAssignments({
      subject,
      managedPermissionSets: managed,
      permissionSets: wanted,
    });
  }
}

/** The permission sets the mappings give a member of `groups`. A mapping names a group by DN or by name. */
export function groupPermissionSets(
  mappings: LdapSettings['groups']['mappings'],
  groups: readonly string[],
): string[] {
  const dns = new Set(groups.map(normalizeDn));
  const names = new Set(groups.map((dn) => firstRdnValue(dn).toLowerCase()));
  const sets = new Set<string>();
  for (const mapping of mappings) {
    const matches = mapping.group.includes('=')
      ? dns.has(normalizeDn(mapping.group))
      : names.has(mapping.group.trim().toLowerCase());
    if (matches) for (const key of mapping.permissionSets) sets.add(key);
  }
  return [...sets];
}
