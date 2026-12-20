/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { mergeRole } from '@nocobase/acl';
import { createMockServer } from '@nocobase/test';
import Migration from '../migrations/20261220132200-backups-settings-permission';

describe('backup manager permissions', () => {
  it('keeps old list exclusions and restricts both tabs when the group is disabled', async () => {
    const app = await createMockServer({ plugins: ['nocobase'], acl: true, registerActions: true });
    try {
      await app.pm.enable('backups');
      const roles = app.db.getRepository('roles');
      const group = '!pm.backups';
      const list = '!pm.backups.list';
      const settings = '!pm.backups.settings';
      const cases: [string, string[], string[], boolean, boolean][] = [
        ['legacy', ['pm.*', group], ['pm.*', group, list], false, false],
        ['both', ['pm.*', group, settings], ['pm.*', group, settings, list], false, false],
        ['off', ['!pm.*', group], ['!pm.*', group, list], false, false],
        ['listOnly', ['pm.*', settings], ['pm.*', settings], true, false],
        ['settingsOnly', ['pm.*', list], ['pm.*', list], false, true],
        ['neither', ['pm.*', list, settings], ['pm.*', list, settings], false, false],
        ['allTabs', ['pm.*'], ['pm.*'], true, true],
      ];
      for (const [name, snippets] of cases) {
        await roles.create({ values: { name, snippets: [...snippets, '!pm.vendor'] } });
      }
      const context = {
        app,
        db: app.db,
        sequelize: app.db.sequelize,
        queryInterface: app.db.sequelize.getQueryInterface(),
      };
      const migration = new Migration(context);
      await migration.up();
      await migration.up();
      for (const [name, , expected, canList, canConfigure] of cases) {
        const role = await roles.findOne({ filterByTk: name });
        expect([...(role.get('snippets') as string[])].sort(), name).toEqual([...expected, '!pm.vendor'].sort());
        const can = (resource: string, action: string) => !!app.acl.can({ role: name, resource, action });
        expect(can('backups', 'list'), name).toBe(canList);
        expect(can('backups', 'create'), name).toBe(canList);
        expect(can('backup', 'list'), name).toBe(canList);
        expect(can('backupSettings', 'get'), name).toBe(canConfigure);
        expect(can('backupSettings', 'update'), name).toBe(canConfigure);
      }

      const combined = (names: string[]) => mergeRole(app.acl.getRoles(names)).snippets;
      expect(combined(['legacy', 'listOnly'])).toContain(settings);
      expect(combined(['legacy', 'settingsOnly'])).toContain(list);
      expect(combined(['listOnly', 'settingsOnly'])).not.toContain(list);
      expect(combined(['listOnly', 'settingsOnly'])).not.toContain(settings);
      expect(app.acl.getRole('neither').snippets).toContain(group);

      await roles.update({ filterByTk: 'legacy', values: { snippets: ['pm.*', group] } });
      expect(app.acl.can({ role: 'legacy', resource: 'backups', action: 'list' })).toBeNull();
      expect(app.acl.can({ role: 'legacy', resource: 'backupSettings', action: 'get' })).toBeNull();
      await roles.update({ filterByTk: 'legacy', values: { snippets: ['pm.*'] } });
      expect(app.acl.can({ role: 'legacy', resource: 'backups', action: 'list' })).toBeTruthy();
      expect(app.acl.can({ role: 'legacy', resource: 'backupSettings', action: 'get' })).toBeTruthy();
    } finally {
      await app.destroy();
    }
  });
});
