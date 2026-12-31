import {
  createLogging,
  reportLoggingFailure,
  type LoggingConfig,
} from '@nocobase/logging';
import { ServiceProvider } from '@nocobase/service-provider';

import type { AppPluginApplication } from '../plugins/index.js';
import { normalizeRuntimeLogging, type AppLoggingConfig } from './config.js';
import { loggingToken } from './token.js';

export class LoggingProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name: string = '@nocobase/app-server/logging';

  private unsubscribe?: () => void;
  private createdLevel?: string;

  public override register(): void {
    this.app.container.singleton(loggingToken, () => {
      const config = this.createLoggingConfig();
      this.createdLevel = config.level;
      const logging = createLogging(config);
      this.app.config.setLogger?.(logging.getLogger('config'));
      return logging;
    });
  }

  public override async boot(): Promise<void> {
    this.unsubscribe = this.app.config.subscribe<AppLoggingConfig>(
      'logging',
      ({ previous, current }) => {
        if (
          !this.app.runtimeLogging?.level &&
          current?.level !== previous?.level
        ) {
          this.app.container
            .resolve(loggingToken)
            .setLevel(current?.level ?? 'info');
        }
      },
    );
    const logging = this.app.container.resolveIfCreated(loggingToken);
    if (logging && !this.app.runtimeLogging?.level) {
      const level = this.app.config.get<AppLoggingConfig>('logging')?.level;
      if (level !== this.createdLevel) logging.setLevel(level ?? 'info');
    }
  }

  private createLoggingConfig(): LoggingConfig {
    const config = this.app.config.get<AppLoggingConfig>('logging')!;
    if (config.file?.maxSizeMB !== undefined)
      reportLoggingFailure(
        'logging.file.maxSizeMB is deprecated; use maxTotalSizeMB',
      );
    const policy = this.app.runtimeLogging
      ? normalizeRuntimeLogging(this.app.runtimeLogging)
      : undefined;
    const policyFile = policy?.file ?? {};
    const policyConsole =
      typeof policy?.console === 'boolean'
        ? { enabled: policy.console }
        : policy?.console;
    if (
      policy &&
      (config.transport ||
        Object.values(config.loggers ?? {}).some((entry) => entry.transport))
    ) {
      reportLoggingFailure(
        'Hosted logging policy overrides custom transports; use file and console settings',
      );
    }
    const base = {
      service: 'app',
      ...config.base,
      appId: this.app.appName,
      ...policy?.bindings,
    };
    const loggers = Object.fromEntries(
      Object.entries(config.loggers ?? {}).map(([name, entry]) => [
        name,
        {
          ...entry,
          ...(policy?.level ? { level: policy.level } : {}),
          ...(policy ? { enabled: true, transport: undefined } : {}),
          file: {
            ...entry.file,
            ...(policy ? { directory: this.app.paths.storage('logs') } : {}),
            ...(policyFile.enabled === undefined
              ? {}
              : { enabled: policyFile.enabled }),
          },
          base: { ...entry.base, ...base },
        },
      ]),
    );
    const consoleColor = policyConsole?.color ?? config.console?.color;
    return {
      ...config,
      ...(policy ? { enabled: true, transport: undefined } : {}),
      loggers,
      level: policy?.level ?? config.level,
      base,
      file: {
        ...config.file,
        ...Object.fromEntries(
          Object.entries(policyFile).filter(([, value]) => value !== undefined),
        ),
        maxSizeMB: undefined,
        directory: policy
          ? this.app.paths.storage('logs')
          : (config.file?.directory ?? this.app.paths.storage('logs')),
        enabled: policyFile.enabled ?? config.file?.enabled ?? true,
        retentionDays:
          policyFile.retentionDays ?? config.file?.retentionDays ?? 7,
        maxTotalSizeMB:
          policyFile.maxSizeMB ??
          policyFile.maxTotalSizeMB ??
          config.file?.maxSizeMB ??
          config.file?.maxTotalSizeMB ??
          500,
      },
      console: {
        enabled:
          policyConsole?.enabled ??
          config.console?.enabled ??
          config.pretty ??
          true,
        pretty:
          policyConsole?.pretty ??
          config.console?.pretty ??
          config.pretty ??
          false,
        ...(consoleColor === undefined ? {} : { color: consoleColor }),
        // Set by the host, not by configuration: a command-line run moves records off the stdout its result owns.
        ...(this.app.consoleLogStream === undefined
          ? {}
          : { stream: this.app.consoleLogStream }),
      },
    };
  }

  public override async shutdown(): Promise<void> {
    this.unsubscribe?.();
    await this.app.container.resolveIfCreated(loggingToken)?.close();
  }
}
