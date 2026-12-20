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

it('removes obsolete verification exclusions without changing verifier access', async () => {
  const app = await createMockServer({ plugins: ['nocobase'], acl: true, registerActions: true });
  try {
    if (app.pm.get('verification')?.enabled) await app.pm.disable('verification');
    const roles = app.db.getRepository('roles');
    const dataRoles = app.db.getRepository('dataSourcesRoles');
    const menu = '!pm.verification';
    const providers = '!pm.verification.providers';
    const verificators = '!pm.verification.verificators';
    const page = '!pm.verification.verifiers';
    const unrelated = ['!pm.verification.providers.custom', '!pm.vendor'];
    const cases = [
      { name: 'allowed', snippets: ['pm.*'], expected: ['pm.*'], allowed: true },
      { name: 'menuOnly', snippets: ['pm.*', menu], expected: ['pm.*'], allowed: true },
      { name: 'providersOnly', snippets: ['pm.*', providers], expected: ['pm.*'], allowed: true },
      { name: 'verificatorsOnly', snippets: ['pm.*', verificators], expected: ['pm.*'], allowed: true },
      { name: 'pageOnly', snippets: ['pm.*', page], expected: ['pm.*', page], allowed: false },
      {
        name: 'obsolete',
        snippets: ['pm.*', menu, providers, verificators, ...unrelated],
        expected: ['pm.*', ...unrelated],
        allowed: true,
      },
      {
        name: 'denied',
        snippets: ['pm.*', menu, providers, verificators, page, ...unrelated],
        expected: ['pm.*', page, ...unrelated],
        allowed: false,
      },
      {
        name: 'disabled',
        snippets: ['!pm.*', '!ui.*', providers, verificators, page],
        expected: ['!pm.*', '!ui.*', page],
        allowed: false,
      },
    ];
    for (const { name, snippets } of cases) {
      await roles.create({ values: { name, snippets } });
    }
    const filter = { roleName: 'denied', dataSourceKey: 'main' };
    const strategy = { actions: ['view:own'] };
    await dataRoles.update({ filter, values: { strategy } });

    const { afterLoad } = await app.pm.get('acl').loadMigrations();
    const migrations = afterLoad.filter((item) =>
      item.name.startsWith('20261220170500-verification-settings-permission'),
    );
    expect(migrations).toHaveLength(1);
    await migrations[0].up();
    await migrations[0].up();

    for (const { name, expected } of cases) {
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
    expect(combined(['obsolete', 'denied'])).not.toContain(page);
    expect(combined(['pageOnly', 'denied'])).toContain(page);
  } finally {
    await app.destroy();
  }
});
