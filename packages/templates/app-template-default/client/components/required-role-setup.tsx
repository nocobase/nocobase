import { actionAccess } from '@nocobase/authorization/core/access';
import { useCallback, useMemo, type ReactElement } from 'react';
import { Link, useLocation } from 'react-router';
import { useApiClient, useClientApplication } from '@nocobase/app-client';
import { useCan } from '@nocobase/app-plugin-authorization/client';
import {
  USERS_ROUTE_ID,
  USERS_PAGE,
} from '@nocobase/app-plugin-users/client/routes';
import { UsersClient } from '@nocobase/app-plugin-users/client/user-client';
import { useTranslation } from '@nocobase/i18n/client';
import { Button } from '#components/ui/button';
import { SetupReadiness } from './setup-readiness.js';
import { useSetupReadiness } from './setup-readiness-state.js';
import {
  inspectRequiredRoles,
  requiredRoleSetupId,
  requiredRoleSetupLink,
  type RequiredSetupRole,
} from '../lib/required-role-setup.js';

/** Mount on the dependent feature with its actual required roles, memoized by the host. */
export function RequiredRoleSetup({
  roles,
  refreshKey = '',
}: {
  readonly roles: readonly RequiredSetupRole[];
  readonly refreshKey?: string;
}): ReactElement | null {
  const { t } = useTranslation();
  const api = useApiClient();
  const client = useMemo(() => new UsersClient(api), [api]);
  const location = useLocation();
  const { routes } = useClientApplication().runtime;
  // The member list can be off with system settings or excluded by the application.
  const hasUsersPage = useMemo(
    () =>
      routes.some(function visit(route): boolean {
        return route.id === USERS_ROUTE_ID || !!route.children?.some(visit);
      }),
    [routes],
  );
  const enabled = roles.length > 0;
  const read = useCan(actionAccess('users', 'view'), { enabled });
  const page = useCan(USERS_PAGE, { enabled });
  const assign = useCan(actionAccess('users', 'assignRole'), { enabled });
  const source = `${location.pathname}${location.search}${location.hash}`;
  const checks = useMemo(
    () => [
      ...new Map(
        roles.map((role) => [
          requiredRoleSetupId(role),
          {
            id: requiredRoleSetupId(role),
            title: role.title,
            description: role.description,
            action:
              assign.can && page.can && hasUsersPage ? (
                <Button
                  variant='outline'
                  size='sm'
                  aria-label={t('settings.setup.manageMembersFor', {
                    role: role.title,
                  })}
                  render={<Link to={requiredRoleSetupLink(role, source)} />}
                  nativeButton={false}
                >
                  {t('settings.setup.manageMembers')}
                </Button>
              ) : undefined,
          },
        ]),
      ).values(),
    ],
    [roles, assign.can, page.can, hasUsersPage, source, t],
  );
  const inspect = useCallback(
    () => inspectRequiredRoles(client, roles),
    [client, roles],
  );
  const state = useSetupReadiness(checks, inspect, {
    enabled: read.can,
    refreshKey: `${location.key}:${refreshKey}`,
  });
  if (!read.can) return null;
  return (
    <SetupReadiness
      state={state}
      labels={{
        title: t('settings.setup.title'),
        checking: t('settings.setup.checking'),
        checkAgain: t('settings.setup.checkAgain'),
        ready: t('settings.setup.ready'),
        missing: t('settings.setup.missing'),
        unknown: {
          unavailable: t('settings.setup.unavailable'),
          signIn: t('settings.setup.signIn'),
          forbidden: t('settings.setup.forbidden'),
          invalid: t('settings.setup.invalid'),
        },
      }}
    />
  );
}
