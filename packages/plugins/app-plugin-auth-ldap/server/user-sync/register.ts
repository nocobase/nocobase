import type { ServiceContainer } from '@nocobase/service-provider';

import type { AuthLdapService } from '../service.js';
import { ldapSyncSource } from './source.js';

const USER_SYNC = '@nocobase/app-plugin-user-sync';

/**
 * Offers LDAP as a sync source where the user sync plugin is installed and enabled. Returns what withdraws it again, or
 * `undefined` without that plugin, which only leaves user synchronization out.
 */
export async function registerLdapSyncSource(
  container: Pick<ServiceContainer, 'has' | 'resolve'>,
  service: AuthLdapService,
): Promise<(() => void) | undefined> {
  let userSync: typeof import('@nocobase/app-plugin-user-sync/server');
  try {
    userSync = await import('@nocobase/app-plugin-user-sync/server');
  } catch (error) {
    if (isNotInstalled(error)) return undefined;
    throw error;
  }
  const { userSyncSourceTypesToken, UserSyncSourceError } = userSync;
  if (!container.has(userSyncSourceTypesToken)) return undefined;
  return container
    .resolve(userSyncSourceTypesToken)
    .register(ldapSyncSource(service, UserSyncSourceError));
}

/** The package itself is missing. A package missing inside it is a broken installation, which has to be seen. */
function isNotInstalled(error: unknown): boolean {
  return (
    error instanceof Error &&
    Reflect.get(error, 'code') === 'ERR_MODULE_NOT_FOUND' &&
    error.message.includes(`'${USER_SYNC}'`)
  );
}
