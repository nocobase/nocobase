import { isLoggerLevel, loggerLevels } from '@nocobase/logging';
import {
  defineAppConfig,
  envString,
  type AppConfigFactory,
} from '@nocobase/app-server/config';
import type { AppLoggingConfig } from '@nocobase/app-server/logging';

const logging: AppConfigFactory<AppLoggingConfig> = defineAppConfig({
  writable: ['level'],
  env: {
    APP_LOG_LEVEL: envString('level', {
      description: 'Overrides the application log level.',
    }),
  },
  fields: {
    level: {
      description:
        'Minimum application log level. A level from logging.customLevels is also accepted.',
      enum: loggerLevels,
    },
  },
  apply: { '*': 'restart', level: 'live' },
  validate(value, context) {
    if (
      !isLoggerLevel(value.level) &&
      !(
        typeof value.level === 'string' &&
        Object.hasOwn(value.customLevels ?? {}, value.level)
      )
    )
      context.error('level', 'Use a supported logging level.', {
        fix: 'List supported built-in levels with pnpm nocobase config manifest --section logging.',
      });
  },
  defaults: (runtime) => ({
    level: 'info',
    file: {
      enabled: true,
      name: 'app',
      retentionDays: 7,
      maxFileSizeMB: 10,
      maxTotalSizeMB: 500,
    },
    loggers: {
      request: { file: { name: 'request' } },
    },
    console: { enabled: true, pretty: runtime.env.NODE_ENV !== 'production' },
  }),
});
export default logging;
