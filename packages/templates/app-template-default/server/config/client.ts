import { defineAppConfig } from '@nocobase/app-server/config';

const client = defineAppConfig({
  defaults: { personalSettings: { openMode: 'page' } },
  fields: {
    'personalSettings.openMode': {
      description:
        'Open personal settings as a dedicated page or a dialog over the current page.',
      enum: ['page', 'dialog'],
    },
  },
});

export default client;
