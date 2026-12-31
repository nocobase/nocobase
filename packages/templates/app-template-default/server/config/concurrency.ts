import { defineConcurrencyConfig } from '@nocobase/app-plugin-concurrency/config';

export default defineConcurrencyConfig({
  fields: {
    default: { references: 'concurrency.backends' },
    'backends.*.ttl': { type: 'number' },
  },
  variants: {
    'backends.*': { by: 'adapter', fields: { mutex: ['namespace', 'ttl'] } },
  },
  secret: ['backends.*.connection.password', 'backends.*.connection.url'],
  writable: ['default'],
  apply: { '*': 'restart', default: 'live' },
  liveMode: 'subscribe',
});
