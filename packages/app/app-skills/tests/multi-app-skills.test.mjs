import { readFile, readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { expect, it } from 'vitest';

const root = fileURLToPath(new URL('../skills/', import.meta.url));

it('leaves commercial multi-app guidance to its owning plugin', async () => {
  const names = await readdir(root);
  expect(
    names.filter((name) => name.startsWith('nocobase-multi-app-')),
  ).toEqual([]);
  const entry = await readFile(
    `${root}/nocobase-app-development/SKILL.md`,
    'utf8',
  );
  expect(entry).not.toMatch(/\.\.\/nocobase-multi-app-/u);
  expect(entry).toContain('nocobase-app-upgrade');
});

it('guides new and upgrading apps to the core notification API', async () => {
  const development = await readFile(
    root + 'nocobase-app-development/SKILL.md',
    'utf8',
  );
  const upgrade = await readFile(
    root + 'nocobase-app-upgrade/references/notification-upgrade.md',
    'utf8',
  );
  expect(development).not.toContain('send({ idempotencyKey, messages })');
  for (const text of [development, upgrade]) {
    expect(text).toContain(
      'send({ template, to, data, source, idempotencyKey })',
    );
    expect(text).toContain('sendDirect(');
  }
  for (const route of ['templates', 'dispatches'])
    expect(upgrade).toContain('/api/notifications/' + route + '/');
});
