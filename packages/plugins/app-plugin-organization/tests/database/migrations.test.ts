import { expect } from 'vitest';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import authentication from '@nocobase/app-plugin-authentication/server';
import { describeMigration } from '@nocobase/app-testing/server';

const sources = [
  {
    packageName: authentication.packageName,
    directory: path.join(authentication.baseDir, 'database/migrations'),
  },
  {
    packageName: '@nocobase/app-plugin-organization',
    directory: fileURLToPath(
      new URL('../../database/migrations', import.meta.url),
    ),
  },
];
describeMigration('202612100001_organization_create_tables', {
  sources,
  async up({ expectCollection }) {
    await expectCollection('organizationDepartments').toHaveField('name', {
      type: 'string',
      length: 100,
      nullable: false,
    });
    await expectCollection('organizationPositions').toHaveField('isDefault', {
      type: 'boolean',
      nullable: false,
    });
    await expectCollection('organizationAssignments').toHaveField('startDate', {
      type: 'date',
      nullable: false,
    });
    const assignments = expectCollection('organizationAssignments');
    await assignments.toHaveForeignKey(['userId'], 'user', {
      referencedFields: ['id'],
    });
    await assignments.toHaveForeignKey(
      ['positionId'],
      'organizationPositions',
      { referencedFields: ['id'] },
    );
    await assignments.toHaveIndex(['userId']);
    await assignments.toHaveIndex(['positionId']);
    await assignments.toHaveIndex(['status', 'positionId']);
  },
  async down({ expectCollection }) {
    await expectCollection('organizationAssignments').not.toExist();
    await expectCollection('organizationPositions').not.toExist();
    await expectCollection('organizationDepartments').not.toExist();
    await expectCollection('user').toExist();
  },
});

describeMigration('202612100003_organization_create_write_lock', {
  sources,
  async up({ expectCollection, connection }) {
    await expectCollection('organizationWriteLock').toHaveField('id', {
      type: 'integer',
    });
    expect(
      await connection.query
        .selectFrom('organizationWriteLock')
        .select('id')
        .execute(),
    ).toEqual([{ id: 1 }]);
  },
  async down({ expectCollection }) {
    await expectCollection('organizationWriteLock').not.toExist();
  },
});

describeMigration('202612130001_organization_create_revision', {
  sources,
  async up({ expectCollection, connection }) {
    await expectCollection('organizationRevision').toHaveField('revision', {
      type: 'string',
      length: 36,
      nullable: false,
    });
    expect(
      await connection.query
        .selectFrom('organizationRevision')
        .select(['id', 'revision'])
        .execute(),
    ).toEqual([
      {
        id: 1,
        revision: expect.stringMatching(
          /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/,
        ),
      },
    ]);
  },
  async down({ expectCollection }) {
    await expectCollection('organizationRevision').not.toExist();
    await expectCollection('organizationWriteLock').toExist();
  },
});
