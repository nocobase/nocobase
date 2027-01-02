/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import type { ExtendedAgent, MockServer } from '@nocobase/test';
import type PluginFlowEngineServer from '../plugin';
import { createFlowEngineMockServer } from './test-utils';

type Settings = Record<string, unknown>;

describe('access to the SQL of charts', () => {
  let app: MockServer;
  let root: ExtendedAgent;
  let memberA: ExtendedAgent;
  let memberB: ExtendedAgent;
  const pages: Record<string, { id: number; tabId: number }> = {};

  const loginAs = async (username: string, roles: string[], current = roles[0]) =>
    app
      .agent()
      .login(await app.db.getRepository('users').create({ values: { username, password: '123456', roles } }), current);

  const createRole = (name: string) =>
    app.db.getRepository('roles').create({
      values: { name, allowNewMenu: false, snippets: ['!ui.*', '!pm', '!pm.*'], strategy: { actions: [] } },
    });

  const grantPage = (role: string, page: string) =>
    root.post(`/roles/${role}/desktopRoutes:add`).send([pages[page].id]);

  async function createPage(name: string) {
    const response = await root.resource('desktopRoutes').create({
      values: {
        type: 'flowPage',
        title: name,
        uiLayouts: ['admin-layout-model'],
        schemaUid: `page-${name}`,
        children: [{ type: 'tabs', uiLayouts: ['admin-layout-model'], schemaUid: `tab-${name}`, hidden: true }],
      },
    });
    const { id } = response.body.data;
    const tab = await app.db.getRepository('desktopRoutes').findOne({ filter: { schemaUid: `tab-${name}` } });
    pages[name] = { id, tabId: tab.get('id') };
    await root.resource('flowModels').save({
      values: {
        uid: `grid-${name}`,
        use: 'BlockGridModel',
        parentId: `tab-${name}`,
        subKey: 'grid',
        subType: 'object',
      },
    });
  }

  async function saveModel(uid: string, use: string, parentId?: string, settings: Settings = {}) {
    const parent = parentId ? { parentId, subKey: 'items', subType: 'array' } : {};
    const response = await root.resource('flowModels').save({ values: { uid, use, ...settings, ...parent } });
    expect(response.status).toBe(200);
  }

  async function saveChart(uid: string, parentId?: string) {
    await saveModel(uid, 'ChartBlockModel', parentId);
    await saveSql(uid);
  }

  const saveSql = (uid: string) => root.resource('flowSql').save({ values: { uid, sql: 'select 1 as n' } });

  /** A template with one chart. Returns the settings that refer to it. */
  async function createTemplate(name: string) {
    await saveModel(`${name}-target`, 'ViewActionModel');
    await saveChart(`${name}-chart`, `${name}-target`);
    const response = await root.resource('flowModelTemplates').create({
      values: { uid: name, name, type: 'popup', targetUid: `${name}-target`, useModel: 'ViewActionModel' },
    });
    expect(response.status).toBe(200);
    return { popupTemplateUid: name, uid: `${name}-target` };
  }

  /** Both requests that lead to the result of the SQL have to give the same answer. */
  async function statusOf(agent: ExtendedAgent, uid: string) {
    const bind = await agent.resource('flowSql').getBind({ uid });
    const run = await agent.resource('flowSql').runById({ values: { uid, type: 'selectRows' } });
    expect(bind.status).toBe(run.status);
    return run.status;
  }

  beforeAll(async () => {
    app = await createFlowEngineMockServer({
      registerActions: true,
      acl: true,
      plugins: [
        'error-handler',
        'field-sort',
        'users',
        'auth',
        'acl',
        'data-source-main',
        'data-source-manager',
        'collection-tree',
        'system-settings',
        'ui-schema-storage',
        'flow-engine',
        'client',
        'ui-templates',
        'ui-layout',
      ],
    });
    root = await app
      .agent()
      .login(await app.db.getRepository('users').findOne({ filter: { 'roles.name': 'root' } }), 'root');
    await createRole('a');
    await createRole('b');
    await createPage('a');
    await createPage('b');
    await grantPage('a', 'a');
    await grantPage('b', 'b');
    memberA = await loginAs('member-a', ['a']);
    memberB = await loginAs('member-b', ['b']);
  }, 60000);

  afterAll(async () => {
    await app.destroy();
  });

  async function expectOnlyPageA(uid: string) {
    expect(await statusOf(memberA, uid)).toBe(200);
    expect(await statusOf(memberB, uid)).toBe(403);
    expect(await statusOf(root, uid)).toBe(200);
  }

  it('requires the permission for the page of the chart', async () => {
    await saveChart('chart', 'grid-a');
    await expectOnlyPageA('chart');
  });

  it('uses one menu query per action for a page chart and nested registered templates', async () => {
    await saveChart('direct', 'grid-a');
    const inner = await createTemplate('inner');
    const outer = await createTemplate('outer');
    await saveModel('show-inner', 'ViewActionModel', outer.uid, {
      stepParams: { popupSettings: { openView: inner } },
    });
    await saveModel('show-outer', 'ViewActionModel', 'grid-a', {
      stepParams: { popupSettings: { openView: outer } },
    });
    await saveModel('js-block', 'JSBlockModel', 'grid-b');
    await saveSql('js-block');
    await saveSql('custom-sql');

    const queries: string[] = [];
    const { sequelize } = app.db;
    sequelize.addHook('afterQuery', 'chart-access-reads', (_, query) => {
      const { sql } = query as { sql?: string };
      if (/flow_?model|desktop_?route|ui_?layout/i.test(sql) && !/flow_?sql/i.test(sql)) queries.push(sql);
    });
    try {
      for (const uid of ['direct', 'inner-chart', 'js-block', 'custom-sql']) {
        const count = uid === 'direct' || uid === 'inner-chart' ? 1 : 0;
        queries.length = 0;
        expect((await memberA.resource('flowSql').getBind({ uid })).status).toBe(200);
        expect(queries).toHaveLength(count);
        queries.length = 0;
        expect((await memberA.resource('flowSql').runById({ values: { uid, type: 'selectRows' } })).status).toBe(200);
        expect(queries).toHaveLength(count);
      }
    } finally {
      sequelize.removeHook('afterQuery', 'chart-access-reads');
    }
    expect(await statusOf(memberB, 'inner-chart')).toBe(403);
  });

  it('loads parameters and results from the requested UID when several queries are saved', async () => {
    await saveSql('first');
    const uid = 'second';
    await saveModel(uid, 'ChartBlockModel', 'grid-b');
    await root.resource('flowSql').save({ values: { uid, sql: 'select 9 as n where 9 = {{ctx.user.id}}' } });
    const bind = await memberB.resource('flowSql').getBind({ uid });
    expect(bind.body.data.bind).toEqual({ __var1: '{{ctx.user.id}}' });
    const run = await memberB.resource('flowSql').runById({ values: { uid, type: 'selectRows', bind: { __var1: 9 } } });
    expect(run.body.data).toEqual([{ n: 9 }]);
    expect(await statusOf(memberA, uid)).toBe(403);
  });

  it('includes charts in popups', async () => {
    await saveModel('button', 'ViewActionModel', 'grid-a');
    await saveChart('popup-chart', 'button');
    await expectOnlyPageA('popup-chart');
  });

  it('follows changes of the page permissions at once', async () => {
    await saveChart('late-chart', 'grid-a');
    await createRole('late');
    const late = await loginAs('late', ['late']);
    expect(await statusOf(late, 'late-chart')).toBe(403);
    await grantPage('late', 'a');
    expect(await statusOf(late, 'late-chart')).toBe(200);
    await root.post('/roles/late/desktopRoutes:remove').send([pages.a.id, pages.a.tabId]);
    expect(await statusOf(late, 'late-chart')).toBe(403);
  });

  it('accepts any of the combined roles of a user', async () => {
    await saveChart('union-chart', 'grid-a');
    await root.resource('roles').setSystemRoleMode({ values: { roleMode: 'allow-use-union' } });
    const both = await loginAs('both', ['a', 'b'], '__union__');
    expect(await statusOf(both, 'union-chart')).toBe(200);
    await root.resource('roles').setSystemRoleMode({ values: { roleMode: 'default' } });
  });

  it('restricts a visible tab separately', async () => {
    await root.resource('desktopRoutes').create({
      values: {
        type: 'tabs',
        title: 'Finance',
        uiLayouts: ['admin-layout-model'],
        schemaUid: 'tab-finance',
        parentId: pages.a.id,
      },
    });
    await root.resource('flowModels').save({
      values: {
        uid: 'grid-finance',
        use: 'BlockGridModel',
        parentId: 'tab-finance',
        subKey: 'grid',
        subType: 'object',
      },
    });
    await saveChart('finance-chart', 'grid-finance');
    expect(await statusOf(memberA, 'finance-chart')).toBe(403);
    const tab = await app.db.getRepository('desktopRoutes').findOne({ filter: { schemaUid: 'tab-finance' } });
    await root.post('/roles/a/desktopRoutes:add').send([tab.get('id')]);
    expect(await statusOf(memberA, 'finance-chart')).toBe(200);
  });

  it('does not require the permission for a hidden tab that was added later', async () => {
    await app.db.getRepository('rolesDesktopRoutes').destroy({ filter: { desktopRouteId: pages.a.tabId } });
    await expectOnlyPageA('chart');
  });

  it('follows recorded template usages, but not copies', async () => {
    const block = await createTemplate('block');
    const useTemplate = { templateUid: 'block', targetUid: block.uid };
    await saveModel('reference', 'ReferenceBlockModel', 'grid-a', {
      stepParams: { referenceSettings: { useTemplate: { ...useTemplate, mode: 'reference' } } },
    });
    await saveModel('copy', 'ReferenceBlockModel', 'grid-b', {
      stepParams: { referenceSettings: { useTemplate: { ...useTemplate, mode: 'copy' } } },
    });
    await expectOnlyPageA('block-chart');
  });

  it.each<[string, string, (popup: Settings) => Settings]>([
    [
      'calendar',
      'CalendarBlockModel',
      (popup) => ({ stepParams: { calendarSettings: { eventPopupSettings: popup } } }),
    ],
    ['kanban', 'KanbanBlockModel', (popup) => ({ stepParams: { kanbanSettings: { popup } } })],
    ['gantt', 'GanttBlockModel', (popup) => ({ stepParams: { ganttSettings: { eventPopupSettings: popup } } })],
    [
      'event-flow',
      'TableBlockModel',
      (popup) => ({ flowRegistry: { flow1: { steps: { open: { use: 'openView', defaultParams: popup } } } } }),
    ],
  ])('finds the popup template of a %s', async (name, use, settingsOf) => {
    await saveModel(`${name}-block`, use, 'grid-a', settingsOf(await createTemplate(name)));
    await expectOnlyPageA(`${name}-chart`);
  });

  it('finds a popup of another page that is opened by its uid', async () => {
    await saveModel('shared-popup', 'ViewActionModel', 'grid-b');
    await saveChart('shared-chart', 'shared-popup');
    expect(await statusOf(memberA, 'shared-chart')).toBe(403);
    await saveModel('opener', 'ViewActionModel', 'grid-a', {
      stepParams: { popupSettings: { openView: { uid: 'shared-popup', mode: 'drawer' } } },
    });
    expect(await statusOf(memberA, 'shared-chart')).toBe(200);
    expect(await statusOf(memberB, 'shared-chart')).toBe(200);
    const plugin = app.pm.get('flow-engine') as PluginFlowEngineServer;
    const routes = await plugin.findChartRoutes(['shared-chart']);
    expect(routes.get('shared-chart').sort()).toEqual([String(pages.a.id), String(pages.b.id)].sort());
    await root.resource('flowModels').destroy({ filterByTk: 'opener' });
    expect(await statusOf(memberA, 'shared-chart')).toBe(403);
    expect(await statusOf(memberB, 'shared-chart')).toBe(200);
  });

  it('restricts a chart as soon as it is moved to a page', async () => {
    await saveChart('moved-chart');
    expect(await statusOf(memberB, 'moved-chart')).toBe(200);
    await root.resource('flowModels').attach({
      uid: 'moved-chart',
      parentId: 'grid-a',
      subKey: 'items',
      subType: 'array',
    });
    await expectOnlyPageA('moved-chart');
  });

  it('does not restrict SQL of RunJS and charts that are on no page', async () => {
    await saveSql('report');
    await saveChart('todo-chart');
    expect(await statusOf(memberB, 'report')).toBe(200);
    expect(await statusOf(memberB, 'todo-chart')).toBe(200);
  });

  it('rejects filters instead of a uid', async () => {
    for (const uid of [{ $eq: 'chart' }, ['chart'], undefined]) {
      const run = await memberB.resource('flowSql').runById({ values: { uid, type: 'selectRows' } });
      const bind = await memberB.resource('flowSql').getBind({ uid });
      expect([run.status, bind.status]).toEqual([400, 400]);
    }
  });

  it('tells other plugins where a chart is shown', async () => {
    const plugin = app.pm.get('flow-engine') as PluginFlowEngineServer;
    const routes = await plugin.findChartRoutes(['report', 'todo-chart', 'chart', 'gantt-chart']);
    expect(routes.has('report')).toBe(false);
    expect(routes.get('todo-chart')).toEqual([]);
    expect(routes.get('chart')).toContain(String(pages.a.id));
    expect(routes.get('gantt-chart')).toContain(String(pages.a.id));
  });

  it('follows nested popups through a referenced form grid without treating copies as references', async () => {
    await saveModel('fields', 'FormGridModel');
    await saveModel('open-one', 'ViewActionModel', 'fields');
    await saveModel('open-two', 'ViewActionModel', 'open-one');
    await saveModel('open-three', 'ViewActionModel', 'open-two');
    await saveChart('nested', 'open-three');
    const settings = { templateUid: 'fields-template', targetUid: 'fields' };
    await root.resource('flowModelTemplates').create({
      values: {
        uid: 'fields-template',
        name: 'Fields',
        type: 'block',
        targetUid: 'fields',
        useModel: 'FormGridModel',
      },
    });
    for (const [page, mode] of [
      ['a', 'reference'],
      ['b', 'copy'],
    ]) {
      await saveModel('fields-' + page, 'ReferenceFormGridModel', 'grid-' + page, {
        stepParams: { referenceSettings: { useTemplate: { ...settings, mode } } },
      });
    }
    await expectOnlyPageA('nested');
  });

  it('requires an accessible group and enabled mobile layout for a nested mobile chart', async () => {
    const mobile = 'mobile-layout-model';
    const routes = app.db.getRepository('desktopRoutes');
    const group = await routes.create({
      values: { type: 'group', title: 'Mobile', schemaUid: 'mobile-group', uiLayouts: [mobile] },
    });
    const page = await routes.create({
      values: { type: 'flowPage', parentId: group.id, title: 'Details', schemaUid: 'm-page', uiLayouts: [mobile] },
    });
    const tab = await routes.create({
      values: { type: 'tabs', parentId: page.id, hidden: true, schemaUid: 'm-tab', uiLayouts: [mobile] },
    });
    await root
      .resource('flowModels')
      .save({ values: { uid: 'm-grid', use: 'BlockGridModel', parentId: 'm-tab', subKey: 'grid', subType: 'object' } });
    let parent = 'm-grid';
    for (let i = 0; i < 3; i++) {
      await saveModel('popup-' + i, 'ViewActionModel', parent);
      await root.resource('flowModels').save({
        values: {
          uid: 'child-' + i,
          use: 'MobileChildPageModel',
          parentId: 'popup-' + i,
          subKey: 'page',
          subType: 'object',
        },
      });
      parent = 'child-' + i;
    }
    await saveChart('m-report', parent);
    await root.post('/roles/a/desktopRoutes:add').send([group.id, page.id, tab.id]);
    await expectOnlyPageA('m-report');
    await app.db.getRepository('rolesDesktopRoutes').destroy({ filter: { roleName: 'a', desktopRouteId: group.id } });
    expect(await statusOf(memberA, 'm-report')).toBe(403);
    await root.post('/roles/a/desktopRoutes:add').send([group.id]);
    await app.db.getRepository('uiLayouts').update({ filter: { uid: mobile }, values: { enabled: false } });
    expect(await statusOf(memberA, 'm-report')).toBe(403);
  });
});
