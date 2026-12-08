import path from 'node:path';
import { expect } from 'vitest';
import { describeMigration } from '@nocobase/app-testing/server';

const sources = [
  {
    packageName: 'skill-projects-test',
    directory: path.resolve(
      import.meta.dirname,
      '../../database/main/migrations',
    ),
  },
];

describeMigration('202611030001_create_skill_projects', {
  sources,
  up: async ({ expectCollection }) => {
    await expectCollection('skillProjects').toHaveField('name', {
      type: 'string',
      nullable: false,
    });
    expect(
      (await expectCollection('skillProjects').toExist()).primaryKey,
    ).toEqual(['id']);
  },
  down: async ({ expectCollection }) => {
    await expectCollection('skillProjects').not.toExist();
  },
});

// An application that copied the example before the status existed already has projects: they gain `planning`.
describeMigration('202612080001_add_skill_projects_status', {
  sources,
  before: async ({ connection }) => {
    await connection
      .repository('skillProjects')
      .createOne({ values: { id: 'existing', name: 'Existing project' } });
  },
  up: async ({ connection, expectCollection }) => {
    await expectCollection('skillProjects').toHaveField('status', {
      type: 'string',
      nullable: false,
    });
    expect(
      await connection
        .repository('skillProjects')
        .findOne({ filter: { id: 'existing' } }),
    ).toMatchObject({ name: 'Existing project', status: 'planning' });
  },
  down: async ({ expectCollection }) => {
    await expectCollection('skillProjects').not.toHaveField('status');
  },
});
