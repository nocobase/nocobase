import { defineConcurrencyConfig } from '@nocobase/app-plugin-concurrency/config';

export default defineConcurrencyConfig({
  writable: true,
  readonly: ['backends.*.adapter'],
  apply: { '*': 'restart', default: 'live' },
});
