/** The sync source `ldap`: the users and organizational units of a directory, as `@nocobase/app-plugin-user-sync` takes them. */
import type {
  UserSyncField,
  UserSyncSettings,
  UserSyncSourceError,
  UserSyncSourceErrorCode,
  UserSyncSourceType,
} from '@nocobase/app-plugin-user-sync/server';

import {
  configOf,
  LDAP_AUTHENTICATOR_TYPE,
  LDAP_FIELDS,
  problemsOf,
  serverText,
  testMessage,
  type LdapAuthenticatorEntry,
} from '../authenticator.js';
import { resolveLdapSettings, type LdapSettings } from '../config.js';
import {
  DirectoryReadError,
  DirectoryUnavailableError,
  type DirectoryCode,
  type DirectoryReadProblem,
  type DirectoryStage,
} from '../directory/client.js';
import { parseDn, trimDn } from '../directory/dn.js';
import type { AuthLdapService } from '../service.js';
import { everyoneFilter, isSearchFilter } from './filter.js';
import { directorySnapshot, UnitWithoutIdError } from './snapshot.js';

/**
 * The most user sync takes at once, 10,000 users and 2,500 departments; reading stops there instead of reading a larger
 * directory to its end. A base DN that is an organizational unit itself is read as well, but is no department.
 */
const LIMITS = { users: 10_000, units: 2_501 };

/** The settings of a connection, among those of an authenticator, and whether a source needs them. */
const CONNECTION: Readonly<Record<string, boolean>> = {
  directoryType: true,
  url: true,
  'tls.ca': false,
  'attributes.id': true,
  // Signing in works without a service account; reading everybody usually does not.
  bindDn: true,
  bindPassword: true,
};

/** Settings of an authenticator that are about people signing in, not about reaching the directory. */
const SIGN_IN_ONLY = ['users', 'groups', 'label', 'enabled', 'userDnTemplate'];

const connectionFields: readonly UserSyncField[] = LDAP_FIELDS.filter(
  ({ path }) => Object.hasOwn(CONNECTION, path),
).map(({ path, type, label, secret, options, validate }) => ({
  path,
  type,
  label,
  secret,
  options,
  validate,
  required: CONNECTION[path],
}));

const optionFields: readonly UserSyncField[] = [
  {
    path: 'baseDn',
    type: 'string',
    label: serverText('fields.baseDn'),
    description: serverText('fields.baseDnHint'),
    required: true,
    validate: (value) =>
      parseDn(String(value))?.length ? null : serverText('problems.baseDn'),
  },
  {
    path: 'userFilter',
    type: 'string',
    label: serverText('fields.userFilter'),
    description: serverText('fields.userFilterHint'),
    required: true,
    onlyFor: 'users',
    validate: (value) =>
      isSearchFilter(String(value)) ? null : serverText('problems.userFilter'),
  },
];

