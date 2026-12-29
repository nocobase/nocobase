import { resolveAppClientContributions } from '@nocobase/app-client/plugins';
import { LogInIcon, ShieldCheck } from 'lucide-react';
import { describe, expect, it } from 'vitest';

import authentication from '../../plugin.js';
import {
  ACCOUNT_SECURITY_ROUTE_ID,
  AUTHENTICATION_SETTINGS_ROUTE_ID,
} from '../../routes.js';

const componentLoader = async () => ({ default: () => null });

function flatten(
  routes: ReturnType<typeof resolveAppClientContributions>['routes'],
): ReturnType<typeof resolveAppClientContributions>['routes'] {
  return routes.flatMap((route) => [route, ...flatten(route.children ?? [])]);
}

describe('the settings pages the authentication plugin registers', () => {
  const registration = authentication();
  const routes = flatten(
    resolveAppClientContributions([
      {
        packageName: registration.packageName,
        source: 'plugin',
        routes: registration.routes,
      },
    ]).routes,
  );
  const byId = (id: string) => routes.find((route) => route.id === id);

  it('puts Authentication in System settings › Accounts, behind its page grant', () => {
    expect(byId(AUTHENTICATION_SETTINGS_ROUTE_ID)).toMatchObject({
      path: '/settings/authentication',
      surface: 'systemSettings',
      authz: {
        resource: { type: 'page', id: 'settings.authentication' },
        action: 'access',
      },
      navigation: { title: 'settings.title' },
    });
    // Roles & permissions in the same category uses the shield; Authentication has a sign-in icon of its own.
    expect(byId(AUTHENTICATION_SETTINGS_ROUTE_ID)?.navigation?.icon).toBe(
      LogInIcon,
    );
    expect(byId(AUTHENTICATION_SETTINGS_ROUTE_ID)?.navigation?.icon).not.toBe(
      ShieldCheck,
    );
    // Everything is set up on the page itself; no guide has an address below it.
    expect(byId(AUTHENTICATION_SETTINGS_ROUTE_ID)?.children ?? []).toEqual([]);
  });

  it('puts Account and security in Personal settings › Account, open to every signed-in person', () => {
    expect(byId(ACCOUNT_SECURITY_ROUTE_ID)).toMatchObject({
      path: '/me/security',
      surface: 'personalSettings',
      auth: 'required',
      authz: 'skip',
    });
  });

  it('replaces either page through its options, and nothing without them', () => {
    expect(registration.routeComponentOverrides).toEqual([]);
    expect(
      authentication({
        settingsComponentLoader: componentLoader,
        accountSecurityComponentLoader: componentLoader,
      }).routeComponentOverrides.map((override) => override.routeId),
    ).toEqual([AUTHENTICATION_SETTINGS_ROUTE_ID, ACCOUNT_SECURITY_ROUTE_ID]);
  });
});
