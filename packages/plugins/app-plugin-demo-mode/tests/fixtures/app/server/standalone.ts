import path from 'node:path';

import type { Application } from '@nocobase/app-server/application';
import {
  defineStandaloneServer,
  type StandaloneServer,
  type StandaloneServerOptions,
} from '@nocobase/app-server/node';
import {
  resolveAppRuntime,
  startApplicationInScope,
  type AppScope,
} from '@nocobase/app-server/runtime';

import { createApp } from './app.js';
import appRuntime, { schedulerRuntime } from './runtime.js';

function serverFor(
  runtimeDefinition: typeof appRuntime,
): (options?: StandaloneServerOptions) => Promise<StandaloneServer> {
  return defineStandaloneServer({
    rootDir: path.resolve(import.meta.dirname, '..'),
    appRuntime: runtimeDefinition,
    async createServer(scope: AppScope): Promise<Application> {
      const runtime = await resolveAppRuntime(runtimeDefinition, scope);
      return startApplicationInScope(scope, createApp(runtime));
    },
  }).create;
}

export const createStandaloneServer = serverFor(appRuntime);
export const createSchedulerServer = serverFor(schedulerRuntime);
