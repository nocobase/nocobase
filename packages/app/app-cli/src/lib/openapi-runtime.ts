import { randomBytes } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import type { Application } from '@nocobase/app-server';
import type { AppLoggingConfig } from '@nocobase/app-server/logging';
import { Flags, type Interfaces } from '@oclif/core';
import {
  resolveDatabaseConfig,
  type AppDatabaseConfig,
} from '@nocobase/app-server/database';

import { withAppInstance } from '../command/lifecycle.ts';
import { appContextOf, type AppCommand } from '../context.ts';

export const openApiVerboseFlag: Interfaces.BooleanFlag<boolean> =
  Flags.boolean({
    default: false,
    description:
      'Show application logs on stderr, using the configured log levels.',
  });

export async function withOpenApiApplication<T>(
  command: AppCommand,
  verbose: boolean,
  use: (app: Application) => Promise<T>,
): Promise<T> {
  const context = appContextOf(command);
  const directory = await mkdtemp(path.join(tmpdir(), 'nocobase-openapi-'));
  try {
    return await withAppInstance(
      {
        ...context,
        loadRuntime: () =>
          context.loadRuntime({
            prepareDatabaseDrivers: false,
            env: { APP_STORAGE_DIR: path.join(directory, 'storage') },
          }),
        createApp: async (runtime) => {
          const logging = runtime.config.get<AppLoggingConfig>('logging');
          // Keep temporary inspection logs off disk and on the CLI's stderr console, even when
          // the application configures file-only logging or a custom transport.
          const logOptions = {
            transport: undefined,
            ...(verbose ? {} : { level: 'error' }),
          };
          // Providers start consumers during boot. Use the built-in backends so no offline command
          // can consume shared work or reuse an explicitly configured on-disk queue or jobs snapshot.
          runtime.config.overrideRuntimeValues({
            logging: {
              ...logging,
              ...logOptions,
              file: { enabled: false },
              console: { ...logging?.console, enabled: true },
              loggers: Object.fromEntries(
                Object.entries(logging?.loggers ?? {}).map(([name, logger]) => [
                  name,
                  { ...logger, ...logOptions, file: { enabled: false } },
                ]),
              ),
            },
            queue: {},
            jobs: {},
            'realtime.broker': { adapter: 'inMemory' },
          });
          const database = runtime.config.get<AppDatabaseConfig>('database');
          if (database && database.default !== 'none') {
            // Copy schema sources and connection names only. Connection URLs, filenames and custom drivers
            // must never reach the temporary application, even when they were supplied through code or env.
            const isolated = await resolveDatabaseConfig({
              default: database.default,
              migrations: { ...database.migrations, autoRun: true },
              seeds: { ...database.seeds, autoRun: true },
              connections: Object.fromEntries(
                Object.entries(database.connections).map(
                  ([name, connection], index) => [
                    name,
                    {
                      dialect: 'sqlite',
                      filename: path.join(
                        directory,
                        `connection-${index}.sqlite`,
                      ),
                      schemaManagement: connection.schemaManagement,
                      migrations: { ...connection.migrations, autoRun: true },
                      seeds: { ...connection.seeds, autoRun: true },
                    },
                  ],
                ),
              ),
            } satisfies AppDatabaseConfig);
            runtime.config.overrideRuntimeValues({ database: isolated });
          }
          if (
            runtime.config.get('auth') &&
            !runtime.config.get('auth.secret')
          ) {
            runtime.config.overrideRuntimeValues({
              'auth.secret': randomBytes(32).toString('hex'),
            });
          }
          return context.createApp(runtime);
        },
      },
      async (app) => {
        await app.start();
        return use(app);
      },
      { onCleanupFailure: (error) => command.warn(error.message) },
    );
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}