/** `SourceError` is the class of the user sync plugin, which this package does not import by itself. */
export function ldapSyncSource(
  service: AuthLdapService,
  SourceError: typeof UserSyncSourceError,
): UserSyncSourceType {
  const failure = (
    code: UserSyncSourceErrorCode,
    text: string,
  ): UserSyncSourceError =>
    new SourceError(code, serverText(`syncErrors.${text}`));

  /** The settings of a connection, or `CONFIG_INVALID` with `text`. The user search base is not one of them. */
  const settingsOf = (
    connection: UserSyncSettings,
    text: string,
  ): LdapSettings => {
    // Its name is not known here, and says nothing about the connection.
    const name = 'user-sync';
    const entry = connection as unknown as LdapAuthenticatorEntry;
    const unusable = problemsOf(entry, name, {}).some(
      ({ level, path }) => level === 'error' && path !== 'userSearch.base',
    );
    if (unusable) throw failure('CONFIG_INVALID', text);
    return resolveLdapSettings(configOf(entry, name));
  };

  const unavailable = (
    stage: DirectoryStage,
    code: DirectoryCode,
  ): UserSyncSourceError =>
    new SourceError(
      stage === 'config'
        ? 'CONFIG_INVALID'
        : stage === 'bind'
          ? 'ACCESS_DENIED'
          : 'UNREACHABLE',
      testMessage(code),
    );

  return {
    type: 'ldap',
    label: serverText('type'),
    connectionFields,
    identityFields: ['attributes.id'],
    optionFields,
    authenticator: {
      type: LDAP_AUTHENTICATOR_TYPE,
      toConnection(entry) {
        // An authenticator that is turned off still says how to reach its directory.
        const connection = Object.fromEntries(
          Object.entries(entry).filter(([key]) => !SIGN_IN_ONLY.includes(key)),
        );
        settingsOf(connection, 'authenticatorInvalid');
        return connection;
      },
      accountPolicy(entry) {
        const { users } = resolveLdapSettings(
          configOf(entry as unknown as LdapAuthenticatorEntry, 'user-sync'),
        );
        return {
          updateName: users.syncName,
          updateEmail: users.syncEmail,
          permissionSets: users.defaultPermissionSets,
        };
      },
    },
    defaultOptions(connection) {
      // A form asks while it is still being filled in, so nothing is checked here.
      const { userSearch } = resolveLdapSettings(
        configOf(connection as unknown as LdapAuthenticatorEntry, 'user-sync'),
      );
      const userFilter = everyoneFilter(userSearch.filter);
      return {
        ...(userSearch.base ? { baseDn: userSearch.base } : {}),
        ...(userFilter ? { userFilter } : {}),
      };
    },
    async test(connection, signal) {
      const settings = settingsOf(connection, 'connectionInvalid');
      const { ok, stages } = await service.directory(settings).probe();
      signal.throwIfAborted();
      const failed = stages.find(({ status }) => status === 'failed');
      if (!ok && failed) throw unavailable(failed.stage, failed.code);
    },
    async read(
      connection,
      { options, includeUsers, includeDepartments, signal },
    ) {
      const settings = settingsOf(connection, 'connectionInvalid');
      const baseDn = trimDn(textOf(options.baseDn));
      const userFilter = textOf(options.userFilter);
      if (!baseDn || !parseDn(baseDn)?.length)
        throw failure('CONFIG_INVALID', 'baseDnMissing');
      if (includeUsers && !(userFilter && isSearchFilter(userFilter)))
        throw failure('CONFIG_INVALID', 'userFilterMissing');
      try {
        const contents = await service.directory(settings).readAll({
          baseDn,
          ...(includeUsers ? { userFilter } : {}),
          units: includeDepartments,
          limits: LIMITS,
          signal,
        });
        return directorySnapshot(contents, {
          baseDn,
          users: includeUsers,
          departments: includeDepartments,
        });
      } catch (error) {
        if (error instanceof DirectoryUnavailableError)
          throw unavailable(error.stage, error.code);
        if (error instanceof DirectoryReadError)
          throw failure(...READ_FAILURES[error.problem]);
        if (error instanceof UnitWithoutIdError)
          throw failure('INVALID_DATA', 'unitWithoutId');
        throw error;
      }
    },
  };
}

const READ_FAILURES: Readonly<
  Record<DirectoryReadProblem, readonly [UserSyncSourceErrorCode, string]>
> = {
  'base-missing': ['CONFIG_INVALID', 'baseDnNotFound'],
  'filter-refused': ['CONFIG_INVALID', 'userFilterRefused'],
  'access-denied': ['ACCESS_DENIED', 'accessDenied'],
  'too-many-users': ['INCOMPLETE', 'tooManyUsers'],
  'too-many-units': ['INCOMPLETE', 'tooManyUnits'],
  'server-limit': ['INCOMPLETE', 'serverLimit'],
  interrupted: ['INCOMPLETE', 'interrupted'],
};

function textOf(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() ? value.trim() : undefined;
}
