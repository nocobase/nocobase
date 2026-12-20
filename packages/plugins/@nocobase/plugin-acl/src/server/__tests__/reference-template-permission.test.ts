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

const templates = '!pm.ui-templates.templates';
const reference = '!pm.ui-templates.reference-v1';
const inherited = '!pm.ui-templates.inherited-v1';
const legacy = '!pm.ui-schema-storage.block-templates';
const migrationName = '20261220193500-unify-ui-template-permissions';

it('preserves the visible UI templates switch independently of the Classic tabs', async () => {
  const app = await createMockServer({ plugins: ['nocobase'], acl: true, registerActions: true });
  try {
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
      '!pm.ui-templates/inherited-v1/:key',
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
        const expected = [scope, ...keep, ...(exclusions.includes(templates) ? [templates] : [])];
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
      const targetUid = 'target-' + key;
      await app.db
        .getRepository('flowModels')
        .create({ values: { uid: targetUid, options: { use: 'TableBlockModel' } } });
      const modern = await agent.resource('flowModelTemplates').create({ values: { uid: key, name: key, targetUid } });
      expect(modern.status).toBe(status);
      expect(!!(await app.db.getRepository('flowModelTemplates').findOne({ filterByTk: key }))).toBe(status === 200);
      expect((await resource.create({ values: { key, name: key } })).status).toBe(status);
      expect(!!(await app.db.getRepository('uiSchemaTemplates').findOne({ filterByTk: key }))).toBe(status === 200);
      expect((await agent.resource('blockTemplates').list()).status).toBe(status);
      expect((await agent.resource('flowModelTemplateUsages').list()).status).toBe(status);
    };
    // Old V2 saved only the main exclusion when the user unchecked UI templates.
    await check(['on1'], 403);
    // Both Classic tabs were denied, but the main switch was checked.
    await check(['on6'], 200);
    await check(['on7'], 403);
    await check(['off0'], 403);
    await check(['on1', 'on7'], 403);
    await check(['on1', 'off0'], 403);
    await check(['on7', 'on6'], 200);

    // Turning plugin configuration back on must honor the converted choice.
    for (const name of ['off1', 'off6']) {
      const response = await admin.resource('roles').setSystemSnippet({
        filterByTk: name,
        values: { snippet: 'pm.*', enabled: true },
      });
      expect(response.status).toBe(200);
      await check([name], name === 'off1' ? 403 : 200);
    }
  } finally {
    await app.destroy();
  }
});

it('recognizes a fully unchecked early Classic group and removes retired entries only once', async () => {
  const app = await createMockServer({ plugins: ['nocobase'], acl: true, registerActions: true });
  try {
    const roles = app.db.getRepository('roles');
    const old = ['!pm.ui-templates', '!pm.ui-templates.block', '!pm.ui-templates.popup'];
    const editor = '!pm.ui-templates/inherited-v1/:key';
    const keep = ['!pm.ui-templates.extension', '!pm.ui-templates.block.extra', '!ui.*'];
    const cases: [string, string[], string[]][] = [
      ['group', ['pm.*', ...old, reference, inherited], ['pm.*', templates]],
      ['all', ['!pm.*', ...old, reference, inherited, editor], ['!pm.*', templates]],
      ['both', ['pm.*', ...old, templates, reference, inherited], ['pm.*', templates]],
      ['previousReference', ['pm.*', ...old, legacy, inherited], ['pm.*', templates]],
      ['reselected', ['pm.*', ...old], ['pm.*']],
      ['partial', ['pm.*', ...old, reference], ['pm.*']],
      ['hidden', ['pm.*', editor], ['pm.*']],
      ['v2', ['pm.*', templates], ['pm.*', templates]],
    ];
    for (const [name, before] of cases) {
      await roles.create({ values: { name, snippets: [...before, ...keep] } });
    }
    await app.pm.disable('block-template');
    const { afterLoad } = await app.pm.get('acl').loadMigrations();
    const migration = afterLoad.find((item) => item.name.startsWith(migrationName));
    await migration.up();
    await migration.up();
    await app.pm.enable('block-template');
    for (const [name, , expected] of cases) {
      const saved = (await app.db.getRepository('roles').findOne({ filterByTk: name })).get('snippets') as string[];
      expect([...saved].sort(), name).toEqual([...expected, ...keep].sort());
      for (const resource of ['flowModelTemplates', 'uiSchemaTemplates', 'blockTemplates']) {
        expect(!!app.acl.can({ role: name, resource, action: 'create' }), name).toBe(
          expected.includes('pm.*') && !expected.includes(templates),
        );
      }
    }
  } finally {
    await app.destroy();
  }
});
