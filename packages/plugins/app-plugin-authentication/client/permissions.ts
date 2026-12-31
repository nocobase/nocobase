import { useClientApplication } from '@nocobase/app-client';
import { useEffect, useState } from 'react';

import { useSessionIdentity } from './auth-provider.js';

import {
  authenticationPermissionCheckToken,
  type AuthenticationPermissionRequirement,
} from './tokens.js';

/**
 * Whether the signed-in person holds a permission, through `authenticationPermissionCheckToken`. `false` while the
 * check runs, when it fails and when nothing binds the token, so what depends on the permission only appears once it
 * is known to be held. Another requirement or another session checks again, and the earlier answer is not shown
 * meanwhile.
 */
export function usePermission(
  requirement: AuthenticationPermissionRequirement,
): boolean {
  const services = useClientApplication().services;
  const check = services.has(authenticationPermissionCheckToken)
    ? services.resolve(authenticationPermissionCheckToken)
    : undefined;
  const { type, id } = requirement.resource;
  const { action } = requirement;
  const session = useSessionIdentity();
  const key = JSON.stringify([type, id, action, session]);
  const [answer, setAnswer] = useState<{
    readonly key: string;
    readonly allowed: boolean;
  }>();
  useEffect(() => {
    if (!check) return;
    let active = true;
    check({ resource: { type, id }, action }).then(
      (value) => {
        if (active) setAnswer({ key, allowed: value });
      },
      () => {
        if (active) setAnswer({ key, allowed: false });
      },
    );
    return () => {
      active = false;
    };
  }, [check, type, id, action, key]);
  return check !== undefined && answer?.key === key && answer.allowed;
}
