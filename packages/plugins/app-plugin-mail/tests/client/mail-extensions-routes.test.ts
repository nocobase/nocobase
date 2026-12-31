import { describe, expect, it, vi } from 'vitest';

import {
  MailExtensions,
  resolveMailTemplateVariables,
} from '../../client/extensions.js';
import mail from '../../client/plugin.js';
import { mailRoutes } from '../../client/routes.js';
import { MAIL_ACCESS, MAIL_PAGES } from '../../shared/access.js';
import {
  MAIL_ACCOUNTS_PAGE_PATH,
  MAIL_PAGE_PATH,
  MAIL_TEAM_PAGE_PATH,
} from '../../shared/paths.js';

interface RouteLike {
  readonly name?: string;
  readonly path?: string;
  readonly auth?: string;
  readonly authz?: unknown;
  readonly navigation?: {
    readonly order?: number;
    readonly visibility?: 'default' | 'optional';
  };
  readonly parent?: string;
  readonly layout?: string;
  readonly sidebar?: { readonly footerItems?: readonly unknown[] };
  readonly children?: readonly RouteLike[];
}

function routesByName(
  contributions: ReturnType<typeof mailRoutes>,
): ReadonlyMap<string, RouteLike> {
  const routes = new Map<string, RouteLike>();
  for (const contribution of contributions) {
    if (contribution.disabled) continue;
    const visit = (route: RouteLike): void => {
      if (route.name) routes.set(route.name, route);
      route.children?.forEach(visit);
    };
    (contribution.routes as readonly RouteLike[]).forEach(visit);
  }
  return routes;
}

describe('Mail pages', () => {
  it('registers the Mail workspace with its pages inside it and their former addresses', () => {
    const routes = routesByName(mailRoutes());

    expect([...routes.keys()].sort()).toEqual([
      'legacyMail',
      'legacyMailAccounts',
      'legacyMailTeam',
      'mail',
      'mailAccounts',
      'mailAccountsLegacy',
      'mailSettings',
      'mailTeam',
    ]);
    expect(MAIL_PAGE_PATH).toBe('/mailboxes');
    expect(MAIL_TEAM_PAGE_PATH).toBe('/mailboxes/team');
    expect(MAIL_ACCOUNTS_PAGE_PATH).toBe('/mailboxes/accounts');
    // People who may only read Team mailboxes enter Mail too, and land on Team mailboxes.
    expect(routes.get('mail')).toMatchObject({
      path: '/mailboxes',
      layout: 'fullWidth',
      authz: [MAIL_PAGES.workspace, MAIL_PAGES.team],
      sidebar: {
        primaryAction: { title: 'workspace.compose' },
        footerItems: [
          { routeId: 'mailTeam' },
          { routeId: 'mailAccounts' },
          { routeId: 'mailSettings', title: 'navigation.mailAdministration' },
        ],
      },
    });
    expect(routes.get('mailTeam')).toMatchObject({
      path: 'team',
      layout: 'fullWidth',
      authz: MAIL_PAGES.team,
    });
    expect(routes.get('mailAccounts')).toMatchObject({
      path: 'accounts',
      layout: 'fullWidth',
      authz: MAIL_ACCESS.workspace,
    });
    // The former personal settings page stays only as an address, out of the personal settings navigation.
    expect(routes.get('mailAccountsLegacy')).toMatchObject({
      path: '/mail',
      authz: MAIL_ACCESS.workspace,
    });
    expect(routes.get('mailAccountsLegacy')?.parent).toBeUndefined();
    expect(routes.get('mailAccountsLegacy')?.navigation).toBeUndefined();
    // The workspace's former addresses stay only as addresses; the page each opens checks its own permission.
    for (const [name, path] of [
      ['legacyMail', '/mail'],
      ['legacyMailTeam', '/mail/team'],
      ['legacyMailAccounts', '/mail/accounts'],
    ] as const) {
      expect(routes.get(name)).toMatchObject({
        path,
        auth: 'required',
        authz: 'skip',
      });
      expect(routes.get(name)?.parent).toBeUndefined();
      expect(routes.get(name)?.navigation).toBeUndefined();
    }
    expect(routes.get('mailSettings')).toMatchObject({
      authz: MAIL_PAGES.settings,
    });
    expect(routes.get('mail')?.navigation?.order).toBe(110);
    expect(routes.get('mail')?.navigation?.visibility).toBeUndefined();
    for (const name of ['mailTeam', 'mailAccounts'])
      expect(routes.get(name)?.navigation).toMatchObject({
        visibility: 'optional',
      });
  });

  it('keeps settings pages when the application owns the workspace paths and their former addresses', () => {
    const owned = mail({ workspaceRoutes: false });
    expect([...routesByName(owned.routes).keys()]).toEqual(['mailSettings']);
    expect(owned.headerActions).toEqual([]);
    expect(owned.reactProviders).toEqual([]);
    expect(routesByName(mail().routes).has('mailTeam')).toBe(true);
  });

  it('registers the header button as optional by default, shows it when headerAction is true, and omits it when false', () => {
    expect(mail().headerActions).toMatchObject([
      {
        name: 'mail',
        placement: 'beforeAccount',
        routeId: '@nocobase/app-plugin-mail:mail',
        visibility: 'optional',
      },
    ]);
    expect(mail({ headerAction: true }).headerActions).toMatchObject([
      {
        name: 'mail',
        placement: 'beforeAccount',
        routeId: '@nocobase/app-plugin-mail:mail',
      },
    ]);
    expect(
      mail({ headerAction: true }).headerActions?.[0]?.visibility,
    ).toBeUndefined();
    expect(mail().reactProviders).toMatchObject([
      { name: 'mailWorkspace', layer: 'extension' },
    ]);
    expect(mail({ headerAction: false }).headerActions).toEqual([]);
  });

  it('moves or hides a navigation entry while keeping its page', () => {
    const routes = routesByName(
      mailRoutes({
        mail: { order: 5, parent: 'crm' },
        mailTeam: false,
      }),
    );

    expect(routes.get('mail')).toMatchObject({
      parent: 'crm',
      navigation: { order: 5 },
    });
    expect(routes.get('mail')?.navigation?.visibility).toBeUndefined();
    expect(routes.get('mailTeam')).toMatchObject({ path: 'team' });
    expect(routes.get('mailTeam')?.navigation).toBeUndefined();
  });
});

