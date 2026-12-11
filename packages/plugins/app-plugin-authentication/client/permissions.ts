import { useClientApplication } from '@nocobase/app-client';
import { useEffect, useState } from 'react';

import {
  authenticationPermissionCheckToken,
  type AuthenticationPermissionRequirement,
} from './tokens.js';

/**
 * Whether the signed-in person holds a permission, through `authenticationPermissionCheckToken`. `false` while the
 * check runs, when it fails and when nothing binds the token, so what depends on the permission only appears once it
 * is known to be held.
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
  const [allowed, setAllowed] = useState(false);
  useEffect(() => {
    if (!check) return;
    let active = true;
    check({ resource: { type, id }, action }).then(
      (value) => {
        if (active) setAllowed(value);
      },
      () => {
        if (active) setAllowed(false);
      },
    );
    return () => {
      active = false;
    };
  }, [check, type, id, action]);
  return check ? allowed : false;
}
