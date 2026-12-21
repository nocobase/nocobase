/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { Application } from '../Application';
import axios from 'axios';
import MockAdapter from 'axios-mock-adapter';

describe('PluginSettingsManager', () => {
  let app: Application;

  const test = {
    title: 'test title',
    Component: () => null,
  };

  const test1 = {
    title: 'test1 title',
    Component: () => null,
  };

  const test2 = {
    title: 'test2 title',
    Component: () => null,
  };

  beforeAll(() => {
    const mock = new MockAdapter(axios);
    mock.onGet('pm:listEnabled').reply(200, {
      data: [],
    });
  });

  beforeEach(() => {
    app = new Application({});
  });

  it('basic use', () => {
    const name = 'test';

    app.pluginSettingsManager.add(name, test);

    const settingRes = { ...test, name };
    const getRes = {
      ...test,
      name,
      label: test.title,
      path: '/admin/settings/test',
      isAllow: true,
      aclSnippet: 'pm.test',
      key: name,
      children: undefined,
    };
    expect(app.pluginSettingsManager.getSetting('test')).toMatchObject(settingRes);
    expect(app.pluginSettingsManager.get('test')).toMatchObject(getRes);
    expect(app.pluginSettingsManager.hasAuth('test')).toBeTruthy();
    const list = app.pluginSettingsManager.getList();
    expect(list.length).toBe(1);
    expect(list[0]).toMatchObject(getRes);
  });

  it('constructor init', () => {
    const app = new Application({
      pluginSettings: {
        test: test,
      },
    });
    const name = 'test';
    const settingRes = { ...test, name };
    expect(app.pluginSettingsManager.getSetting('test')).toMatchObject(settingRes);
  });

  it('multi', () => {
    app.pluginSettingsManager.add('test1', test1);
    app.pluginSettingsManager.add('test2', test2);
    expect(app.pluginSettingsManager.get('test1')).toMatchObject(test1);
    expect(app.pluginSettingsManager.get('test2')).toMatchObject(test2);
    const list = app.pluginSettingsManager.getList();
    expect(list.length).toBe(2);
    expect(list[0]).toMatchObject(test1);
    expect(list[1]).toMatchObject(test2);
  });

  it('nested', () => {
    app.pluginSettingsManager.add('test1', test1);
    app.pluginSettingsManager.add('test1.test2', test2);
    expect(app.pluginSettingsManager.get('test1')).toMatchObject(test1);
    expect(app.pluginSettingsManager.get('test1.test2')).toMatchObject(test2);
    expect(app.pluginSettingsManager.get('test1').children.length).toBe(1);
    expect(app.pluginSettingsManager.get('test1').children[0]).toMatchObject(test2);
  });

  it('children should be sorted in asc order', () => {
    const test3 = {
      title: 'test3 title',
      sort: 2,
      Component: () => null,
    };

    const test4 = {
      title: 'test4 title',
      sort: 1,
      Component: () => null,
    };

    app.pluginSettingsManager.add('test1', test1);
    app.pluginSettingsManager.add('test1.test2', test2);
    app.pluginSettingsManager.add('test1.test3', test3);
    app.pluginSettingsManager.add('test1.test4', test4);

    expect(app.pluginSettingsManager.get('test1').children.length).toBe(3);
    expect(app.pluginSettingsManager.get('test1').children.map((item) => item.name)).toEqual([
      'test1.test2',
      'test1.test4',
      'test1.test3',
    ]);
  });

  it('remove', () => {
    app.pluginSettingsManager.add('test1', test1);
    app.pluginSettingsManager.add('test1.test2', test2);

    app.pluginSettingsManager.remove('test1');
    expect(app.pluginSettingsManager.get('test1')).toBeFalsy();
    expect(app.pluginSettingsManager.get('test1.test2')).toBeFalsy();
    expect(app.pluginSettingsManager.getList().length).toBe(0);
  });

  it('has', () => {
    app.pluginSettingsManager.add('test', test);
    expect(app.pluginSettingsManager.has('test')).toBeTruthy();
    expect(app.pluginSettingsManager.has('test1')).toBeFalsy();
  });

  it('acl', () => {
    app.pluginSettingsManager.setAclSnippets(['!pm.test']);
    app.pluginSettingsManager.add('test', test);

    expect(app.pluginSettingsManager.get('test')).toBeFalsy();
    expect(app.pluginSettingsManager.hasAuth('test')).toBeFalsy();
    expect(app.pluginSettingsManager.has('test')).toBeFalsy();

    expect(app.pluginSettingsManager.get('test', false)).toMatchObject({
      ...test,
      isAllow: false,
    });
    expect(app.pluginSettingsManager.getList(false).length).toBe(1);
    expect(app.pluginSettingsManager.getList(false)[0]).toMatchObject({
      ...test,
      isAllow: false,
    });
  });

  it.each([
    ['extension', 'pm.extension'],
    ['users-permissions', 'pm.users-permissions'],
    ['auth', 'pm.auth'],
    ['notification-manager', 'pm.notification'],
    ['security', 'pm.security'],
    ['app-supervisor', 'pm.app-supervisor'],
    ['email-manager', 'pm.mail.setting'],
  ])('shows %s only when a visible tab is allowed', (name, aclSnippet) => {
    const manager = app.pluginSettingsManager;
    manager.add(name, { title: name, aclSnippet });
    manager.add(name + '.first', { ...test1, aclSnippet: 'pm.first' });
    manager.add(name + '.second', { ...test2, aclSnippet: 'pm.second' });

    manager.setAclSnippets(['pm.*', '!' + aclSnippet, '!pm.first']);
    expect(manager.has(name)).toBe(true);
    expect(manager.getList()[0].children.map((child) => child.name)).toEqual([name + '.second']);
    expect(manager.get(name + '.first')).toBeNull();

    manager.setAclSnippets(['pm.*', '!pm.first', '!pm.second']);
    expect(manager.has(name)).toBe(false);
    expect(manager.getList()).toEqual([]);
    expect(manager.get(name, false).children).toHaveLength(2);

    manager.setAclSnippets(['!pm.*']);
    expect(manager.getList()).toEqual([]);
  });

  it('handles unavailable and hidden children without leaving a blank menu', () => {
    const manager = app.pluginSettingsManager;
    manager.add('security', { title: 'Security' });
    manager.add('security.hidden', { ...test1, hidden: true });
    expect(manager.getList()).toEqual([]);
    manager.add('security.visible', test2);
    expect(manager.has('security')).toBe(true);
    manager.remove('security.visible');
    expect(manager.getList()).toEqual([]);
    manager.add('security.visible', test2);
    expect(manager.getList()).toHaveLength(1);
  });

  it.each(['ai', 'backups', 'version-control', 'custom'])('respects an independent %s group permission', (name) => {
    const manager = app.pluginSettingsManager;
    manager.add(name, { title: name });
    manager.add(name + '.tab', test1);
    manager.setAclSnippets(['pm.*', '!pm.' + name]);
    expect(manager.getList()).toEqual([]);
  });

  it('keeps the permission of a menu with its own page', () => {
    const manager = app.pluginSettingsManager;
    manager.add('security', test);
    manager.add('security.tab', test1);
    manager.setAclSnippets(['pm.*', '!pm.security']);
    expect(manager.has('security')).toBe(false);
  });

  it('no acl', () => {
    app.pluginSettingsManager.setAclSnippets(['!pm.*']);

    app.pluginSettingsManager.add('test', test);
    expect(app.pluginSettingsManager.get('test')).toBeFalsy();
    expect(app.pluginSettingsManager.hasAuth('test')).toBeFalsy();
    expect(app.pluginSettingsManager.has('test')).toBeFalsy();
  });

  it('getAclSnippet()', () => {
    app.pluginSettingsManager.add('test1', test1);
    app.pluginSettingsManager.add('test2', {
      ...test2,
      aclSnippet: 'any.string',
    });
    expect(app.pluginSettingsManager.getAclSnippet('test1')).toBe('pm.test1');
    expect(app.pluginSettingsManager.getAclSnippet('test2')).toBe('any.string');
  });

  it('getAclSnippets()', () => {
    app.pluginSettingsManager.add('test', test);
    app.pluginSettingsManager.add('test1', test1);

    expect(app.pluginSettingsManager.getAclSnippets()).toEqual(['pm.test', 'pm.test1']);
  });

  it('getRouteName()', () => {
    app.pluginSettingsManager.add('test1', test1);
    app.pluginSettingsManager.add('test1.test2', test2);
    expect(app.pluginSettingsManager.getRouteName('test1')).toBe('admin.settings.test1');
    expect(app.pluginSettingsManager.getRouteName('test1.test2')).toBe('admin.settings.test1.test2');
  });

  it('getRoutePath()', () => {
    app.pluginSettingsManager.add('test1', test1);
    app.pluginSettingsManager.add('test1.test2', test2);
    expect(app.pluginSettingsManager.getRoutePath('test1')).toBe('/admin/settings/test1');
    expect(app.pluginSettingsManager.getRoutePath('test1.test2')).toBe('/admin/settings/test1/test2');
  });

  it('router', () => {
    app.pluginSettingsManager.add('test1', test1);
    app.pluginSettingsManager.add('test1.test2', test2);
    expect(app.router.getRoutesTree()[0]).toMatchInlineSnapshot(`
      {
        "children": undefined,
        "element": <Component />,
        "handle": {
          "path": "*",
        },
        "id": "not-found",
        "path": "*",
      }
    `);
  });

  it('When icon is a string, it will be converted to the Icon component', () => {
    const name = 'test';
    const icon = 'test-icon';
    app.pluginSettingsManager.add(name, {
      ...test,
      icon,
    });
    expect(app.pluginSettingsManager.get(name).icon).toMatchInlineSnapshot(`
      <Icon
        type="test-icon"
      />
    `);
  });
});
