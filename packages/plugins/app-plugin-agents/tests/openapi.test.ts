/**
 * The plugin's API document: every route declares itself, the schemas are sound, every operation is listed under the
 * `Agents` tag with a unique `agents…` operationId, and the routes that take another credential than a session or an
 * API key name it.
 */
import { fileURLToPath } from 'node:url';

import { PROTOCOL_VERSION } from '@nocobase/agent-protocol';
import { Auth, authenticationToken } from '@nocobase/app-plugin-authentication';
import { parseCommandLine } from '@nocobase/app-cli-client/parse';
import { fillRequest } from '@nocobase/app-cli-client/request';
import { authorizationToken } from '@nocobase/app-plugin-authorization';
import { createAppPaths } from '@nocobase/app-server/config';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  findApiDocumentSchemaProblems,
  deriveAllCliCommands,
  findUndeclaredApiRoutes,
  generateApiDocument,
  inspectApiRoutes,
  type ApiDocument,
  type OpenAPIV3_1,
} from '@nocobase/app-server/router';
import { validateEjectableManifest } from '@nocobase/app-testing/cli';
import { ServiceContainer } from '@nocobase/service-provider';
import { Hono } from 'hono';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import manifest from '../package.json' with { type: 'json' };
import routes from '../server/routes/index.js';
import { apiRoutes } from './helpers/api-routes.js';
import { agentsSecurityFragment } from '../server/route-support/openapi.js';
import { agentsToken } from '../server/tokens.js';
import { claim, createHarness, type Harness } from './harness.js';

let h: Harness;
let app: AppPluginApplication;
let api: Hono;
let document: ApiDocument;

beforeAll(async () => {
  h = await createHarness();
  const container = new ServiceContainer();
  container.instance(
    authenticationToken,
    new Auth({
      connection: h.database.connection(),
      secret: 'agents-openapi-test-secret-at-least-32-characters',
      baseURL: 'http://example.test',
    }),
  );
  container.instance(authorizationToken, {
    middleware: () => async (_context: unknown, next: () => Promise<void>) =>
      next(),
  } as never);
  container.instance(agentsToken, h.services);
  app = {
    appName: 'main',
    publicBasePath: '',
    config: { app: { name: 'main', publicBasePath: '' } },
    paths: createAppPaths({ rootDir: '/tmp/agents-openapi' }),
    router: new Hono(),
    container,
  };
  api = await apiRoutes.createRouter(app);
  document = await generateApiDocument(api, {
    info: { title: 'Agents', version: '0.0.0' },
    fragments: [agentsSecurityFragment()],
  });
});
afterAll(() => h.close());

const operations = (): (OpenAPIV3_1.OperationObject & {
  readonly key: string;
})[] =>
  Object.entries(document.paths ?? {}).flatMap(([path, item]) =>
    Object.entries(item ?? {})
      .filter(([method]) =>
        ['get', 'put', 'post', 'patch', 'delete'].includes(method),
      )
      .map(([method, operation]) => ({
        ...(operation as OpenAPIV3_1.OperationObject),
        key: `${method.toUpperCase()} ${path}`,
      })),
  );

function operation(method: string, path: string): OpenAPIV3_1.OperationObject {
  const found = operations().find((item) => item.key === `${method} ${path}`);
  if (!found) throw new Error(`${method} ${path} is not in the document`);
  return found;
}

