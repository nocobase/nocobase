import type { LocaleResource } from '@nocobase/i18n';
const resource = {
  scheduler: {
    reset: {
      title: 'Reset demo data',
      description:
        'Check whether the daily reset is due and restore demo data.',
    },
  },
  authorization: {
    title: 'Demo data',
    read: 'View',
    manage: 'Generate and clear',
    configuration: 'Demo configuration',
    configure: 'Configure',
  },
  errors: {
    readOnly: 'This is a demo. Changes cannot be saved.',
  },
};
export type DemoModeResource = LocaleResource<typeof resource>;
export default resource;
