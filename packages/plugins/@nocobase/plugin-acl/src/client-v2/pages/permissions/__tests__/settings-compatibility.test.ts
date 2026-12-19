/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { describe, expect, it } from 'vitest';
import { getPluginPermissions, type Setting } from '../../../../common/plugin-permissions';
import { resolveSettingsSnippets, settingName } from '../../../../common/settings-snippets';

function row(menu: Setting, rules: string[]) {
  return getPluginPermissions([menu], rules).children[0];
}

function toggle(menu: Setting, rules: string[], child?: string) {
  const parent = row(menu, rules);
  const target = child ? parent.children.find((item) => item.key === child) : parent;
  const { add, remove } = target.toggle();
  return [...rules.filter((rule) => !remove.includes(rule)), ...add];
}

const original = [
  'pm.*',
  '!pm',
  '!pm.custom',
  '!pm.data-source-manager.graph-collection-manager',
  '!pm.ui-templates.reference-v1',
];

describe('editing the same plugin in classic and V2', () => {
  it.each([
    ['api-keys', 'pm.api-keys.configuration', 'pm.api-keys.configuration', 'pm.api-keys.index'],
    ['environment', 'pm.environment', 'pm.environment-variables', 'pm.environment.index'],
    ['file-manager', 'pm.file-manager.storages', 'pm.file-manager.storages', 'pm.file-manager.index'],
    ['localization', 'pm.localization.localization', 'pm.localization.localization', 'pm.localization.index'],
    ['locale-tester', 'pm.locale-tester', 'pm.locale-tester', 'pm.locale-tester.index'],
    ['logger', 'pm.logger', 'pm.logger', 'pm.logger.index'],
    ['map', 'pm.map.configuration', 'pm.map.configuration', 'pm.map.index'],
    ['public-forms', 'pm.public-forms', 'pm.public-forms', 'pm.public-forms.index'],
    ['verification', 'pm.verification.verifiers', 'pm.verification', 'pm.verification.verifiers'],
    ['data-source-manager', 'pm.data-source-manager*', 'pm.data-source-manager*', 'pm.data-source-manager'],
  ])('restores %s in either direction, including legacy exclusions', (key, classicName, v2Name, pageName) => {
    const classic = { key, aclSnippet: classicName };
    const v2 = { key, aclSnippet: v2Name, children: [{ key: key + '.index', aclSnippet: pageName }] };
    for (const [first, second] of [
      [classic, v2],
      [v2, classic],
    ]) {
      const denied = toggle(first, original);
      expect(row(second, denied).checked).toBe(false);
      expect(denied.slice(original.length)).toEqual(['!' + settingName(classicName)]);
      const effective = resolveSettingsSnippets(denied);
      for (const name of [classicName, v2Name, pageName]) expect(effective.has('!' + name)).toBe(true);
      expect(toggle(second, denied)).toEqual(original);
      for (const name of [classicName, v2Name, pageName]) {
        const legacy = [...original, '!' + name];
        expect(row(first, legacy).checked).toBe(false);
        expect(toggle(first, legacy)).toEqual(original);
      }
    }
  });

  it.each([
    ['backups', 'pm.backups', 'pm.backups.settings'],
    ['version-control', 'pm.version-control', 'pm.version-control.settings'],
  ])('preserves the independently granted %s settings when the list is denied', (key, list, settings) => {
    const menu = {
      key,
      aclSnippet: list,
      children: [
        { key: 'list', aclSnippet: list },
        { key: 'settings', aclSnippet: settings },
      ],
    };
    const settingsOnly = [...original, '!' + list];
    expect(row(menu, settingsOnly).indeterminate).toBe(true);
    expect(row(menu, settingsOnly).children.map((c) => c.checked)).toEqual([false, true]);
    expect(resolveSettingsSnippets(settingsOnly).has('!' + settings)).toBe(false);
    const none = toggle(menu, settingsOnly, 'settings');
    expect(row(menu, none).checked).toBe(false);
    expect(row(menu, none).indeterminate).toBe(false);
    expect(toggle(menu, none, 'settings')).toEqual(settingsOnly);
    const current = { ...menu, children: [{ key: 'list', aclSnippet: list + '.list' }, menu.children[1]] };
    const disabled = [...original, '!' + list + '.list'];
    for (const version of [menu, current]) {
      expect(toggle(version, original, 'list')).toEqual(disabled);
      expect(row(version, disabled).children.map((c) => c.checked)).toEqual([false, true]);
      expect(toggle(version, settingsOnly, 'list')).toEqual(original);
      expect(toggle(version, disabled, 'list')).toEqual(original);
    }
    expect(resolveSettingsSnippets(disabled)).toEqual(resolveSettingsSnippets(settingsOnly));
  });

  it('uses one migration permission and preserves historical tab exclusions until explicitly edited', () => {
    const key = 'migration-manager';
    const name = 'pm.migration-manager';
    const tabs = [name + '.list', name + '.settings', name + '.logs'];
    const menu = {
      key,
      aclSnippet: name,
      children: [
        { key: key + '.list', aclSnippet: name },
        { key: key + '.rules', aclSnippet: tabs[1] },
        { key: key + '.logs', aclSnippet: tabs[2] },
      ],
    };
    const disabled = [...original, '!' + name];
    const allTabs = tabs.map((tab) => '!' + tab);
    expect(toggle(menu, original)).toEqual(disabled);
    expect(row(menu, disabled)).toMatchObject({ checked: false, indeterminate: false, children: undefined });
    expect(resolveSettingsSnippets(disabled)).toEqual(new Set([...disabled, ...allTabs]));
    for (const exclusions of [[], ...allTabs.map((rule) => [rule]), allTabs.slice(1), allTabs]) {
      const rules = [...original, ...exclusions];
      const partial = exclusions.length > 0 && exclusions.length < allTabs.length;
      expect(row(menu, rules)).toMatchObject({
        checked: !exclusions.length,
        indeterminate: partial,
        children: undefined,
      });
      const effective = resolveSettingsSnippets(rules);
      for (const tab of allTabs) expect(effective.has(tab)).toBe(exclusions.includes(tab));
      expect(effective.has('!' + name)).toBe(exclusions.includes(allTabs[0]));
      const other = { key: 'mobile', aclSnippet: 'pm.mobile' };
      expect(getPluginPermissions([menu, other], rules).children[1].toggle()).toEqual({
        add: ['!pm.mobile'],
        remove: [],
      });
      expect(getPluginPermissions([other], rules).toggle()).toEqual({ add: ['!pm.mobile'], remove: [] });
      if (exclusions.length) {
        expect(toggle(menu, rules)).toEqual(original);
        expect(getPluginPermissions([menu], rules).toggle()).toEqual({ add: [], remove: exclusions });
      }
      expect(toggle(menu, [...disabled, ...exclusions])).toEqual(original);
    }
  });

  it.each(['desktop', 'mobile'])('preserves a legacy %s route exclusion until the route row is edited', (layout) => {
    const classic = {
      key: 'routes',
      aclSnippet: 'pm.routes',
      children: [{ key: 'routes.desktop', aclSnippet: 'pm.routes.desktop' }],
    };
    const v2 = {
      ...classic,
      children: [
        { key: 'routes.index', aclSnippet: 'pm.routes', aclSnippetAliases: ['pm.routes.desktop'] },
        { key: 'routes.mobile', aclSnippet: 'pm.routes', aclSnippetAliases: ['pm.routes.mobile'] },
      ],
    };
    const partial = [...original, '!pm.routes.' + layout];
    const both = [...original, '!pm.routes.desktop', '!pm.routes.mobile'];
    for (const menu of [classic, v2]) {
      expect(row(menu, partial)).toMatchObject({ checked: false, indeterminate: true, children: undefined });
      expect(row(menu, both)).toMatchObject({ checked: false, indeterminate: false });
      const other = getPluginPermissions([menu, { key: 'mobile', aclSnippet: 'pm.mobile' }], partial).children[1];
      expect(other.toggle()).toEqual({ add: ['!pm.mobile'], remove: [] });
      expect(toggle(menu, partial)).toEqual(original);
      expect(toggle(menu, both)).toEqual(original);
      expect(toggle(menu, original)).toEqual([...original, '!pm.routes']);
      expect(toggle(menu, [...original, '!pm.routes', '!pm.routes.mobile'])).toEqual(original);
    }
    expect(resolveSettingsSnippets(partial).has('!pm.routes')).toBe(false);
  });

  it('shares one mobile row across clients without exposing or resetting the retired client', () => {
    const menu = { key: 'mobile', aclSnippet: 'pm.mobile', title: 'Mobile (deprecated)' };
    const retired = { key: 'mobile-client', aclSnippet: 'pm.mobile-client' };
    const options = { title: 'Mobile', available: true };
    const rules = [...original, '!pm.mobile-client.app', '!pm.mobile'];
    for (const settings of [[retired], [retired, menu], [menu, { ...menu, key: 'mobile.index' }]]) {
      const all = getPluginPermissions(settings, rules, options);
      expect(all.children).toHaveLength(1);
      expect(all.children[0]).toMatchObject({ key: 'mobile', title: 'Mobile', checked: false });
      expect(all.toggle()).toEqual({ add: [], remove: ['!pm.mobile'] });
    }
    expect(getPluginPermissions([retired], rules).children).toBeUndefined();
  });

  it.each([
    ['pm.users-permissions', 'pm.users', 'pm.departments', 'pm.spaces.configuration'],
    [
      'pm.security',
      'pm.security.token-policy',
      'pm.password-policy.password-policy',
      'pm.ip-restriction.ip-restriction-config',
    ],
    ['pm.auth', 'pm.auth.authenticators', 'pm.two-factor-authentication'],
    ['pm.notification', 'pm.notification.channels', 'pm.notification.templates'],
    ['pm.ai', 'pm.ai.employees', 'pm.ai.knowledgeBase', 'pm.ai.vectorStore'],
  ])('preserves unregistered children of %s when a plugin returns', (group, visible, ...missing) => {
    const menu = { key: group, aclSnippet: group, children: [{ key: visible, aclSnippet: visible }] };
    const restored = { ...menu, children: [...menu.children, ...missing.map((key) => ({ key, aclSnippet: key }))] };
    const selected = (rules: string[]) => row(restored, rules).children.map((child) => child.checked);

    expect(row(menu, original).children).toBeUndefined();
    const enabled = toggle(menu, [...original, '!' + group]);
    expect(selected(enabled)).toEqual([true, ...missing.map(() => false)]);
    expect(enabled).toEqual(expect.arrayContaining(original));
    const disabled = toggle(menu, original);
    expect(selected(disabled)).toEqual([false, ...missing.map(() => true)]);
    expect(toggle(menu, disabled)).toEqual(original);
    const explicit = [...original, '!' + missing[0]];
    expect(toggle(menu, toggle(menu, explicit))).toEqual(explicit);
  });

  it('keeps independent classic templates and the install switch out of common toggles', () => {
    const templates = {
      key: 'ui-templates',
      aclSnippet: 'pm.ui-templates.templates',
      children: [
        { key: 'ui-templates.block', aclSnippet: 'pm.ui-templates.templates' },
        { key: 'ui-templates.reference-v1', aclSnippet: 'pm.ui-templates.reference-v1' },
      ],
    };
    const disabled = toggle(templates, original);
    expect(toggle(templates, disabled)).toEqual(original);
    const all = getPluginPermissions([{ key: 'plugin-manager', aclSnippet: 'pm' }, templates], ['pm', 'pm.*']);
    expect(all.children[0]).toMatchObject({ checked: true, disabled: true });
    expect(all.toggle().add).toEqual(['!pm.ui-templates.templates', '!pm.ui-templates.reference-v1']);
  });

  it.each(['!pm.public-forms/:name', '!pm.public-forms.:name'])(
    'restores public forms with the old %s rule',
    (detail) => {
      const classic = { key: 'public-forms', aclSnippet: 'pm.public-forms' };
      const form = {
        ...classic,
        children: [
          { key: 'public-forms.index', aclSnippet: 'pm.public-forms.index' },
          { key: 'public-forms.:name', title: false, hidden: true, aclSnippet: 'pm.public-forms.:name' },
        ],
      };
      const partial = [...original, detail];
      const denied = [...original, '!pm.public-forms', detail];
      for (const [first, second] of [
        [classic, form],
        [form, classic],
      ]) {
        expect(row(first, partial)).toMatchObject({ checked: false, indeterminate: true, children: undefined });
        expect(row(first, denied)).toMatchObject({ checked: false, indeterminate: false });
        const other = getPluginPermissions([first, { key: 'mobile', aclSnippet: 'pm.mobile' }], partial).children[1];
        expect(other.toggle()).toEqual({ add: ['!pm.mobile'], remove: [] });
        for (const rules of [partial, denied, [...denied, '!pm.public-forms.index']]) {
          const restored = toggle(first, rules);
          expect(restored).toEqual(original);
          expect(row(second, restored).checked).toBe(true);
          expect(toggle(second, restored)).toEqual([...original, '!pm.public-forms']);
        }
      }
    },
  );
});
