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

it('uses the main switch of the installed version even when Classic tabs are missing or stale', async () => {
  const app = await createMockServer({ plugins: ['nocobase'], acl: true, registerActions: true });
  try {
    const parent = '!pm.ui-templates';
    const old = [parent, '!pm.ui-templates.block', '!pm.ui-templates.popup'];
    const group = ['pm.*', ...old, reference, inherited];
    const blocks = ['pm.*', '!pm.block-templates', '!pm.block-templates.reference', '!pm.block-templates.inherited'];
    const editor = '!pm.ui-templates/inherited-v1/:key';
    const keep = ['!pm.ui-templates.extension', '!pm.ui-templates.block.extra', '!ui.*'];
    const denied = ['pm.*', templates];
    const cases: [string, string, string[], string[]][] = [
      // V2 can re-enable the main switch without removing any of the old Classic exclusions.
      ['group', '2.0.62', group, denied],
      ['reselected', '2.2.62', group, ['pm.*']],
      ['disabledPlugin', '2.0.62', ['pm.*', ...old], denied],
      ['partial', '2.0.62', ['pm.*', parent, '!pm.ui-templates.popup', reference, inherited], denied],
      ['parentOnly', '2.0.62', ['pm.*', parent], denied],
      ['tabsOnly', '2.0.62', ['pm.*', reference, inherited], ['pm.*']],
      ['all', '2.0.62', ['!pm.*', ...old, reference, inherited, editor], ['!pm.*', templates]],
      ['both', '2.2.62', [...group, templates], denied],
      ['previousReference', '2.0.62', ['pm.*', ...old, legacy, inherited], denied],
      ['hidden', '2.2.62', ['pm.*', editor], ['pm.*']],
      ['v2', '2.2.62', denied, denied],
      ['beforeAlpha', '2.1.0-alpha.46', group, denied],
      ['afterAlpha', '2.1.0-alpha.47', group, ['pm.*']],
      ['beforeBeta', '2.1.0-beta.44', group, denied],
      ['afterBeta', '2.1.0-beta.45', group, ['pm.*']],
      ['stable', '2.1.0', group, ['pm.*']],
      ['oldBlocks', '1.9.74', blocks, denied],
      ['beforeMove', '2.0.0-alpha.56', blocks, denied],
      ['afterMove', '2.0.0-alpha.57', blocks, ['pm.*']],
      ['newParent', '2.0.0-alpha.57', group, denied],
      ['original', '1.6.38', ['pm.*', legacy], denied],
      ['bothEntries', '1.6.0-alpha.30', blocks, denied],
      ['hiddenOriginal', '1.6.0-alpha.31', ['pm.*', legacy], ['pm.*']],
      ['originalBeta', '1.7.0-beta.8', ['pm.*', legacy], denied],
      ['replacementBeta', '1.7.0-beta.9', ['pm.*', legacy], ['pm.*']],
    ];
    await app.pm.disable('block-template');
    const { afterLoad } = await app.pm.get('acl').loadMigrations();
    const previous = afterLoad.find((item) => item.name.startsWith('20261220185100-reference-template-permission'));
    const migration = afterLoad.find((item) => item.name.startsWith(migrationName));
    for (const [name, version, before] of cases) {
      await app.version.update(version);
      await app.db.getRepository('roles').create({ values: { name, snippets: [...before, ...keep] } });
      await previous.up();
      await migration.up();
    }
    await app.version.update();
    await migration.up();
    await app.pm.enable('block-template');
    for (const [name, , , expected] of cases) {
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
