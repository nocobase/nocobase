import { defineConcurrencyConfig } from '@nocobase/app-plugin-concurrency/config';

export default defineConcurrencyConfig({
  writable: ['default'],
  apply: { '*': 'restart', default: 'live' },
});
