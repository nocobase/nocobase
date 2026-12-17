/**
 * The MCP Server's three tools over an application's own commands: which modules and actions a caller is offered under
 * the settings, how an invocation becomes a request to the application, and every refusal on the way.
 */
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import {
  ApiDocsService,
  CliService,
  apiValidator,
  cliRoute,
  describeRoute,
  type CliCaller,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';

import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { Agents } from '../server/composition.js';
import { agentsApiError } from '../server/kernel/http.js';
import { acceptsApiKey, moduleCategoryOf } from '../server/mcp/catalog.js';
import type { McpConfig } from '../server/mcp/config.js';
import mcpEndpoint from '../server/mcp/endpoint.js';
import { cleanSchema } from '../server/mcp/schema.js';
import {
  MAX_RESPONSE_CHARS,
  createMcpService,
  type McpCall,
  type McpService,
} from '../server/mcp/service.js';
import { mcpCallOf, mcpUse } from '../server/route-support/mcp.js';
import infoGet from '../server/routes/mcp/info-get.js';
import settingsGet from '../server/routes/mcp/settings-get.js';
import settingsPatch from '../server/routes/mcp/settings-patch.js';
import { mcpServiceToken } from '../server/tokens.js';
import {
  createAgentsRouter,
  createAgentsTestApplication,
} from './helpers/api-routes.js';

const security = [{ apiKeyAuth: [] }];
/** A secret by its shape, which every answer has removed. */
const JWT = 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJhZGEifQ.c2lnbmF0dXJlMTIz';
const route = (
  command: string,
  action: string,
  extra: Record<string, unknown> = {},
) =>
  describeRoute({
    tags: ['Tickets'],
    summary: command,
    security,
    responses: { 200: { description: 'OK' } },
    ...extra,
    ...cliRoute({ command, action }),
  });

const ALL_ACTIONS = [
  'tickets/read',
  'tickets/write',
  'tickets/delete',
  'users/read',
  'tickets/transfer',
];

interface Seen {
  readonly method: string;
  readonly url: string;
  readonly headers: Headers;
  readonly body?: unknown;
}

async function setup(initial: McpConfig = { enabled: true }) {
  const seen: Seen[] = [];
  const remember = (request: Request, body?: unknown) => {
    seen.push({
      method: request.method,
      url: request.url,
      headers: request.headers,
      ...(body === undefined ? {} : { body }),
    });
  };
  const api = new Hono();
  // Names no action, so any person is offered it, but not a scoped key.
  api.get(
    '/support-tickets/stats',
    describeRoute({
      tags: ['Tickets'],
      summary: 'stats',
      security,
      responses: { 200: { description: 'OK' } },
      ...cliRoute({ command: 'support-tickets stats' }),
    }),
    (context) => context.json({ data: {} }),
  );
  // Only a signed-in session reaches it.
  api.get(
    '/support-tickets/session',
    route('support-tickets session', 'tickets/read', {
      security: [{ cookieAuth: [] }],
    }),
    (context) => context.json({ data: {} }),
  );
  api.get(
    '/support-tickets/:ticketId/comments',
    route('support-tickets comments', 'tickets/read'),
    (context) => {
      remember(context.req.raw);
      return context.json({ data: [] });
    },
  );
  // Needs only reading, but does something: not a read.
  api.post(
    '/support-tickets/:ticketId/check',
    route('support-tickets check', 'tickets/read'),
    (context) => context.json({ data: {} }),
  );
  // Offered to holders of a human-only action alone.
  api.post(
    '/support-tickets/:ticketId/escalate',
    describeRoute({
      tags: ['Tickets'],
      summary: 'escalate',
      security,
      responses: { 200: { description: 'OK' } },
      ...cliRoute({
        command: 'support-tickets escalate',
        requiresAny: ['tickets/transfer'],
      }),
    }),
    (context) => context.json({ data: {} }),
  );
  api.get(
    '/support-tickets/:ticketId',
    route('support-tickets get', 'tickets/read'),
    (context) => {
      remember(context.req.raw);
      return context.json({ data: { id: context.req.param('ticketId') } });
    },
  );
  api.get(
    '/support-tickets',
    route('support-tickets list', 'tickets/read'),
    apiValidator(
      'query',
      z.object({
        q: z.string().optional(),
        pageSize: z.coerce.number().int().optional(),
      }),
    ),
    (context) => {
      remember(context.req.raw);
      // A large answer, to be cut.
      return context.json({ data: 'x'.repeat(MAX_RESPONSE_CHARS + 10) });
    },
  );
  api.post(
    '/support-tickets',
    route('support-tickets create', 'tickets/write', {
      parameters: [
        {
          in: 'header',
          name: 'Idempotency-Key',
          schema: { type: 'string' },
        },
      ],
    }),
    apiValidator(
      'json',
      z.object({ title: z.string(), priority: z.enum(['low', 'high']) }),
    ),
    (context) => {
      remember(context.req.raw, context.req.valid('json'));
      return context.json({ data: { id: '1', token: JWT } }, 201);
    },
  );
  api.delete(
    '/support-tickets/:ticketId',
    route('support-tickets delete', 'tickets/delete'),
    (context) => {
      remember(context.req.raw);
      return context.json({ error: { message: 'gone already' } }, 409);
    },
  );
  api.get('/users/:userId', route('user get', 'users/read'), (context) =>
    context.json({ data: {} }),
  );
  api.post(
    '/support-tickets/:ticketId/transfer',
    route('support-tickets transfer', 'tickets/transfer'),
    (context) => context.json({ data: {} }),
  );

  const docs = new ApiDocsService();
  docs.attach({
    api,
    describe: () => ({ info: { title: 'Test', version: '0.0.0' } }),
  });
  const cli = new CliService();
  const app = new Hono().route('/main/api', api);
  let config: McpConfig | undefined = initial;
  // How the routes' guards answer a scoped credential (`Auth.admits`), by method and path; unlisted ones admit it.
  const admission = new Map<string, boolean | undefined>();
  const probes: string[] = [];
  const mcp = createMcpService({
    config: () => config,
    document: () => docs.getDocument(),
    commandsOf: (document) => cli.commandsOf(document),
    offeredTo: (document, caller) => cli.manifestFor(document, caller).commands,
    callerOf: (identity) =>
      Promise.resolve({
        kind: 'person',
        userId: identity.kind === 'user' ? identity.userId : 'nobody',
        displayName: 'Ada',
        actions: new Set(ALL_ACTIONS),
      }),
    humanOnly: (action) => action === 'tickets/transfer',
    admits: (request) => {
      const key = `${request.method} ${new URL(request.url).pathname}`;
      probes.push(key);
      return Promise.resolve(admission.has(key) ? admission.get(key) : true);
    },
    dispatch: (request) => {
      const url = new URL(request.url);
      return Promise.resolve(
        app.fetch(
          new Request(
            `${url.origin}/main${url.pathname}${url.search}`,
            request,
          ),
        ),
      );
    },
    basePath: '/main',
  });

  const connect = async (
    actions: readonly string[] = ALL_ACTIONS,
    scoped = false,
    scopedSession = scoped,
  ) => {
    const caller: CliCaller = {
      kind: 'person',
      userId: 'ada',
      displayName: 'Ada',
      actions: new Set(actions),
    };
    const call: McpCall = {
      caller,
      headers: { 'x-api-key': 'key-ada' },
      origin: 'http://app.test',
      ...(scoped ? { scoped: true } : {}),
      ...(scopedSession ? { scopedSession: true } : {}),
    };
    const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
    await mcp.server(call).connect(serverSide);
    const client = new Client({ name: 'test', version: '0.0.0' });
    await client.connect(clientSide);
    const tool = async (name: string, args: Record<string, unknown> = {}) => {
      const result = (await client.callTool({ name, arguments: args })) as {
        content: { text: string }[];
        isError?: boolean;
      };
      const text = result.content[0]?.text ?? '';
      let json: unknown;
      try {
        json = JSON.parse(text);
      } catch {
        json = undefined;
      }
      return { isError: Boolean(result.isError), text, json };
    };
    return { client, tool, call };
  };

  return {
    mcp,
    seen,
    admission,
    probes,
    connect,
    configure: (next: McpConfig | undefined) => {
      config = next;
    },
  };
}

describe('MCP Server', () => {
  it('offers three tools, marking invoke_action read-only in read-only mode', async () => {
    const t = await setup({ enabled: true });
    const { client } = await t.connect();
    const names = (await client.listTools()).tools.map((tool) => [
      tool.name,
      tool.annotations?.readOnlyHint ?? false,
    ]);
    expect(names).toEqual([
      ['list_modules', true],
      ['list_actions', true],
      ['invoke_action', false],
    ]);
    t.configure({ enabled: true, readOnly: true });
    const invoke = (await client.listTools()).tools.find(
      (tool) => tool.name === 'invoke_action',
    );
    expect(invoke?.annotations).toMatchObject({
      readOnlyHint: true,
      destructiveHint: false,
    });
  });

  it('lists business and system modules open until switched off, never a human-only action', async () => {
    const t = await setup();
    const { tool } = await t.connect();
    const listed = await tool('list_modules');
    expect(listed.json).toMatchObject({
      readOnly: false,
      modules: [
        { module: 'support-tickets', category: 'business', actionCount: 7 },
        { module: 'user', category: 'system', actionCount: 1 },
      ],
    });
    const actions = await tool('list_actions', {
      modules: ['support-tickets'],
    });
    const ids = (
      actions.json as { actions: { actionId: string }[] }
    ).actions.map((action) => action.actionId);
    expect(ids).not.toContain('support-tickets:transfer');

    t.configure({ enabled: true, excludedModules: ['user'] });
    expect(
      (
        (await tool('list_modules')).json as { modules: { module: string }[] }
      ).modules.map((module) => module.module),
    ).toEqual(['support-tickets']);
    expect(
      await tool('invoke_action', {
        actionId: 'user:get',
        input: { userId: 'ada' },
      }),
    ).toMatchObject({
      isError: true,
      text: expect.stringContaining('MCP_MODULE_CLOSED'),
    });

    t.configure({ enabled: true, excludedModules: ['support-tickets'] });
    expect(
      (
        (await tool('list_modules')).json as { modules: { module: string }[] }
      ).modules.map((module) => module.module),
    ).toEqual(['user']);
    expect(
      await tool('invoke_action', {
        actionId: 'support-tickets:get',
        input: { ticketId: '7' },
      }),
    ).toMatchObject({
      isError: true,
      text: expect.stringContaining('MCP_MODULE_CLOSED'),
    });
  });

  it('describes an action by its operation, with page sizes capped and destructive actions marked', async () => {
    const t = await setup();
    const { tool } = await t.connect();
    const { json } = await tool('list_actions', { query: 'support-tickets' });
    const byId = new Map(
      (
        json as {
          actions: {
            actionId: string;
            readOnly: boolean;
            destructive: boolean;
            inputSchema: Record<string, unknown>;
          }[];
        }
      ).actions.map((action) => [action.actionId, action]),
    );
    expect(byId.get('support-tickets:list')).toMatchObject({
      readOnly: true,
      inputSchema: {
        type: 'object',
        properties: { pageSize: { maximum: 50 } },
      },
    });
    expect(byId.get('support-tickets:create')).toMatchObject({
      readOnly: false,
      destructive: false,
      inputSchema: {
        properties: { title: { type: 'string' } },
        required: ['title', 'priority'],
      },
    });
    expect(byId.get('support-tickets:delete')).toMatchObject({
      destructive: true,
    });
    expect(await tool('list_actions', {})).toMatchObject({
      isError: true,
      text: expect.stringContaining('INVALID_ARGUMENT'),
    });
  });

  it('sends an invocation to the application as the caller, capped, cut and redacted', async () => {
    const t = await setup();
    const { tool } = await t.connect();

    const created = await tool('invoke_action', {
      actionId: 'support-tickets:create',
      input: { title: 'Printer', priority: 'high' },
    });
    expect(created.isError).toBe(false);
    expect(created.text).not.toContain(JWT);
    expect(created.text).toContain('[REDACTED]');
    const post = t.seen.at(-1);
    expect(post).toMatchObject({
      method: 'POST',
      url: 'http://app.test/main/api/support-tickets',
      body: { title: 'Printer', priority: 'high' },
    });
    expect(post?.headers.get('x-api-key')).toBe('key-ada');
    expect(post?.headers.get('x-nocobase-client')).toBe('mcp');
    expect(post?.headers.get('idempotency-key')).toMatch(
      /^\d{13}\.[0-9a-f-]{36}$/u,
    );

    const list = await tool('invoke_action', {
      actionId: 'support-tickets:list',
      input: { q: 'printer', pageSize: 500 },
    });
    expect(new URL(t.seen.at(-1)?.url ?? '').searchParams.get('pageSize')).toBe(
      '50',
    );
    expect(list.text).toContain('[Truncated:');
    await tool('invoke_action', { actionId: 'support-tickets:list' });
    expect(new URL(t.seen.at(-1)?.url ?? '').searchParams.get('pageSize')).toBe(
      '50',
    );
    expect(list.text.length).toBeLessThan(MAX_RESPONSE_CHARS + 300);

    const removed = await tool('invoke_action', {
      actionId: 'support-tickets:delete',
      input: { ticketId: 'a b' },
    });
    expect(t.seen.at(-1)?.url).toBe(
      'http://app.test/main/api/support-tickets/a%20b',
    );
    expect(removed).toMatchObject({
      isError: true,
      text: expect.stringContaining('gone already'),
    });

    expect(
      await tool('invoke_action', {
        actionId: 'support-tickets:get',
        input: { ticketId: '1', extra: true },
      }),
    ).toMatchObject({
      isError: true,
      text: expect.stringContaining('Unknown input'),
    });
  });

  it('refuses what the caller may not do, what read-only mode forbids and everything once disabled', async () => {
    const t = await setup();
    const reader = await t.connect(['tickets/read']);
    expect(
      (
        (await reader.tool('list_modules')).json as {
          modules: { actionCount: number }[];
        }
      ).modules[0]?.actionCount,
    ).toBe(5);
    expect(
      await reader.tool('invoke_action', {
        actionId: 'support-tickets:create',
        input: { title: 'x', priority: 'low' },
      }),
    ).toMatchObject({
      isError: true,
      text: expect.stringContaining('MCP_ACTION_FORBIDDEN'),
    });
    expect(
      await reader.tool('invoke_action', { actionId: 'nothing:here' }),
    ).toMatchObject({
      isError: true,
      text: expect.stringContaining('MCP_ACTION_NOT_FOUND'),
    });
    expect(
      await reader.tool('invoke_action', {
        actionId: 'support-tickets:transfer',
        input: { ticketId: '1' },
      }),
    ).toMatchObject({
      isError: true,
      text: expect.stringContaining('MCP_ACTION_NOT_FOUND'),
    });

    const writer = await t.connect();
    t.configure({ enabled: true, readOnly: true });
    expect(
      (
        (await writer.tool('list_actions', { modules: ['support-tickets'] }))
          .json as { actions: { readOnly: boolean }[] }
      ).actions.every((action) => action.readOnly),
    ).toBe(true);
    expect(
      await writer.tool('invoke_action', {
        actionId: 'support-tickets:create',
        input: { title: 'x', priority: 'low' },
      }),
    ).toMatchObject({
      isError: true,
      text: expect.stringContaining('MCP_READ_ONLY'),
    });

    t.configure({ enabled: false });
    expect(
      await writer.tool('invoke_action', {
        actionId: 'support-tickets:get',
        input: { ticketId: '1' },
      }),
    ).toMatchObject({
      isError: true,
      text: expect.stringContaining('MCP_DISABLED'),
    });
    expect(t.seen.filter((request) => request.method === 'POST')).toEqual([]);
  });

  it('answers a stateless Streamable HTTP request', async () => {
    const t = await setup();
    const { call } = await t.connect();
    const response = await t.mcp.handle(
      new Request('http://app.test/main/api/mcp', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          accept: 'application/json, text/event-stream',
        },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: 1,
          method: 'tools/call',
          params: {
            name: 'invoke_action',
            arguments: {
              actionId: 'support-tickets:get',
              input: { ticketId: '9' },
            },
          },
        }),
      }),
      call,
    );
    expect(response.status).toBe(200);
    expect(response.headers.get('mcp-session-id')).toBeNull();
    const body = (await response.json()) as {
      result: { content: { text: string }[] };
    };
    expect(JSON.parse(body.result.content[0]?.text ?? '')).toEqual({
      data: { id: '9' },
    });
  });
});

