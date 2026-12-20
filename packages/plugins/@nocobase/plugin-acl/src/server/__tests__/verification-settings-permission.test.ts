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

it('cleans up the old verification menu exclusion without changing verifier access', async () => {
  const app = await createMockServer({ plugins: ['nocobase'], acl: true, registerActions: true });
  try {
    if (app.pm.get('verification')?.enabled) await app.pm.disable('verification');
    const roles = app.db.getRepository('roles');
    const dataRoles = app.db.getRepository('dataSourcesRoles');
    const menu = '!pm.verification';
    const page = '!pm.verification.verifiers';
    const cases = [
      { name: 'allowed', snippets: ['pm.*'], allowed: true },
      { name: 'menuOnly', snippets: ['pm.*', menu], allowed: true },
      { name: 'pageOnly', snippets: ['pm.*', page], allowed: false },
      { name: 'both', snippets: ['pm.*', menu, page], allowed: false },
      { name: 'disabled', snippets: ['!pm.*', '!ui.*', menu, page], allowed: false },
      {
        name: 'other',
        snippets: ['pm.*', menu, '!pm.verification.providers', '!pm.verification.verificators', '!pm.vendor'],
        allowed: true,
      },
    ];
    for (const { name, snippets } of cases) {
      await roles.create({ values: { name, snippets } });
    }
    const filter = { roleName: 'both', dataSourceKey: 'main' };
    const strategy = { actions: ['view:own'] };
    await dataRoles.update({ filter, values: { strategy } });

    const { afterLoad } = await app.pm.get('acl').loadMigrations();
    const migrations = afterLoad.filter((item) =>
      item.name.startsWith('20261220170500-verification-settings-permission'),
    );
    expect(migrations).toHaveLength(1);
    await migrations[0].up();
    await migrations[0].up();

    for (const { name, snippets } of cases) {
      const expected = snippets.filter((key) => key !== menu);
      const role = await roles.findOne({ filterByTk: name });
      expect(role.get('snippets'), name).toEqual(expected.sort());
      expect(app.acl.getRole(name).snippets, name).toEqual(new Set(expected));
    }
    expect((await dataRoles.findOne({ filter })).get('strategy')).toEqual(strategy);

    await app.pm.enable('verification');
    for (const { name, allowed } of cases) {
      const can = (resource: string, action: string) => !!app.acl.can({ role: name, resource, action });
      expect(can('verifiers', 'list'), name).toBe(allowed);
      expect(can('verifiers', 'create'), name).toBe(allowed);
      expect(can('smsOTPProviders', 'list'), name).toBe(allowed);
    }
    const combined = (names: string[]) => mergeRole(app.acl.getRoles(names)).snippets;
    expect(combined(['menuOnly', 'both'])).not.toContain(page);
    expect(combined(['pageOnly', 'both'])).toContain(page);
  } finally {
    await app.destroy();
  }
});
