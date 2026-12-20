/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { createMockServer } from '@nocobase/test';
import { UI_TEMPLATE_PERMISSION_MARKER, UNION_ROLE_KEY } from '../constants';
import { SystemRoleMode } from '../enum';

const templates = '!pm.ui-templates.templates';
const reference = '!pm.ui-templates.reference-v1';
const inherited = '!pm.ui-templates.inherited-v1';
const legacy = '!pm.ui-schema-storage.block-templates';
const migrationName = '20261220193500-unify-ui-template-permissions';

it('grants the shared switch if any previous template permission was granted', async () => {
  const app = await createMockServer({ plugins: ['nocobase'], acl: true, registerActions: true });
  try {
    // Simulate a database installed before the three switches were combined.
    await app.db.getRepository('migrations').destroy({ filterByTk: UI_TEMPLATE_PERMISSION_MARKER });
    const roles = app.db.getRepository('roles');
    const keep = ['!pm', '!ui.*', '!pm.ui-templates.extension'];
    const cases = [
      [],
      [templates],
      [reference],
      [inherited],
      [templates, reference],
      [templates, inherited],
      [reference, inherited],
      [templates, reference, inherited],
    ];
    for (const [index, exclusions] of cases.entries()) {
      for (const scope of ['pm.*', '!pm.*']) {
        const name = (scope === 'pm.*' ? 'on' : 'off') + index;
        await roles.create({ values: { name, snippets: [scope, ...exclusions, ...keep] } });
      }
    }
    const retired = [
      '!pm.block-templates',
      '!pm.block-templates.reference',
      '!pm.block-templates.inherited',
      '!pm.block-templates/:key',
      '!pm.block-templates/inherited/:key',
    ];
    await roles.create({
      values: { name: 'legacy', snippets: ['pm.*', templates, inherited, legacy, reference, ...retired] },
    });
    const filter = { roleName: 'legacy', dataSourceKey: 'main' };
    const strategy = { actions: ['view:own'] };
    await app.db.getRepository('dataSourcesRoles').update({ filter, values: { strategy } });
    const { afterLoad } = await app.pm.get('acl').loadMigrations();
    const previous = afterLoad.find((item) => item.name.startsWith('20261220185100-reference-template-permission'));
    const migration = afterLoad.find((item) => item.name.startsWith(migrationName));
    await previous.up();
    await previous.up();
    const normalized = (await roles.findOne({ filterByTk: 'legacy' })).get('snippets') as string[];
    expect([...normalized].sort()).toEqual(['pm.*', templates, inherited, reference, ...retired].sort());
    await migration.up();
    await migration.up();

    for (const [index, exclusions] of cases.entries()) {
      for (const scope of ['pm.*', '!pm.*']) {
        const name = (scope === 'pm.*' ? 'on' : 'off') + index;
        const expected = [scope, ...keep, ...(exclusions.length === 3 ? [templates] : [])];
        const stored = (await roles.findOne({ filterByTk: name })).get('snippets');
        expect([...(stored as string[])].sort(), name).toEqual(expected.sort());
        expect(app.acl.getRole(name).snippets, name).toEqual(new Set(expected));
      }
    }
    expect((await roles.findOne({ filterByTk: 'legacy' })).get('snippets')).toEqual([templates, 'pm.*']);
    expect((await app.db.getRepository('dataSourcesRoles').findOne({ filter })).get('strategy')).toEqual(strategy);

    const users = app.db.getRepository('users');
    const admin = await app.agent().login(await users.create({ values: { roles: ['admin'] } }), 'admin');
    await admin.resource('roles').setSystemRoleMode({ values: { roleMode: SystemRoleMode.allowUseUnion } });
    const check = async (names: string[], status: number) => {
      const user = await users.create({ values: { roles: names } });
      const agent = await app.agent().login(user, names.length > 1 ? UNION_ROLE_KEY : names[0]);
      const resource = agent.resource('uiSchemaTemplates');
      expect((await resource.list()).status).toBe(200);
      const key = names.join('-');
      expect((await resource.create({ values: { key, name: key } })).status).toBe(status);
      expect(!!(await app.db.getRepository('uiSchemaTemplates').findOne({ filterByTk: key }))).toBe(status === 200);
      expect((await agent.resource('blockTemplates').list()).status).toBe(status);
      expect((await agent.resource('flowModelTemplateUsages').list()).status).toBe(status);
    };
    await check(['on1'], 200);
    await check(['on7'], 403);
    await check(['off0'], 403);
    await check(['legacy', 'on7'], 403);
    await check(['on7', 'on6'], 200);

    // Turning plugin configuration back on must honor the converted choice.
    for (const name of ['off1', 'off7']) {
      const response = await admin.resource('roles').setSystemSnippet({
        filterByTk: name,
        values: { snippet: 'pm.*', enabled: true },
      });
      expect(response.status).toBe(200);
      await check([name], name === 'off1' ? 200 : 403);
    }
  } finally {
    await app.destroy();
  }
});

it('keeps a single denial on the first upgrade of a fresh install, including with Classic templates disabled', async () => {
  const app = await createMockServer({ plugins: ['nocobase'], acl: true, registerActions: true });
  try {
    const name = 'disabled';
    const snippets = [templates, 'pm.*'];
    await app.db.getRepository('roles').create({ values: { name, snippets } });
    await app.pm.disable('block-template');
    const { afterLoad } = await app.pm.get('acl').loadMigrations();
    const migration = afterLoad.find((item) => item.name.startsWith(migrationName));
    await migration.up();
    await app.pm.enable('block-template');
    expect((await app.db.getRepository('roles').findOne({ filterByTk: name })).get('snippets')).toEqual(snippets);
    expect(app.acl.can({ role: name, resource: 'uiSchemaTemplates', action: 'create' })).toBeNull();
    expect(app.acl.can({ role: name, resource: 'blockTemplates', action: 'create' })).toBeNull();
  } finally {
    await app.destroy();
  }
});
