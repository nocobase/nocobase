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

// Existing projects gain an empty due date and description; the exports and settings tables are new.
describeMigration('202612080002_add_skill_project_details', {
  sources,
  before: async ({ connection }) => {
    await connection
      .repository('skillProjects')
      .createOne({ values: { id: 'existing', name: 'Existing project' } });
  },
  up: async ({ connection, expectCollection }) => {
    await expectCollection('skillProjects').toHaveField('dueDate', {
      type: 'string',
      nullable: true,
    });
    await expectCollection('skillProjects').toHaveField('description', {
      type: 'text',
      nullable: true,
    });
    await expectCollection('skillProjectExports').toHaveField('status', {
      type: 'string',
      nullable: false,
    });
    await expectCollection('skillProjectSettings').toHaveField(
      'defaultStatus',
      { type: 'string', nullable: false },
    );
    expect(
      await connection
        .repository('skillProjects')
        .findOne({ filter: { id: 'existing' } }),
    ).toMatchObject({
      status: 'planning',
      dueDate: null,
      description: null,
    });
  },
  down: async ({ expectCollection }) => {
    await expectCollection('skillProjects').not.toHaveField('dueDate');
    await expectCollection('skillProjects').not.toHaveField('description');
    await expectCollection('skillProjectExports').not.toExist();
    await expectCollection('skillProjectSettings').not.toExist();
  },
});
