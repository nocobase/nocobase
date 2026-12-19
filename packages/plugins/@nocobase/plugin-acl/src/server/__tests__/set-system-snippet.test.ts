/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import type { BelongsToManyRepository } from '@nocobase/database';
import { createMockServer, MockServer } from '@nocobase/test';
import { UNION_ROLE_KEY } from '../constants';
import { SystemRoleMode } from '../enum';

describe('role system and plugin permissions', () => {
  let app: MockServer;
  let adminAgent: ReturnType<MockServer['agent']>;
  const roleName = 'snippet-regression';
  const original = ['ui.*', 'pm', 'pm.*', '!app', '!pm.v1-only', 'custom.v1'];

  beforeEach(async () => {
    app = await createMockServer({ registerActions: true, acl: true, plugins: ['nocobase', 'collection-tree'] });
    await app.db.getRepository('roles').create({ values: { name: roleName, snippets: original } });
    const admin = await app.db.getRepository('users').create({ values: { roles: ['admin'] } });
    adminAgent = await app.agent().login(admin);
  });

  afterEach(async () => {
    await app.destroy();
  });

  async function readSnippets() {
    return (await app.db.getRepository('roles').findOne({ filterByTk: roleName })).get('snippets') as string[];
  }

  it('changes plugin exclusions atomically and rejects a stale or invalid edit', async () => {
    const save = (values: unknown) =>
      adminAgent.resource('roles').setPluginPermissions({ filterByTk: roleName, values });
    const values = { add: ['!pm.backups'], remove: [], expected: ['!pm.v1-only'] };
    const saved = await save(values);
    expect(saved.status).toBe(200);
    expect(new Set(saved.body.data)).toEqual(new Set([...original, '!pm.backups']));
    expect(app.acl.can({ role: roleName, resource: 'backups', action: 'list' })).toBeNull();
    expect(app.acl.can({ role: roleName, resource: 'backupSettings', action: 'get' })).toBeTruthy();
    const stale = await save({ ...values, add: ['!pm.logger.logger'] });
    expect(stale.status).toBe(409);
    for (const invalid of ['pm', '!pm', '!pm.*', 'pm.users', '!ui.*']) {
      expect((await save({ ...values, add: [invalid] })).status).toBe(400);
    }
    const user = await app.db.getRepository('users').create({ values: { roles: ['member'] } });
    const other = await app.agent().login(user);
    expect((await other.resource('roles').setPluginPermissions({ filterByTk: roleName, values })).status).toBe(403);
    expect(new Set(await readSnippets())).toEqual(new Set([...original, '!pm.backups']));
    const switched = await save({
      add: ['!pm.backups.settings'],
      remove: ['!pm.backups'],
      expected: ['!pm.v1-only', '!pm.backups'],
    });
    expect(switched.status).toBe(200);
    expect(new Set(await readSnippets())).toEqual(new Set([...original, '!pm.backups.settings']));
    expect(app.acl.can({ role: roleName, resource: 'backups', action: 'list' })).toBeTruthy();
    expect(app.acl.can({ role: roleName, resource: 'backupSettings', action: 'get' })).toBeNull();
  });

  it('honors existing exclusions per role without converting old navigation grants to action grants', async () => {
    const roles = app.db.getRepository('roles');
    const user = await app.db.getRepository('users').create({ values: { roles: [roleName] } });
    const client = await app.agent().login(user, roleName);
    for (const [deny, resource, action] of [
      ['pm.users-permissions', 'users', 'list'],
      ['pm.auth', 'authenticators', 'create'],
      ['pm.notification', 'notificationChannels', 'create'],
      ['pm.backups.list', 'backups', 'list'],
      ['pm.verification', 'verifiers', 'list'],
      ['pm.environment', 'environmentVariables', 'create'],
      ['pm.logger', 'logger', 'list'],
      ['pm.logger.index', 'logger', 'list'],
      ['pm.api-keys.index', 'apiKeys', 'list'],
      ['pm.file-manager.index', 'storages', 'list'],
    ]) {
      const snippets = ['pm.*', '!' + deny];
      await roles.update({ filterByTk: roleName, values: { snippets } });
      expect(app.acl.can({ role: roleName, resource, action }), deny).toBeNull();
      expect(await readSnippets()).toEqual(snippets);
    }
    await roles.update({ filterByTk: roleName, values: { snippets: ['pm.logger', 'pm.environment'] } });
    expect(app.acl.can({ role: roleName, resource: 'logger', action: 'list' })).toBeNull();
    expect(app.acl.can({ role: roleName, resource: 'environmentVariables', action: 'create' })).toBeNull();
    await roles.update({ filterByTk: roleName, values: { snippets: ['pm.logger.logger'] } });
    expect(app.acl.can({ role: roleName, resource: 'logger', action: 'list' })).toBeTruthy();
    await roles.update({ filterByTk: roleName, values: { snippets: ['pm.*', '!pm.logger.index'] } });
    const check = await client.resource('roles').check();
    expect(check.body.data.snippets).toContain('!pm.logger.logger');
    expect((await client.resource('logger').list()).status).toBe(403);
  });

  it('uses the list exclusion with an older server grant and never rewrites either role', async () => {
    await adminAgent.resource('roles').setSystemRoleMode({ values: { roleMode: SystemRoleMode.allowUseUnion } });
    const roles = app.db.getRepository('roles');
    const rules = ['pm.*', '!pm.backups.list', '!pm.backups.settings'];
    await roles.update({ filterByTk: roleName, values: { snippets: rules } });
    await roles.create({ values: { name: 'second', snippets: ['pm.*', '!pm.backups'] } });
    const user = await app.db.getRepository('users').create({ values: { roles: [roleName, 'second'] } });
    const combined = await app.agent().login(user, UNION_ROLE_KEY);
    const check = async () => (await combined.resource('roles').check()).body.data.snippets;
    expect(await check()).toEqual(expect.arrayContaining(['!pm.backups', '!pm.backups.list']));
    expect(await check()).not.toContain('!pm.backups.settings');
    await roles.update({ filterByTk: 'second', values: { snippets: ['pm.backups'] } });
    const result = await check();
    expect(result).not.toContain('!pm.backups');
    expect(result).not.toContain('!pm.backups.list');
    expect(result).toContain('!pm.backups.settings');
    expect(await readSnippets()).toEqual(rules);
    expect((await roles.findOne({ filterByTk: 'second' })).get('snippets')).toEqual(['pm.backups']);
  });

  it('merges the shared migration grant without rewriting old tab restrictions', async () => {
    const name = 'pm.migration-manager';
    const actions = ['migrationFiles:list', 'migrationRules:list', 'migrationLogs:list'];
    app.acl.registerSnippet({ name, actions });
    const roles = app.db.getRepository('roles');
    const group = '!' + name;
    const tabs = [group + '.list', group + '.settings', group + '.logs'];
    const rules = ['pm.*', group];
    await roles.update({ filterByTk: roleName, values: { snippets: rules } });
    await roles.create({ values: { name: 'second', snippets: ['pm.*', tabs[0]] } });
    await adminAgent.resource('roles').setSystemRoleMode({ values: { roleMode: SystemRoleMode.allowUseUnion } });
    const user = await app.db.getRepository('users').create({ values: { roles: [roleName, 'second'] } });
    const combined = await app.agent().login(user, UNION_ROLE_KEY);
    const check = async () => (await combined.resource('roles').check()).body.data.snippets;
    for (const action of actions) {
      expect(app.acl.getRole(roleName).snippetAllowed(action)).toBe(false);
      expect(app.acl.getRole('second').snippetAllowed(action)).toBe(false);
    }
    const partial = await check();
    expect(partial).toEqual(expect.arrayContaining([group, tabs[0]]));
    expect(partial).not.toContain(tabs[1]);
    expect(partial).not.toContain(tabs[2]);
    for (const grant of [name, 'pm.*']) {
      const snippets = [grant, tabs[2]];
      await roles.update({ filterByTk: 'second', values: { snippets } });
      const merged = await check();
      expect(merged).not.toContain(group);
      expect(merged).not.toContain(tabs[0]);
      expect(merged).not.toContain(tabs[1]);
      expect(merged).toContain(tabs[2]);
      for (const action of actions) expect(app.acl.getRole('second').snippetAllowed(action)).toBe(true);
      expect((await roles.findOne({ filterByTk: 'second' })).get('snippets')).toEqual(snippets);
    }
    expect(await readSnippets()).toEqual(rules);
  });

  it('merges an exact public forms grant including the detail unless the granting role excludes it', async () => {
    await app.pm.enable(['public-forms']);
    await adminAgent.resource('roles').setSystemRoleMode({ values: { roleMode: SystemRoleMode.allowUseUnion } });
    const roles = app.db.getRepository('roles');
    const rules = ['pm.*', '!pm.public-forms.index'];
    await roles.update({ filterByTk: roleName, values: { snippets: rules } });
    await roles.create({ values: { name: 'second' } });
    const user = await app.db.getRepository('users').create({ values: { roles: [roleName, 'second'] } });
    const combined = await app.agent().login(user, UNION_ROLE_KEY);
    const details = ['!pm.public-forms/:name', '!pm.public-forms.:name'];
    for (const exclusion of [[], ...details.map((rule) => [rule])]) {
      const snippets = ['pm.public-forms', ...exclusion];
      await roles.update({ filterByTk: 'second', values: { snippets } });
      const result = (await combined.resource('roles').check()).body.data.snippets;
      expect(result).not.toContain('!pm.public-forms');
      expect(result).not.toContain('!pm.public-forms.index');
      for (const detail of details) expect(result.includes(detail)).toBe(!!exclusion.length);
      expect((await roles.findOne({ filterByTk: 'second' })).get('snippets')).toEqual(snippets);
    }
    expect(await readSnippets()).toEqual(rules);
  });

  it('resolves old exclusions before combining active roles and leaves single-role selection unchanged', async () => {
    await adminAgent.resource('roles').setSystemRoleMode({ values: { roleMode: SystemRoleMode.allowUseUnion } });
    const roles = app.db.getRepository('roles');
    await roles.update({
      filterByTk: roleName,
      values: { snippets: ['pm.*', '!pm.logger.index', '!pm.users-permissions'] },
    });
    await roles.create({ values: { name: 'second', snippets: ['pm.*', '!pm.logger', '!pm.users'] } });
    const user = await app.db.getRepository('users').create({ values: { roles: [roleName, 'second'] } });
    const combined = await app.agent().login(user, UNION_ROLE_KEY);
    const denied = await combined.resource('roles').check();
    expect(denied.body.data.snippets).toEqual(expect.arrayContaining(['!pm.logger.logger', '!pm.users']));
    expect((await combined.resource('logger').list()).status).toBe(403);
    await roles.update({ filterByTk: 'second', values: { snippets: ['pm.*'] } });
    expect((await combined.resource('roles').check()).body.data.snippets).not.toContain('!pm.logger.logger');
    expect((await combined.resource('logger').list()).status).toBe(200);
    const single = await app.agent().login(user, roleName);
    expect((await single.resource('logger').list()).status).toBe(403);
    expect((await single.resource('roles').check()).body.data.role).toBe(roleName);
  });

  it('shows only effective exact grants alongside a wildcard role in either order', async () => {
    await adminAgent.resource('roles').setSystemRoleMode({ values: { roleMode: SystemRoleMode.allowUseUnion } });
    const roles = app.db.getRepository('roles');
    await roles.create({ values: { name: 'second' } });
    const user = await app.db.getRepository('users').create({ values: { roles: [roleName, 'second'] } });
    const combined = await app.agent().login(user, UNION_ROLE_KEY);
    const logger = ['!pm.logger', '!pm.logger.index', '!pm.logger.logger'];
    for (const [wildcard, exact] of [
      [roleName, 'second'],
      ['second', roleName],
    ]) {
      const denyLog = wildcard === roleName ? '!pm.logger.index' : '!pm.logger.logger';
      const rules = ['pm.*', denyLog, '!pm.users-permissions', '!pm.routes', '!pm.unrelated'];
      await roles.update({ filterByTk: wildcard, values: { snippets: rules } });
      const grants = ['pm.logger.logger', 'pm.users', 'pm.routes', '!pm.routes.mobile'];
      await roles.update({ filterByTk: exact, values: { snippets: grants } });
      const check = await combined.resource('roles').check();
      for (const deny of [...logger, '!pm.users-permissions', '!pm.users', '!pm.routes', '!pm.routes.desktop']) {
        expect(check.body.data.snippets).not.toContain(deny);
      }
      expect(check.body.data.snippets).toEqual(
        expect.arrayContaining(['!pm.acl.roles', '!pm.departments', '!pm.routes.mobile', '!pm.unrelated']),
      );
      expect((await combined.resource('logger').list()).status).toBe(200);
      const single = await app.agent().login(user, wildcard);
      expect((await single.resource('roles').check()).body.data.snippets).toEqual(expect.arrayContaining(logger));
      expect((await single.resource('logger').list()).status).toBe(403);
      expect(await readSnippets()).toEqual(wildcard === roleName ? rules : grants);

      for (const snippets of [['pm.logger'], ['pm.logger.logger', '!pm.logger'], ['pm.logger.logger', '!pm.*']]) {
        await roles.update({ filterByTk: exact, values: { snippets } });
        expect((await combined.resource('roles').check()).body.data.snippets).toEqual(expect.arrayContaining(logger));
        expect((await combined.resource('logger').list()).status).toBe(403);
      }
    }
  });

  it('preserves current plugin permissions and v1 routes when changing a system switch repeatedly', async () => {
    const page = await app.db
      .getRepository('desktopRoutes')
      .create({ values: { type: 'page', title: 'V1', children: [{ type: 'tabs', title: 'V1 tab', hidden: true }] } });
    const routes = await app.db
      .getRepository('desktopRoutes')
      .find({ filter: { $or: [{ id: page.id }, { parentId: page.id }] } });
    await app.db
      .getRepository<BelongsToManyRepository>('roles.desktopRoutes', roleName)
      .add(routes.map((route) => route.id));
    const before = (await app.db.getRepository('roles.desktopRoutes', roleName).find()).map((route) => route.id).sort();
    const agent = adminAgent;
    await agent.resource('roles.snippets', roleName).add({ values: ['!pm.logger'] });
    await agent.resource('roles.snippets', roleName).remove({ values: ['!pm.logger'] });
    for (let i = 0; i < 2; i++) {
      const response = await agent.resource('roles').setSystemSnippet({
        filterByTk: roleName,
        values: { snippet: 'ui.*', enabled: false, snippets: ['!pm.logger'], desktopRoutes: [] },
      });
      expect(response.status).toBe(200);
      expect(new Set(await readSnippets())).toEqual(
        new Set(['!ui.*', 'pm', 'pm.*', '!app', '!pm.v1-only', 'custom.v1']),
      );
      expect(new Set(response.body.data)).toEqual(new Set(await readSnippets()));
      expect(
        (await app.db.getRepository('roles.desktopRoutes', roleName).find()).map((route) => route.id).sort(),
      ).toEqual(before);
    }
    const response = await agent
      .resource('roles')
      .setSystemSnippet({ filterByTk: roleName, values: { snippet: 'ui.*', enabled: true } });
    expect(response.status).toBe(200);
    expect(new Set(await readSnippets())).toEqual(new Set(original));
  });

  it('keeps unchanged permissions untouched on a no-op save', async () => {
    const before = await app.db.getRepository('roles').findOne({ filterByTk: roleName });
    const response = await adminAgent
      .resource('roles')
      .setSystemSnippet({ filterByTk: roleName, values: { snippet: 'ui.*', enabled: true } });
    expect(response.status).toBe(200);
    expect(new Set(await readSnippets())).toEqual(new Set(original));
    const after = await app.db.getRepository('roles').findOne({ filterByTk: roleName });
    expect(after.get('updatedAt')).toEqual(before.get('updatedAt'));
  });

  it('rejects invalid system switches without changing permissions', async () => {
    for (const values of [
      { snippet: 'pm.v1-only', enabled: true },
      { snippet: 'ui.*', enabled: 'false' },
      { enabled: true },
    ]) {
      const response = await adminAgent.resource('roles').setSystemSnippet({ filterByTk: roleName, values });
      expect(response.status).toBe(400);
      expect(new Set(await readSnippets())).toEqual(new Set(original));
    }
    const response = await adminAgent
      .resource('roles')
      .setSystemSnippet({ filterByTk: 'missing-role', values: { snippet: 'app', enabled: true } });
    expect(response.status).toBe(404);
  });

  it('does not allow a role without role-management access to change system permissions', async () => {
    const user = await app.db.getRepository('users').create({ values: { roles: ['member'] } });
    const agent = await app.agent().login(user);
    const response = await agent
      .resource('roles')
      .setSystemSnippet({ filterByTk: roleName, values: { snippet: 'ui.*', enabled: true } });
    expect(response.status).toBe(403);
    expect(new Set(await readSnippets())).toEqual(new Set(original));
  });
});
