import type { LocaleResource } from '@nocobase/i18n';

const enUS = {
  audit: {
    operations: {
      createOne: 'Create a record',
      updateOne: 'Update a record',
      deleteOne: 'Delete a record',
      config: {
        update: 'Update configuration',
        restart: 'Restart to apply configuration',
      },
    },
  },
};

export type AuditLocaleResource = LocaleResource<typeof enUS>;
export default enUS;