describe('Mail extension points', () => {
  it('lists slot entries by order and rejects a second entry with the same name', () => {
    const mail = new MailExtensions();
    const component = (): null => null;

    mail.slots.workspaceActions.add({ name: 'late', order: 10, component });
    const removeEarly = mail.slots.workspaceActions.add({
      name: 'early',
      order: -1,
      component,
    });

    expect(mail.slots.workspaceActions.list().map(({ name }) => name)).toEqual([
      'early',
      'late',
    ]);
    expect(() =>
      mail.slots.workspaceActions.add({ name: 'late', component }),
    ).toThrow(/already registered/u);

    removeEarly();
    expect(mail.slots.workspaceActions.list().map(({ name }) => name)).toEqual([
      'late',
    ]);
  });

  it('keeps Provider types by type and completion handlers until removed', () => {
    const mail = new MailExtensions();
    mail.providerTypes.add({ type: 'crm-gateway', title: 'CRM gateway' });
    expect(mail.providerTypes.get('crm-gateway')?.title).toBe('CRM gateway');
    expect(() => mail.providerTypes.add({ type: 'crm-gateway' })).toThrow();

    const handler = vi.fn();
    const remove = mail.composer.onComplete.add(handler);
    expect(mail.composer.onComplete.list()).toEqual([handler]);
    remove();
    expect(mail.composer.onComplete.list()).toEqual([]);
  });

  it('resolves registered template variables and leaves a failing one out', async () => {
    const mail = new MailExtensions();
    mail.templateVariables.add({
      key: 'customer',
      label: 'Customer',
      resolve: ({ to }) => ({ name: to.split('@')[0] }),
    });
    mail.templateVariables.add({
      key: 'broken',
      label: 'Broken',
      resolve: () => {
        throw new Error('lookup failed');
      },
    });

    await expect(
      resolveMailTemplateVariables(mail, {
        accountId: 'account-1',
        to: 'alex@globex.com',
      }),
    ).resolves.toEqual({ customer: { name: 'alex' } });
  });
});
