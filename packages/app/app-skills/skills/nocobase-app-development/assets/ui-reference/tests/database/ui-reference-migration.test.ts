import path from 'node:path';
import { describeMigration } from '@nocobase/app-testing/server';

describeMigration('202612080003_create_ui_reference', {
  sources: [
    {
      packageName: 'ui-reference-test',
      directory: path.resolve(
        import.meta.dirname,
        '../../database/main/migrations',
      ),
    },
  ],
  up: async ({ expectCollection }) => {
    await expectCollection('uiReferenceProjects').toHaveField('amount', {
      nullable: true,
    });
    await expectCollection('uiReferenceProjects').toHaveField('status', {
      type: 'string',
      nullable: false,
    });
    await expectCollection('uiReferenceAttachments').toHaveField('content', {
      type: 'text',
      nullable: false,
    });
    await expectCollection('uiReferenceExports').toExist();
    await expectCollection('uiReferenceSettings').toExist();
  },
  down: async ({ expectCollection }) => {
    for (const name of [
      'uiReferenceProjects',
      'uiReferenceAttachments',
      'uiReferenceExports',
      'uiReferenceSettings',
    ])
      await expectCollection(name).not.toExist();
  },
});