describe('MCP Server boundaries', () => {
  it('leaves out session-only and human-only routes, and counts only GET and repository reads as reads', async () => {
    const t = await setup();
    const { tool } = await t.connect();
    const { json } = await tool('list_actions', {
      modules: ['support-tickets'],
    });
    const actions = new Map(
      (
        json as { actions: { actionId: string; readOnly: boolean }[] }
      ).actions.map((action) => [action.actionId, action.readOnly]),
    );
    expect(actions.has('support-tickets:session')).toBe(false);
    expect(actions.has('support-tickets:escalate')).toBe(false);
    expect(actions.has('support-tickets:transfer')).toBe(false);
    expect(actions.get('support-tickets:check')).toBe(false);
    expect(actions.get('support-tickets:comments')).toBe(true);

    expect(acceptsApiKey(undefined)).toBe(true);
    expect(acceptsApiKey([])).toBe(true);
    expect(acceptsApiKey([{}])).toBe(true);
    expect(acceptsApiKey([{ cookieAuth: [] }, { apiKeyAuth: [] }])).toBe(true);
    expect(acceptsApiKey([{ cookieAuth: [] }])).toBe(false);
    expect(moduleCategoryOf('conversation')).toBe('system');
  });

  it('offers a scoped key only the commands that name an action it holds', async () => {
    const t = await setup();
    const ids = async (scoped: boolean) => {
      const { tool } = await t.connect(ALL_ACTIONS, scoped);
      const { json } = await tool('list_actions', {
        modules: ['support-tickets'],
      });
      return (json as { actions: { actionId: string }[] }).actions.map(
        (action) => action.actionId,
      );
    };
    expect(await ids(false)).toContain('support-tickets:stats');
    expect(await ids(true)).not.toContain('support-tickets:stats');
    const scoped = await t.connect(ALL_ACTIONS, true);
    expect(
      await scoped.tool('invoke_action', { actionId: 'support-tickets:stats' }),
    ).toMatchObject({
      isError: true,
      text: expect.stringContaining('MCP_ACTION_FORBIDDEN'),
    });
  });

  it('leaves out for a scoped credential the actions whose route refuses one, and modules left with none', async () => {
    const t = await setup();
    t.admission.set('GET /api/users/0', false);
    t.admission.set('GET /api/support-tickets/0/comments', false);
    // A route whose answer cannot be told stays offered, and is asked again.
    t.admission.set('GET /api/support-tickets', undefined);
    const modulesOf = async (scopedSession: boolean) => {
      const { tool } = await t.connect(ALL_ACTIONS, false, scopedSession);
      const { json } = await tool('list_modules');
      const { json: listed } = await tool('list_actions', {
        modules: ['support-tickets', 'user'],
      });
      return {
        modules: Object.fromEntries(
          (
            json as { modules: { module: string; actionCount: number }[] }
          ).modules.map((module) => [module.module, module.actionCount]),
        ),
        actions: (listed as { actions: { actionId: string }[] }).actions.map(
          (action) => action.actionId,
        ),
      };
    };

    // Any other key meets every route as before, without a probe.
    const full = await modulesOf(false);
    expect(t.probes).toEqual([]);
    expect(full.modules).toMatchObject({ user: 1 });
    expect(full.actions).toEqual(
      expect.arrayContaining([
        'support-tickets:comments',
        'support-tickets:list',
        'user:get',
      ]),
    );

    const scoped = await modulesOf(true);
    // A module with only refused actions is gone; a mixed one counts what stays.
    expect(scoped.modules.user).toBeUndefined();
    expect(scoped.modules['support-tickets']).toBe(
      full.modules['support-tickets']! - 1,
    );
    expect(scoped.actions).not.toContain('support-tickets:comments');
    expect(scoped.actions).not.toContain('user:get');
    expect(scoped.actions).toContain('support-tickets:list');
    expect(scoped.actions).toContain('support-tickets:get');

    // Each route is asked once, except the one whose answer could not be told.
    const asked = (key: string) =>
      t.probes.filter((probe) => probe === key).length;
    expect(asked('GET /api/users/0')).toBe(1);
    expect(asked('GET /api/support-tickets/0')).toBe(1);
    expect(asked('GET /api/support-tickets')).toBeGreaterThan(1);

    // Invoked directly, a left-out action is refused without being sent.
    const { tool } = await t.connect(ALL_ACTIONS, false, true);
    expect(
      await tool('invoke_action', {
        actionId: 'support-tickets:comments',
        input: { ticketId: '7' },
      }),
    ).toMatchObject({
      isError: true,
      text: expect.stringContaining('MCP_ACTION_FORBIDDEN'),
    });
    expect(t.seen).toEqual([]);
    // What it may do still runs.
    expect(
      await tool('invoke_action', {
        actionId: 'support-tickets:get',
        input: { ticketId: '7' },
      }),
    ).toMatchObject({ isError: false });
    expect(t.seen.map((request) => request.url)).toEqual([
      'http://app.test/main/api/support-tickets/7',
    ]);
  });

  it('refuses a path input that would resolve to another route, without sending anything', async () => {
    const t = await setup();
    const { tool } = await t.connect();
    for (const ticketId of ['..', '.', '']) {
      expect(
        await tool('invoke_action', {
          actionId: 'support-tickets:comments',
          input: { ticketId },
        }),
      ).toMatchObject({
        isError: true,
        text: expect.stringContaining('INVALID_ARGUMENT'),
      });
    }
    expect(t.seen).toEqual([]);
    await tool('invoke_action', {
      actionId: 'support-tickets:comments',
      input: { ticketId: '..a' },
    });
    expect(t.seen.at(-1)?.url).toBe(
      'http://app.test/main/api/support-tickets/..a/comments',
    );
  });

  it('lowers a page size written as text', async () => {
    const t = await setup();
    const { tool } = await t.connect();
    for (const pageSize of ['+500', ' 500 ', '5e2', '500.0']) {
      await tool('invoke_action', {
        actionId: 'support-tickets:list',
        input: { pageSize },
      });
      expect(
        new URL(t.seen.at(-1)?.url ?? '').searchParams.get('pageSize'),
      ).toBe('50');
    }
  });

  it('expands local references, stops at a cycle and drops what JSON Schema clients do not read', () => {
    const document = {
      openapi: '3.1.0',
      info: { title: 'Test', version: '0.0.0' },
      components: {
        schemas: {
          Node: {
            type: 'object',
            properties: {
              id: { type: 'string', readOnly: true },
              name: { type: ['string', 'null'], example: 'a' },
              note: { type: 'string', nullable: true, 'x-internal': true },
              kind: { anyOf: [{ type: 'string' }, { type: 'null' }] },
              parent: { $ref: '#/components/schemas/Node' },
            },
            required: ['id', 'name'],
          },
        },
      },
    };
    expect(
      cleanSchema(document, { $ref: '#/components/schemas/Node' }),
    ).toEqual({
      type: 'object',
      properties: {
        name: { type: 'string' },
        note: { type: 'string' },
        kind: { type: 'string' },
        parent: {},
      },
      required: ['name'],
    });
  });
});

