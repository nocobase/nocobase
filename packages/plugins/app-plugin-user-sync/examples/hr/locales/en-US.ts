import type { LocaleResource } from '@nocobase/i18n';

const enUS = {
  title: 'HR system',
  baseUrl: 'API URL',
  baseUrlHint: 'The full address, such as https://hr.example.com/api.',
  apiKey: 'API key',
  invalidUrl: 'Enter a full address that starts with https:// or http://.',
  unreachable: 'Cannot reach the HR system. Check the API URL.',
  denied: 'The HR system refused the API key.',
  failed: 'The HR system returned an error.',
  invalidData: 'The HR system returned data in an unknown format.',
};

export type HrLocale = LocaleResource<typeof enUS>;

export default enUS;
