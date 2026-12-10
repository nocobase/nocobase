import path from 'node:path';
import { fileURLToPath } from 'node:url';
import authentication from '@nocobase/app-plugin-authentication/server';
import { describeMigration } from '@nocobase/app-testing/server';

describeMigration('202612100001_organization_create_tables', {
  sources: [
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
  ],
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