describe('MCP routes', () => {
  async function mount() {
    const t = await setup({ enabled: false });
    let revision = 'r1';
    const updates: unknown[] = [];
    const base = createAgentsTestApplication(
      { cliBrand: { displayName: 'Acme' } } as unknown as Agents,
      { publicBasePath: '/main' },
    );
    base.container.instance(mcpServiceToken, t.mcp);
    const config = {
      get: () => undefined,
      status: () => ({ store: { name: 'database' } }),
      revisions: () => ({ store: revision }),
      update: async (
        changes: unknown,
        { expectedRevision }: { expectedRevision: string },
      ) => {
        if (expectedRevision !== revision)
          throw agentsApiError({
            status: 'ABORTED',
            reason: 'CONFIG_REVISION_CONFLICT',
            message: 'Changed meanwhile.',
          });
        updates.push(changes);
        revision = 'r2';
        return { takesEffect: 'now' };
      },
    };
    const app = {
      ...base,
      config: config as unknown as AppPluginApplication['config'],
    };
    const router = await createAgentsRouter(app, [
      mcpEndpoint,
      settingsGet,
      settingsPatch,
      infoGet,
    ]);
    const rpc = (headers: Record<string, string>, params?: unknown) =>
      router.request('http://app.test/mcp', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          accept: 'application/json, text/event-stream',
          ...headers,
        },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: 1,
          method: 'tools/call',
          params: params ?? { name: 'list_modules', arguments: {} },
        }),
      });
    return { t, router, rpc, updates };
  }

  it('answers 404 while off, 405 to GET and DELETE, and only to an API key with use permission', async () => {
    const { t, router, rpc } = await mount();
    const user = { 'x-test-user': 'ada', 'x-test-can': 'agents.mcp/use' };
    expect(
      (await rpc({ ...user, authorization: 'Bearer key-ada' })).status,
    ).toBe(404);

    t.configure({ enabled: true });
    for (const method of ['GET', 'DELETE'])
      expect(
        (await router.request('http://app.test/mcp', { method })).status,
      ).toBe(405);
    // A browser session is not an API key.
    expect((await rpc({ ...user, cookie: 'session=abc' })).status).toBe(401);
    expect(
      (
        await rpc({
          'x-test-user': 'ada',
          authorization: 'Bearer key-ada',
        })
      ).status,
    ).toBe(403);

    const answer = await rpc(
      { ...user, authorization: 'Bearer key-ada', cookie: 'session=abc' },
      {
        name: 'invoke_action',
        arguments: {
          actionId: 'support-tickets:get',
          input: { ticketId: '7' },
        },
      },
    );
    expect(answer.status).toBe(200);
    const sent = t.seen.at(-1)?.headers;
    expect(sent?.get('x-api-key')).toBe('key-ada');
    expect(sent?.get('cookie')).toBeNull();
    expect(sent?.get('authorization')).toBeNull();
  });

  it('refuses an issued credential and passes a key scope on', async () => {
    const t = await setup();
    const caller = { can: async () => true };
    const guarded = new Hono()
      .use(async (context, next) => {
        context.set(
          'auth' as never,
          {
            user: { id: 'ada' },
            credential: { runId: 'r' },
          } as never,
        );
        context.set('caller' as never, caller as never);
        await next();
      })
      .post('/mcp', mcpUse as never, (context) => context.text('ok'))
      .onError((error, context) =>
        context.text((error as { reason?: string }).reason ?? '', 403),
      );
    const refused = await guarded.request('/mcp', { method: 'POST' });
    expect(await refused.text()).toBe('MCP_CREDENTIAL_FORBIDDEN');

    const callOf = async (permissions: unknown) => {
      const app = new Hono()
        .use(async (context, next) => {
          context.set('auth' as never, { user: { id: 'ada' } } as never);
          context.set(
            'authz' as never,
            { identity: { keyScope: { permissions } } } as never,
          );
          await next();
        })
        .post('/mcp', async (context) => {
          // Authentication counts a key with its own permissions as scoped.
          const call = await mcpCallOf(t.mcp as McpService, context, {
            isScopedSession: () => Promise.resolve(permissions !== null),
          });
          return context.json({
            scoped: call?.scoped ?? false,
            scopedSession: call?.scopedSession ?? false,
            headers: call?.headers,
          });
        });
      return (
        await app.request('http://app.test/mcp', {
          method: 'POST',
          headers: { 'x-api-key': 'key-ada', cookie: 'session=abc' },
        })
      ).json();
    };
    // A key with its own permissions is scoped; a key "same as me" narrows nothing.
    expect(
      await callOf([{ resource: { type: 'resource', id: 'x' }, actions: [] }]),
    ).toEqual({
      scoped: true,
      scopedSession: true,
      headers: { 'x-api-key': 'key-ada' },
    });
    expect(await callOf(null)).toEqual({
      scoped: false,
      scopedSession: false,
      headers: { 'x-api-key': 'key-ada' },
    });
  });

  it('shows the settings to readers, changes them for managers and refuses a stale revision', async () => {
    const { router, updates } = await mount();
    const get = (can: string) =>
      router.request('http://app.test/agents/mcp/settings', {
        headers: { 'x-test-user': 'ada', 'x-test-can': can },
      });
    const patch = (can: string, body: unknown) =>
      router.request('http://app.test/agents/mcp/settings', {
        method: 'PATCH',
        headers: {
          'x-test-user': 'ada',
          'x-test-can': can,
          'content-type': 'application/json',
        },
        body: JSON.stringify(body),
      });
    expect((await get('')).status).toBe(403);
    const read = await get('agents.mcp/read');
    expect(read.status).toBe(200);
    expect(await read.json()).toMatchObject({
      data: {
        enabled: false,
        canManage: false,
        endpoint: '/main/api/mcp',
        revision: 'r1',
      },
    });
    expect((await patch('agents.mcp/read', { enabled: true })).status).toBe(
      403,
    );
    expect(
      (await patch('agents.mcp/manage', { revision: 'r0', enabled: true }))
        .status,
    ).toBe(409);
    const changed = await patch('agents.mcp/manage', {
      revision: 'r1',
      enabled: true,
      excludedModules: ['b', 'a', 'a'],
    });
    expect(changed.status).toBe(200);
    expect(updates).toEqual([
      [
        { op: 'set', path: 'agents.mcp.enabled', value: true },
        { op: 'set', path: 'agents.mcp.excludedModules', value: ['a', 'b'] },
      ],
    ]);

    const info = await router.request('http://app.test/agents/mcp/info', {
      headers: { 'x-test-user': 'ada', 'x-test-can': 'agents.mcp/use' },
    });
    expect(await info.json()).toEqual({
      data: {
        appName: 'Acme',
        enabled: false,
        readOnly: false,
        endpoint: '/main/api/mcp',
        canUse: true,
        canManage: false,
      },
    });
  });
});
