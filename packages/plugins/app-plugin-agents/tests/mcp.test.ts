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

import type { McpConfig } from '../server/mcp/config.js';
import {
  MAX_RESPONSE_CHARS,
  createMcpService,
  type McpCall,
} from '../server/mcp/service.js';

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
  const mcp = createMcpService({
    config: () => config,
    document: () => docs.getDocument(),
    commandsOf: (document) => cli.commandsOf(document),
    offeredTo: (document, caller) => cli.manifestFor(document, caller).commands,
    callerOf: () => Promise.resolve(undefined),
    humanOnly: (action) => action === 'tickets/transfer',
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
    actions: readonly string[] = [
      'tickets/read',
      'tickets/write',
      'tickets/delete',
      'users/read',
      'tickets/transfer',
    ],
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

  it('lists business modules open and system modules closed until included, never a human-only action', async () => {
    const t = await setup();
    const { tool } = await t.connect();
    const listed = await tool('list_modules');
    expect(listed.json).toMatchObject({
      readOnly: false,
      modules: [
        { module: 'support-tickets', category: 'business', actionCount: 4 },
      ],
    });
    const actions = await tool('list_actions', {
      modules: ['support-tickets'],
    });
    const ids = (
      actions.json as { actions: { actionId: string }[] }
    ).actions.map((action) => action.actionId);
    expect(ids).not.toContain('support-tickets:transfer');

    t.configure({ enabled: true, includedSystemModules: ['user'] });
    expect(
      (
        (await tool('list_modules')).json as { modules: { module: string }[] }
      ).modules.map((module) => module.module),
    ).toEqual(['support-tickets', 'user']);

    t.configure({ enabled: true, excludedModules: ['support-tickets'] });
    expect((await tool('list_modules')).json).toMatchObject({ modules: [] });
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
    ).toBe(2);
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
