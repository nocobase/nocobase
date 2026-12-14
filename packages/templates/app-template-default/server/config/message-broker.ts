import {
  defineAppConfig,
  type AppConfigFactory,
} from '@nocobase/app-server/config';
import {
  validateAppMessageBrokerConfig,
  type AppMessageBrokerConfig,
} from '@nocobase/app-server/message-broker';

/** In-process broker for development and tests. Replace the backend here to integrate with a real middleware. */
const messageBroker: AppConfigFactory<AppMessageBrokerConfig> = defineAppConfig(
  {
    fields: {
      default: { references: 'messageBroker.backends' },
      'backends.*.publishers': { type: 'object' },
      'backends.*.subscriptions': { type: 'object' },
    },
    variants: {
      'backends.*': {
        by: 'adapter',
        fields: { inMemory: ['publishers', 'subscriptions'] },
      },
    },
    secret: ['backends.*.connection.password', 'backends.*.connection.url'],
    defaults: () => ({
      default: 'memory',
      backends: { memory: { adapter: 'inMemory' } },
    }),
    validate: validateAppMessageBrokerConfig,
  },
);

export default messageBroker;
