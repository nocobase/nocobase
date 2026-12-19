import path from 'node:path';
import { describeMigration } from '@nocobase/app-testing/server';

describeMigration('202612080001_create_ui_reference', {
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

describeMigration('202612080002_add_ui_reference_patterns', {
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
    await expectCollection('uiReferenceBudgetLines').toHaveField('unitPrice', {
      nullable: false,
    });
    await expectCollection('uiReferenceTasks').toHaveField('projectId', {
      type: 'string',
      nullable: false,
    });
    await expectCollection('uiReferenceDrafts').toHaveField('values', {
      type: 'text',
      nullable: false,
    });
    await expectCollection('uiReferenceStatusChanges').toHaveField(
      'fromStatus',
      {
        nullable: true,
      },
    );
    await expectCollection('uiReferenceProjectFiles').toHaveField('projectId', {
      nullable: true,
    });
    await expectCollection('uiReferenceTaskLinks').toExist();
    await expectCollection('uiReferenceSettings').toHaveField('defaultOwner', {
      nullable: true,
    });
  },
  down: async ({ expectCollection }) => {
    for (const name of [
      'uiReferenceBudgetLines',
      'uiReferenceStatusChanges',
      'uiReferenceProjectFiles',
      'uiReferenceTasks',
      'uiReferenceTaskLinks',
      'uiReferenceDrafts',
    ])
      await expectCollection(name).not.toExist();
    // The first migration's tables stay.
    await expectCollection('uiReferenceProjects').toExist();
  },
});
