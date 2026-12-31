import { isLoggerLevel, loggerLevels } from '@nocobase/logging';
import {
  defineAppConfig,
  envString,
  type AppConfigFactory,
} from '@nocobase/app-server/config';
import type { AppLoggingConfig } from '@nocobase/app-server/logging';

const logging: AppConfigFactory<AppLoggingConfig> = defineAppConfig({
  writable: [
    'level',
    'console.enabled',
    'console.pretty',
    'file.enabled',
    'file.retentionDays',
    'file.maxFileSizeMB',
    'file.maxTotalSizeMB',
  ],
  liveMode: 'subscribe',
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
    'console.enabled': { type: 'boolean' },
    'console.pretty': { type: 'boolean' },
    'file.enabled': { type: 'boolean' },
    'file.retentionDays': { type: 'number' },
    'file.maxFileSizeMB': { type: 'number' },
    'file.maxTotalSizeMB': { type: 'number' },
  },
  apply: { '*': 'restart', level: 'live' },
  validate(value, context) {
    for (const [path, option] of [
      ['console.enabled', value.console?.enabled],
      ['console.pretty', value.console?.pretty],
      ['file.enabled', value.file?.enabled],
    ] as const) {
      if (option !== undefined && typeof option !== 'boolean')
        context.error(path, 'must be true or false.');
    }
    for (const key of [
      'retentionDays',
      'maxFileSizeMB',
      'maxTotalSizeMB',
    ] as const) {
      const limit = value.file?.[key];
      if (limit !== undefined && (!Number.isSafeInteger(limit) || limit <= 0))
        context.error('file.' + key, 'must be a positive integer.');
    }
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
