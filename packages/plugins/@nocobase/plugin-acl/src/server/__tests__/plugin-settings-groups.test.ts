/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { createMockServer } from '@nocobase/test';
import { UNION_ROLE_KEY } from '../constants';
import { SystemRoleMode } from '../enum';

it('applies disabled settings groups per role without overwriting saved tab choices', async () => {
  const app = await createMockServer({ plugins: ['nocobase'], acl: true, registerActions: true });
  try {
    const roles = app.db.getRepository('roles');
    const login = async (names: string[]) => {
      const user = await app.db.getRepository('users').create({ values: { roles: names } });
      return app.agent().login(user, names.length === 1 ? names[0] : UNION_ROLE_KEY);
    };
    const admin = await login(['admin']);
    await admin.resource('roles').setSystemRoleMode({ values: { roleMode: SystemRoleMode.allowUseUnion } });
    const groups = [
      '!pm.users-permissions',
      '!pm.auth',
      '!pm.notification',
      '!pm.security',
      '!pm.app-supervisor',
      '!pm.mail.setting',
    ];
    const saved = ['pm.*', '!pm.vendor', ...groups];
    await roles.create({ values: { name: 'groupsOff', snippets: saved } });
    await roles.create({ values: { name: 'tabOff', snippets: ['pm.*', '!pm.acl.roles'] } });
    await roles.create({ values: { name: 'allowed', snippets: ['pm.*'] } });
    const agent = await login(['groupsOff']);
    const effective = (await agent.resource('roles').check()).body.data.snippets;
    expect(effective).toEqual(
      expect.arrayContaining([
        '!pm.acl.roles',
        '!pm.users',
        '!pm.departments',
        '!pm.spaces.configuration',
        '!pm.user-data-sync',
        '!pm.auth.authenticators',
        '!pm.two-factor-authentication',
        '!pm.notification.channels',
        '!pm.notification.logs',
        '!pm.notification.templates',
        '!pm.security.token-policy',
        '!pm.ip-restriction.ip-restriction-config',
        '!pm.password-policy.password-policy',
        '!pm.password-policy.locked-users',
        '!pm.app-supervisor.apps',
        '!pm.app-supervisor.environments',
        '!pm.email-manager.general',
        '!pm.email-manager.services',
      ]),
    );
    for (const resource of ['users', 'roles', 'authenticators', 'notificationChannels']) {
      expect((await agent.resource(resource).list()).status, resource).toBe(403);
    }
    expect((await agent.resource('tokenControlConfig').get()).status).toBe(403);
    expect(app.acl.can({ role: 'groupsOff', resource: 'roles', action: 'update' })).toBeNull();
    expect(app.acl.can({ role: 'groupsOff', resource: 'users', action: 'create' })).toBeNull();
    expect(app.acl.can({ role: 'groupsOff', resource: 'workflows', action: 'list' })).toBeTruthy();
    const neither = await login(['groupsOff', 'tabOff']);
    expect((await neither.resource('roles').list()).status).toBe(403);
    expect((await neither.resource('roles').check()).body.data.snippets).toContain('!pm.acl.roles');
    expect((await neither.resource('authenticators').list()).status).toBe(200);
    const either = await login(['groupsOff', 'allowed']);
    expect((await either.resource('roles').list()).status).toBe(200);
    expect((await either.resource('roles').check()).body.data.snippets).not.toContain('!pm.acl.roles');
    const stored = await admin.resource('roles').get({ filterByTk: 'groupsOff' });
    expect(new Set(stored.body.data.snippets)).toEqual(new Set(saved));
    await admin.resource('roles.snippets', 'groupsOff').remove({ values: ['!pm.users-permissions'] });
    expect((await agent.resource('roles').list()).status).toBe(200);
    expect((await agent.resource('authenticators').list()).status).toBe(403);
  } finally {
    await app.destroy();
  }
});
