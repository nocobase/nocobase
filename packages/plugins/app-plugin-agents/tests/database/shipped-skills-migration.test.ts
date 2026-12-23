import path from 'node:path';

import { describeMigration } from '@nocobase/app-testing/server';
import { expect } from 'vitest';

const at = new Date('2026-12-20T00:00:00Z');

describeMigration('202612230001_ag_shipped_skills', {
  sources: [
    {
      packageName: '@nocobase/app-plugin-agents',
      directory: path.resolve(import.meta.dirname, '../../database/migrations'),
    },
  ],
  before: async ({ connection }) => {
    await connection.query
      .insertInto('agSkills')
      .values({
        id: 's1',
        slug: 'leads',
        name: 'leads',
        description: 'Leads',
        currentVersion: 1,
        createdAt: at,
        updatedAt: at,
      })
      .execute();
    await connection.query
      .insertInto('agSkillVersions')
      .values({
        id: 'v1',
        skillId: 's1',
        version: 1,
        name: 'leads',
        description: 'Leads',
        content: 'Body',
        manifest: '[]',
        contentHash: 'a'.repeat(64),
        createdAt: at,
      })
      .execute();
  },
  up: async ({ connection, expectCollection }) => {
    await expectCollection('agShippedSkills').toHaveField('appliedHash');
    expect(
      await connection.repository('agSkillVersions').findMany({
        select: (s) => s.fields('id', 'appName', 'appVersion'),
      }),
    ).toEqual([{ id: 'v1', appName: null, appVersion: null }]);
  },
  down: async ({ connection, expectCollection }) => {
    await expectCollection('agSkillVersions').not.toHaveField('appVersion');
    expect(await connection.repository('agSkillVersions').count({})).toBe(1);
  },
});