describe('agents API document', () => {
  it('lists one independently protected endpoint per ejectable route file', async () => {
    expect(
      await validateEjectableManifest(
        fileURLToPath(new URL('..', import.meta.url)),
      ),
    ).toEqual([]);
    const operationIds: string[] = [];
    for (const contribution of routes) {
      const router = await contribution.createRouter(app);
      const declarations = inspectApiRoutes(router);
      expect(declarations).toHaveLength(1);
      const endpoint = declarations[0]!;
      const { method, operationId } = endpoint;
      expect(operationId).toBeDefined();
      operationIds.push(operationId!);
      const path = endpoint.path.replace(/\{[^}]+\}|:[^/]+/gu, '123');
      const isolated = new Hono().route('/api', router);
      if (operationId === 'agentsGetRunnerInstallScript') {
        const response = await isolated.request(path);
        expect(response.status).toBe(200);
        expect(response.headers.get('content-type')).toContain(
          'text/x-shellscript',
        );
      } else if (operationId === 'agentsRunnerRegister') {
        const response = await isolated.request(path, {
          method,
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            registrationToken: 'not-issued',
            name: 'laptop',
            hostname: 'laptop.local',
            os: 'darwin',
            arch: 'arm64',
            version: '0.0.1',
            protocolVersion: PROTOCOL_VERSION,
            features: [],
            tools: [],
          }),
        });
        expect(response.status).toBe(401);
        expect(await response.json()).toMatchObject({
          error: { reason: 'REGISTRATION_TOKEN_INVALID' },
        });
      } else {
        const { status } = await isolated.request(path, { method });
        expect({ operationId, status }).toEqual({ operationId, status: 401 });
      }
    }
    expect(operationIds).toEqual(
      Object.keys(manifest.nocobase.ejectable.server),
    );
  });

  it('declares destructive native resend as an SDK stream without a generated CLI command', () => {
    const resend = operation(
      'POST',
      '/api/agents/conversations/{conversationId}/resend',
    );
    expect(resend.operationId).toBe('agentsResendConversationMessage');
    expect(resend.description).toContain(
      'permanently deletes all later messages',
    );
    expect(resend.description).toContain(
      'Unknown responses must not be automatically retried',
    );
    expect(resend.responses?.['200']).toMatchObject({
      content: { 'text/event-stream': {} },
    });
    expect(resend.security).toBeUndefined();
    expect(
      deriveAllCliCommands(document).some(
        (command) => command.operationId === resend.operationId,
      ),
    ).toBe(false);
  });

  it('retains SKILL.md front matter rules in skill create and update help', () => {
    const commands = deriveAllCliCommands(document);
    for (const id of ['skill:create', 'skill:update']) {
      const command = commands.find((entry) => entry.id === id);
      const content = command?.parameters.find(
        (entry) => entry.field === 'content',
      );
      expect(content?.description).toContain('YAML front matter');
      expect(content?.description).toContain(
        '1–64 lower-case letters, digits and single hyphens',
      );
      expect(content?.description).toContain('1–1024 characters');
      for (const key of [
        'name',
        'description',
        'license',
        'compatibility',
        'metadata',
        'allowed-tools',
      ])
        expect(content?.description).toContain(`\`${key}\``);
    }
  });

  it('derives the runtime token list command with pagination from the production routes', () => {
    const command = deriveAllCliCommands(document).find(
      (entry) => entry.id === 'runtime:token:list',
    );
    expect(command).toMatchObject({
      method: 'GET',
      path: '/api/settings/agents/runners/registrationTokens',
    });
    expect(command?.parameters).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          field: 'page',
          in: 'query',
          type: 'integer',
        }),
        expect.objectContaining({
          field: 'pageSize',
          in: 'query',
          type: 'integer',
        }),
      ]),
    );
  });

  it('documents cache writes and estimated cost for conversation usage', () => {
    expect(document.components?.schemas?.AgentsConversationUsage).toMatchObject(
      {
        properties: {
          cacheWriteTokens: { type: 'integer' },
          costUsd: { description: expect.stringContaining('current USD') },
        },
        required: expect.not.arrayContaining(['cacheWriteTokens']),
      },
    );
    expect(
      deriveAllCliCommands(document).find(
        (entry) => entry.id === 'conversation:usage',
      ),
    ).toMatchObject({
      method: 'GET',
      path: '/api/agents/conversations/{conversationId}/usage',
      summary: expect.stringContaining('estimated cost'),
      description: expect.stringContaining('including cache writes'),
    });
  });

  it('declares every route and hides none', () => {
    expect(findUndeclaredApiRoutes(api)).toEqual([]);
    const routes = inspectApiRoutes(api);
    expect(routes.filter((route) => route.hidden)).toEqual([]);
    expect(routes.length).toBeGreaterThanOrEqual(97);
    expect(operations()).toHaveLength(routes.length);
  });

  it('derives repeatable raw event type flags from the query schema', () => {
    const command = deriveAllCliCommands(document).find(
      (entry) => entry.id === 'run:events',
    );
    expect(command?.parameters).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          field: 'type',
          type: 'string[]',
          required: false,
          enum: [
            'text',
            'thinking',
            'toolUse',
            'toolResult',
            'permission',
            'input',
            'checkout',
            'status',
            'error',
            'usage',
          ],
        }),
      ]),
    );
  });

  it('documents the independent session flag on run self', () => {
    const response = operation('GET', '/api/agents/runs/current').responses?.[
      '200'
    ];
    expect(response).toMatchObject({
      content: {
        'application/json': {
          schema: {
            properties: {
              data: {
                required: expect.arrayContaining(['freshSession']),
                properties: { freshSession: { type: 'boolean' } },
              },
            },
          },
        },
      },
    });
  });

  it('documents the thinking level of a conversation configuration as the seven SDK levels', () => {
    const levels = [
      'provider-default',
      'none',
      'minimal',
      'low',
      'medium',
      'high',
      'xhigh',
    ];
    const thinkingOf = (found: OpenAPIV3_1.OperationObject): unknown => {
      const body = found.requestBody as OpenAPIV3_1.RequestBodyObject;
      const text = JSON.stringify(body.content['application/json'].schema);
      const matches = [
        ...text.matchAll(/"thinking":(\{[^{}]*(?:\{[^{}]*\}[^{}]*)*\})/g),
      ].map((match) => JSON.parse(match[1]));
      expect(matches).toHaveLength(1);
      return matches[0];
    };
    for (const operationId of [
      'agentsCreateConversation',
      'agentsUpdateConversationConfig',
    ]) {
      const found = operations().find(
        (item) => item.operationId === operationId,
      );
      expect(found).toBeDefined();
      expect(thinkingOf(found!)).toMatchObject({
        type: 'string',
        enum: levels,
      });
    }
  });

  it('has sound schemas', () => {
    expect(findApiDocumentSchemaProblems(document)).toEqual([]);
  });

  it('sends repeated CLI types to the event API and retains them on the next page', async () => {
    const command = deriveAllCliCommands(document).find(
      (entry) => entry.id === 'run:events',
    );
    if (!command) throw new Error('Missing run:events command');
    const runId = await h.enqueue(await h.createAgent(), 'cli-filter', {
      actorUserId: 'bob',
    });
    const runner = await h.registerRunner();
    await claim(h, runner);
    const stored = await h.request(
      'POST',
      `/agents/runners/runs/${runId}/events`,
      {
        runnerKey: runner.key,
        body: {
          events: ['status', 'text', 'toolUse', 'input', 'text'].map(
            (type, index) => ({
              seq: index + 1,
              at: '2026-10-10T00:00:00Z',
              type,
              content: `event ${index + 1}`,
            }),
          ),
        },
      },
    );
    expect(stored.status).toBe(200);
    const args = [runId, '--type', 'text', '--type', 'input', '--limit', '2'];
    const options = {
      bin: 'nocobase',
      io: { readText: () => Promise.resolve(undefined), env: () => undefined },
    };
    const firstCall = await parseCommandLine(command, args, options);
    const firstRequest = fillRequest(command, firstCall.values);
    expect(
      new URL(firstRequest.path, 'http://example.test').searchParams.getAll(
        'type',
      ),
    ).toEqual(['text', 'input']);
    const first = await h.request(
      firstRequest.method,
      firstRequest.path.replace(/^\/api/u, ''),
      {
        user: 'bob',
        can: ['agents.agents/read'],
      },
    );
    expect(first.status).toBe(200);
    expect(first.body.data.map((row: { seq: number }) => row.seq)).toEqual([
      2, 4,
    ]);
    const token: unknown = first.body.meta.nextPageToken;
    if (typeof token !== 'string') throw new Error('Missing next page token');
    const nextCall = await parseCommandLine(
      command,
      [...args, '--page-token', token],
      options,
    );
    const nextRequest = fillRequest(command, nextCall.values);
    const next = await h.request(
      nextRequest.method,
      nextRequest.path.replace(/^\/api/u, ''),
      {
        user: 'bob',
        can: ['agents.agents/read'],
      },
    );
    expect(next.status).toBe(200);
    expect(next.body.data.map((row: { seq: number }) => row.seq)).toEqual([5]);
    expect(next.body.meta).toEqual({ lastSeq: 5 });
  });

  it('lists every operation under Agents with a unique agents operationId', () => {
    const all = operations();
    expect(
      all.filter(
        (item) =>
          item.tags?.join() !== 'Agents' ||
          !item.summary ||
          !/^agents[A-Z]/u.test(item.operationId ?? ''),
      ),
    ).toEqual([]);
    const ids = all.map((item) => item.operationId);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toEqual(
      expect.arrayContaining([
        'agentsListAgents',
        'agentsListAvailableAgents',
        'agentsSetCurrentRunConversationTitle',
        'agentsListRuns',
        'agentsListRunEvents',
        'agentsSendConversationMessage',
        'agentsListModelServices',
        'agentsListRunners',
        'agentsRunnerRegister',
        'agentsRunnerClaimWork',
        'agentsGetCurrentRun',
        'agentsGetRunnerInstallScript',
        'agentsDownloadDistFile',
        'agentsListRunRequests',
        'agentsGetRunRequest',
        'agentsConfirmRunRequest',
        'agentsRejectRunRequest',
        'agentsWithdrawRunRequest',
        'agentsRunRunRequestAsMe',
      ]),
    );
  });

  it('declares the run request routes for people only, with their commands', () => {
    const cli = (method: string, path: string) =>
      (operation(method, path) as Record<string, unknown>)['x-cli'];
    // A session or an API key, as every people's route: never a run token, which could confirm for its person.
    for (const [method, path] of [
      ['GET', '/api/agents/runRequests'],
      ['GET', '/api/agents/runRequests/{requestId}'],
      ['POST', '/api/agents/runRequests/{requestId}/confirm'],
      ['POST', '/api/agents/runRequests/{requestId}/reject'],
      ['POST', '/api/agents/runRequests/{requestId}/withdraw'],
      ['POST', '/api/agents/runRequests/{requestId}/runAsMe'],
    ] as const)
      expect(operation(method, path).security).toBeUndefined();
    expect(cli('GET', '/api/agents/runRequests')).toMatchObject({
      command: 'run request list',
    });
    expect(
      cli('POST', '/api/agents/runRequests/{requestId}/confirm'),
    ).toMatchObject({
      command: 'run request confirm',
      args: ['requestId'],
      confirm: expect.any(String),
    });
    expect(
      cli('POST', '/api/agents/runRequests/{requestId}/runAsMe'),
    ).toMatchObject({ command: 'run request run-as-me' });
  });

  it('declares concurrent settlement conflicts on every run request mutation', () => {
    for (const action of ['confirm', 'reject', 'withdraw', 'runAsMe'])
      expect(
        operation('POST', `/api/agents/runRequests/{requestId}/${action}`)
          .responses,
      ).toHaveProperty('409');
  });

  it('names the credential of each route that takes no session', () => {
    expect(Object.keys(document.components?.securitySchemes ?? {})).toEqual(
      expect.arrayContaining(['runToken', 'runnerKey', 'registrationToken']),
    );
    expect(document.components?.securitySchemes?.runToken).toMatchObject({
      type: 'apiKey',
      in: 'header',
      name: 'x-nocobase-run-token',
    });
    expect(
      operation('GET', '/api/agents/runs/current/context').security,
    ).toEqual([{ runToken: [] }]);
    expect(operation('POST', '/api/agents/runners/claim').security).toEqual([
      { runnerKey: [] },
    ]);
    expect(
      operation('POST', '/api/agents/runners/runs/{runId}/complete').security,
    ).toEqual([{ runnerKey: [] }]);
    expect(operation('POST', '/api/agents/runners/register').security).toEqual(
      [],
    );
    expect(operation('GET', '/api/agents/dist/installScript').security).toEqual(
      [],
    );
    expect(operation('GET', '/api/agents/dist/manifest').security).toEqual([
      { runnerKey: [] },
      { registrationToken: [] },
      { downloadToken: [] },
      { cookieAuth: [] },
      { apiKeyAuth: [] },
    ]);
    expect(operation('GET', '/api/agents/available').security).toEqual([
      { cookieAuth: [] },
      { apiKeyAuth: [] },
      { runToken: [] },
    ]);
    expect(
      operation('PATCH', '/api/agents/runs/current/conversation').security,
    ).toEqual([{ runToken: [] }]);
    // People's routes inherit the document's session and API key requirement, minting a download token too.
    expect(
      operation('POST', '/api/agents/dist/downloadTokens').security,
    ).toBeUndefined();
    expect(
      operation('GET', '/api/settings/agents/runs').security,
    ).toContainEqual({ runToken: [] });
  });

  it('names the commands, and keeps the runner protocol off the command line', () => {
    const cli = (method: string, path: string) =>
      (operation(method, path) as Record<string, unknown>)['x-cli'];
    expect(cli('GET', '/api/agents/available')).toMatchObject({
      command: 'agent list',
      action: 'agents.agents/view',
    });
    expect(cli('PATCH', '/api/agents/runs/current/conversation')).toMatchObject(
      { command: 'conversation title set', args: ['title'] },
    );
    expect(cli('PATCH', '/api/agents/{agentId}')).toMatchObject({
      command: 'agent update',
      args: ['agentId'],
    });
    expect(cli('GET', '/api/settings/agents')).toMatchObject({
      command: 'agent list-all',
    });
    expect(cli('GET', '/api/settings/agents/agentNames')).toBe(false);
    for (const [method, path] of [
      ['POST', '/api/agents/runners/claim'],
      ['POST', '/api/agents/runners/runs/{runId}/complete'],
      ['POST', '/api/agents/runners/jobs/{jobId}/lease'],
      ['GET', '/api/agents/cli/info'],
      ['GET', '/api/agents/dist/manifest'],
      ['GET', '/api/agents/dist/installScript'],
      ['POST', '/api/agents/dist/downloadTokens'],
    ] as const)
      expect(cli(method, path)).toBe(false);
    for (const path of [
      '/api/agents/conversations',
      '/api/agents/conversations/{conversationId}',
    ])
      expect(cli('GET', path)).toMatchObject({ identities: ['person'] });
    expect(
      cli('PATCH', '/api/agents/conversations/{conversationId}'),
    ).toMatchObject({ identities: ['person'], bodyFile: 'file' });
    // Run-capable commands name an action; OnlineAgent-only owner operations stay person-only in the CLI.
    expect(
      operations().filter(
        (item) =>
          item.security?.some((entry) => 'runToken' in entry) &&
          !(item as { 'x-cli'?: { identities?: string[] } })[
            'x-cli'
          ]?.identities?.every((kind) => kind === 'person') &&
          !(item as { 'x-cli'?: { action?: string } })['x-cli']?.action,
      ),
    ).toEqual([]);
  });

  it('documents the bodies a handler reads itself, and the downloads', () => {
    const claim = operation('POST', '/api/agents/runners/claim');
    expect(claim.requestBody).toMatchObject({
      content: { 'application/json': { schema: { type: 'object' } } },
    });
    expect(
      operation('GET', '/api/agents/dist/installScript').responses?.['200'],
    ).toMatchObject({ content: { 'text/x-shellscript': {} } });
    expect(
      operation(
        'GET',
        '/api/agents/dist/products/{product}/versions/{version}/files/{file}',
      ).responses?.['200'],
    ).toMatchObject({
      content: {
        'application/gzip': { schema: { type: 'string', format: 'binary' } },
      },
    });
  });

  it('documents gzip JSON reports and their decompression limit', () => {
    for (const route of ['runs/{runId}', 'jobs/{jobId}']) {
      for (const action of ['events', 'complete', 'fail']) {
        const report = operation(
          'POST',
          `/api/agents/runners/${route}/${action}`,
        );
        expect(report.requestBody).toMatchObject({
          required: true,
          content: {
            'application/json': { schema: expect.any(Object) },
            'application/gzip': {
              schema: { type: 'string', format: 'binary' },
            },
          },
        });
        expect(report.responses?.['413']).toBeDefined();
      }
    }
  });
});
