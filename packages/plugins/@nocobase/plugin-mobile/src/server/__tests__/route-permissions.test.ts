/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { SystemRoleMode, UNION_ROLE_KEY } from '@nocobase/plugin-acl';
import { createMockServer, MockServer } from '@nocobase/test';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

describe('classic mobile route permissions', () => {
  let app: MockServer;

  beforeAll(async () => {
    app = await createMockServer({ plugins: ['nocobase'], registerActions: true, acl: true });
    const admin = await app.db.getRepository('users').create({ values: { roles: ['admin'] } });
    const agent = await app.agent().login(admin, 'admin');
    await agent.resource('roles').setSystemRoleMode({ values: { roleMode: SystemRoleMode.allowUseUnion } });
    await app.db.getRepository('mobileRoutes').createMany({
      records: [
        { id: 11, title: 'Page', type: 'page', schemaUid: 'mobile-page', options: { color: 'blue' } },
        { id: 12, title: 'Tab', type: 'tabs', parentId: 11, hidden: false },
        { id: 13, title: 'Hidden', type: 'tabs', parentId: 11, hidden: true },
      ],
    });
  });

  afterAll(async () => {
    await app.destroy();
  });

  async function login(name: string, ...rules: string[][]) {
    const roles = rules.map((_, i) => name + i);
    for (const [i, snippets] of rules.entries()) {
      await app.db.getRepository('roles').create({ values: { name: roles[i], snippets } });
    }
    const user = await app.db.getRepository('users').create({ values: { roles } });
    return app.agent().login(user, roles.length === 1 ? roles[0] : UNION_ROLE_KEY);
  }

  it('uses the routes permission for both management lists without granting role assignment', async () => {
    const manager = await login('routes', ['pm.*', '!pm.mobile']);
    expect((await manager.resource('mobileRoutes').list()).status).toBe(200);
    expect((await manager.resource('desktopRoutes').list()).status).toBe(200);
    expect((await manager.resource('mobileRoutes').listRolePermissionTargets()).status).toBe(403);
    expect((await manager.resource('roles.mobileRoutes', 'routes0').list()).status).toBe(403);
    const exact = await login('exact', ['pm.routes']);
    expect((await exact.resource('mobileRoutes').list()).status).toBe(200);
    expect((await exact.resource('mobileRoutes').create({ values: { title: 'New page' } })).status).toBe(403);
  });

  it('retains the mobile role assignment tree without returning management fields or hidden tabs', async () => {
    const editor = await login('mobile', ['pm.*', '!pm.routes']);
    expect((await editor.resource('mobileRoutes').list()).status).toBe(403);
    const targets = await editor.resource('mobileRoutes').listRolePermissionTargets();
    expect(targets.status).toBe(200);
    expect(targets.body.data).toHaveLength(1);
    const [page] = targets.body.data;
    expect(page).toMatchObject({ id: 11, title: 'Page' });
    expect(page.children).toHaveLength(1);
    expect(page.children[0]).toMatchObject({ id: 12, title: 'Tab', parentId: 11 });
    expect(Object.keys(page).sort()).toEqual(['children', 'id', 'parentId', 'title']);
    expect(Object.keys(page.children[0]).sort()).toEqual(['id', 'parentId', 'title']);
    expect((await editor.resource('roles.mobileRoutes', 'mobile0').list()).status).toBe(200);
    const member = await login('ordinary', []);
    expect((await member.resource('mobileRoutes').listAccessible()).status).toBe(200);
    expect((await member.resource('mobileRoutes').list()).status).toBe(403);
    expect((await member.resource('mobileRoutes').listRolePermissionTargets()).status).toBe(403);
  });

  it('honors historical mobile tab exclusions per role before combining management access', async () => {
    const desktop = ['pm.*', '!pm.routes.mobile'];
    const limited = await login('limited', desktop);
    expect((await limited.resource('mobileRoutes').list()).status).toBe(403);
    expect((await limited.resource('desktopRoutes').list()).status).toBe(200);
    const denied = await login('denied', desktop, ['pm.mobile']);
    expect((await denied.resource('mobileRoutes').list()).status).toBe(403);
    const allowed = await login('allowed', desktop, ['pm.routes']);
    expect((await allowed.resource('mobileRoutes').list()).status).toBe(200);
  });
});
