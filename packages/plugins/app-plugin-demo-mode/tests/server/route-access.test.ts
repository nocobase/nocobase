import { randomBytes } from 'node:crypto';

import agents from '@nocobase/app-plugin-agents/server';
import { authenticationToken } from '@nocobase/app-plugin-authentication';
import { createTestApp, type TestApp } from '@nocobase/app-testing/server';
import { SecretsProvider } from '@nocobase/app-server/secrets';
import type { CliManifest } from '@nocobase/app-server/router';
import { afterAll, beforeAll, expect, it } from 'vitest';

import { createMinimalServerFactory } from '../helpers/minimal-app.js';
import { createMinimalRuntime } from '../helpers/minimal-runtime.js';

const RUN = 'x-nocobase-run-token';
const INVALID = { status: 400, reason: 'INVALID_INPUT' };
/** What each command answers an agent that may run it, given the body below. */
const COMMANDS = [
  ['demoMode.configuration', 'PUT', '/demoMode/configuration/chat', INVALID],
  [
    'demoMode.configuration',
    'PUT',
    '/demoMode/configuration/collections',
    INVALID,
  ],
  ['demoMode.configuration', 'PUT', '/demoMode/configuration/mocks', INVALID],
  ['demoMode.data', 'POST', '/demoMode/data/import', INVALID],
  [
    'demoMode.data',
    'POST',
    '/demoMode/data/clear',
    { status: 200, present: false },
  ],
  ['demoMode.data', 'POST', '/demoMode/data/reset', INVALID],
] as const;

let app: TestApp;
let given: string[] = [];

beforeAll(async () => {
  app = await createTestApp({
    createServer: createMinimalServerFactory(
      (application) => application.addServiceProvider(SecretsProvider),
      createMinimalRuntime([agents]),
    ),
    // The agents plugin seals what it stores.
    config: {
      demoMode: { enabled: true },
      secrets: { keys: [{ version: 1, key: randomBytes(32).toString('hex') }] },
    },
  });
  // The administrator, who holds every action: only what the agent was given can refuse it.
  const entered = await app.request('/demoMode/accounts/signInDefault', {
    method: 'POST',
    headers: { origin: 'http://localhost' },
  });
  const cookie = entered.headers
    .getSetCookie()
    .map((value) => value.split(';')[0])
    .join('; ');
  const { user } = (await (
    await app.request('/auth/get-session', { headers: { cookie } })
  ).json()) as { user: { id: string } };
  app.application.container
    .resolve(authenticationToken)
    .addCredentialResolver(async (headers) =>
      headers.has(RUN)
        ? {
            type: 'run',
            scheme: 'runToken',
            id: 'run-1',
            userId: user.id,
            data: {
              run: { run: { id: 'run-1', actorUserId: user.id } },
              agent: { name: 'Demo operator', actions: given },
            },
          }
        : undefined,
    );
}, 60_000);
afterAll(() => app?.close());

it.each(COMMANDS)(
  'offers and runs an agent %s: %s %s only when it was given both manage and read',
  async (resource, method, path, answer) => {
    const ask = async () => {
      const manifest = (
        (await (
          await app.request('/cli/manifest', { headers: { [RUN]: '1' } })
        ).json()) as { data: CliManifest }
      ).data;
      // An invalid body, so that a call that is let through changes nothing; clearing takes no body and has no data.
      const response = await app.request(path, {
        method,
        headers: { [RUN]: '1', 'content-type': 'application/json' },
        body: '{"language":1}',
      });
      const { data, error } = (await response.json()) as {
        data?: { present: boolean };
        error?: { reason: string };
      };
      return {
        offered: manifest.commands.some(
          (command) => command.method === method && command.path.endsWith(path),
        ),
        answer: {
          status: response.status,
          ...(error && { reason: error.reason }),
          ...(data && { present: data.present }),
        },
      };
    };
    const refused = { status: 403, reason: 'CREDENTIAL_NOT_ACCEPTED' };
    given = [`${resource}/manage`];
    expect(await ask()).toEqual({ offered: false, answer: refused });
    given = [`${resource}/read`];
    expect(await ask()).toEqual({ offered: false, answer: refused });
    given = [`${resource}/read`, `${resource}/manage`];
    expect(await ask()).toEqual({ offered: true, answer });
  },
);
