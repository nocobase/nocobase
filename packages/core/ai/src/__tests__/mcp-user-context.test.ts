/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

const mcpClientMock = vi.hoisted(() => {
  const instances: any[] = [];

  class MultiServerMCPClient {
    connections: Record<string, any>;
    close = vi.fn();

    constructor(connections: Record<string, any>) {
      this.connections = connections;
      instances.push(this);
    }

    async initializeConnections() {
      if (Object.values(this.connections).some((connection) => connection?.failInitialize)) {
        throw new Error('initialize failed');
      }
      return Object.fromEntries(
        Object.keys(this.connections).map((serverName) => [
          serverName,
          [
            {
              name: 'getProfile',
              description: `Get profile from ${serverName}`,
              schema: {},
              invoke: vi.fn(async (args) => ({ serverName, args })),
            },
          ],
        ]),
      );
    }
  }

  return {
    instances,
    MultiServerMCPClient,
  };
});

vi.mock('@langchain/mcp-adapters', () => ({
  MultiServerMCPClient: mcpClientMock.MultiServerMCPClient,
}));

import { DefaultMCPManager, type MCPEntry, type MCPOptions } from '../mcp-manager';
import { normalizeMCPOptions, renderMCPOptions } from '../mcp-manager/options-renderer';
import { UserContextMCPClientManager } from '../mcp-manager/user-context-client-manager';

describe('user-bound MCP clients', () => {
  const createApp = () => ({
    mainDataSource: {
      collectionManager: {
        getCollection: () => ({ model: { findAll: vi.fn().mockResolvedValue([]) } }),
      },
    },
    environment: {
      getVariables: () => ({
        MCP_HOST: 'mcp.example.test',
        API_TOKEN: 'env-token',
      }),
    },
    log: {
      warn: vi.fn(),
    },
  });

  const createCtx = (id: number, extraUser: Record<string, unknown> = {}) =>
    ({
      state: {
        currentUser: {
          id,
          name: `user-${id}`,
          ...extraUser,
        },
      },
      auth: {
        user: {
          id,
          name: `user-${id}`,
          ...extraUser,
        },
      },
      db: {
        getRepository: () => ({
          findOne: vi.fn(),
        }),
      },
      request: {
        headers: {
          authorization: 'Bearer request-token',
          'x-role': 'admin',
        },
      },
      getBearerToken: () => 'request-token',
    }) as any;

  beforeEach(() => {
    mcpClientMock.instances.length = 0;
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('normalizes stdio records as not user-bound', () => {
    expect(
      normalizeMCPOptions({
        transport: 'stdio',
        command: 'node',
        args: ['server.js'],
        env: { TOKEN: '{{ $env.API_TOKEN }}' },
        useUserContext: true,
      }),
    ).toMatchObject({
      transport: 'stdio',
      command: 'node',
      args: ['server.js'],
      env: { TOKEN: '{{ $env.API_TOKEN }}' },
      useUserContext: false,
      headers: {},
    });
  });

  it('renders only the remote URL and header values, leaving all keys and control fields literal', async () => {
    const options = {
      transport: 'sse' as const,
      url: 'https://{{ $env.MCP_HOST }}/events',
      headers: { '{{ request.headers.x-role }}': '{{ currentUser.id }}' },
      name: '{{ currentUser.team }}',
      '{{ field }}': '{{ currentUser.name }}',
      command: '{{ currentUser.command }}',
      args: ['{{ request.token }}'],
      env: { VALUE: '{{ $env.API_TOKEN }}' },
      restart: { value: '{{ request.token }}' },
      useUserContext: true,
    };
    const ctx = createCtx(7);
    const repository = vi.spyOn(ctx.db, 'getRepository');
    const rendered = await renderMCPOptions(options, createApp(), ctx);
    expect(rendered).toMatchObject({
      ...options,
      url: 'https://mcp.example.test/events',
      headers: { '{{ request.headers.x-role }}': '7' },
    });
    expect(repository).not.toHaveBeenCalled();
  });

  it('renders only $env in deployed Stdio commands, arguments and environment values on test and rebuild', async () => {
    const app = createApp();
    const manager = new DefaultMCPManager(app);
    const ctx = createCtx(1);
    const bearerToken = vi.spyOn(ctx, 'getBearerToken');
    const users = vi.spyOn(ctx.db, 'getRepository');
    const options = {
      transport: 'stdio' as const,
      fromFile: true,
      command: '/opt/{{ $env.MCP_HOST }}/server',
      args: ['--host={{$env.MCP_HOST}}', '{{ request.token }}', '{{ currentUser.team }}'],
      env: { VALUE: '{{ $env.API_TOKEN }}', '{{ $env.MCP_HOST }}': '{{ ctx.currentUser.id }}' },
      restart: { value: '{{ $env.API_TOKEN }}' },
    };
    const expected = {
      transport: 'stdio',
      command: '/opt/mcp.example.test/server',
      args: ['--host=mcp.example.test', '{{ request.token }}', '{{ currentUser.team }}'],
      env: { VALUE: 'env-token', '{{ $env.MCP_HOST }}': '{{ ctx.currentUser.id }}' },
      restart: options.restart,
    };
    expect(await manager.testConnection(options, ctx)).toMatchObject({ success: true });
    expect(mcpClientMock.instances[0].connections['test-server']).toEqual(expected);
    vi.spyOn(manager, 'listMCP').mockResolvedValue([{ name: 'local', enabled: true, ...options }]);
    await manager.rebuildClient();
    expect(mcpClientMock.instances[1].connections.local).toEqual(expected);
    expect(options.env.VALUE).toBe('{{ $env.API_TOKEN }}');
    expect(bearerToken).not.toHaveBeenCalled();
    expect(users).not.toHaveBeenCalled();
  });

  it('skips a deployed server with a missing environment variable without dropping other connections', async () => {
    const app = createApp();
    const manager = new DefaultMCPManager(app);
    const local = { transport: 'stdio' as const, fromFile: true, command: '{{ $env.MISSING }}' };
    expect(await manager.testConnection(local)).toMatchObject({ success: false });
    vi.spyOn(manager, 'listMCP').mockResolvedValue([
      { ...local, name: 'local', enabled: true },
      { name: 'remote', transport: 'http', enabled: true, url: 'https://{{ $env.MCP_HOST }}/mcp' },
    ]);
    await manager.rebuildClient();
    expect(mcpClientMock.instances).toHaveLength(1);
    expect(mcpClientMock.instances[0].connections).toEqual({
      remote: { transport: 'http', url: 'https://mcp.example.test/mcp' },
    });
    expect(app.log.warn).toHaveBeenCalledWith('Skipping invalid MCP configuration', 'local');
  });

  it('closes failed test clients without returning adapter messages or stacks', async () => {
    const manager = new DefaultMCPManager(createApp());
    const init = vi.spyOn(mcpClientMock.MultiServerMCPClient.prototype, 'initializeConnections');
    init.mockRejectedValueOnce(new Error('adapter connection details'));
    try {
      const result = await manager.testConnection({ transport: 'http', url: 'https://example.test/mcp' });
      expect(result).toEqual({ success: false, error: 'Failed to connect to MCP server' });
      expect(mcpClientMock.instances[0].close).toHaveBeenCalledTimes(1);
    } finally {
      init.mockRestore();
    }
  });

  it.each([
    { transport: 'stdio' },
    { transport: 'stdio', fromFile: false },
    { transport: 'stdio', fromFile: 'true' },
    { transport: 'stdio', fromFile: true, useUserContext: true },
    { transport: '{{ request.headers.x-role }}', useUserContext: true },
    { transport: '{{ $env.TRANSPORT }}', fromFile: true },
    { transport: ['http'] },
    { transport: { name: 'http' } },
    { transport: 'unknown' },
  ])('does not render or connect an invalid transport or source: %j', async (fields) => {
    const app = createApp();
    const variables = vi.spyOn(app.environment, 'getVariables');
    const manager = new DefaultMCPManager(app);
    const options = { ...fields, command: 'fixture', url: 'https://example.test/mcp' } as MCPOptions;
    vi.spyOn(manager, 'listMCP').mockResolvedValue([{ name: 'invalid', enabled: true, ...options }]);
    expect(await manager.testConnection(options, createCtx(1))).toMatchObject({ success: false });
    await manager.rebuildClient();
    expect(await manager.listMCPTools(createCtx(1))).toEqual({});
    expect(variables).not.toHaveBeenCalled();
    expect(mcpClientMock.instances).toHaveLength(0);
  });

  it('keeps valid shared and user-bound servers available when other stored entries are invalid', async () => {
    const manager = new DefaultMCPManager(createApp());
    const base = { enabled: true, url: 'https://example.test/mcp' };
    const entries: MCPEntry[] = [
      { ...base, name: 'shared', transport: 'http' },
      { ...base, name: 'local', transport: 'stdio', fromFile: true, command: 'fixture' },
      { ...base, name: 'disabled', transport: 'stdio', fromFile: true, command: 'fixture', enabled: false },
      { ...base, name: 'legacy', transport: 'stdio', command: 'fixture' },
      { ...base, name: 'invalid', transport: '{{ $env.TRANSPORT }}' as MCPEntry['transport'] },
      { ...base, name: 'personal', transport: 'sse', useUserContext: true, headers: { User: '{{ currentUser.id }}' } },
      { ...base, name: 'bad-header', transport: 'sse', useUserContext: true, headers: { User: '{{ currentUser }}' } },
      { ...base, name: 'bad-url', transport: 'http', url: '' },
    ];
    vi.spyOn(manager, 'listMCP').mockImplementation(async (filter) =>
      entries.filter((entry) => !filter?.enabled || entry.enabled),
    );
    await manager.rebuildClient();
    expect(Object.keys(mcpClientMock.instances[0].connections)).toEqual(['shared', 'local']);
    const ctx = createCtx(9);
    expect(Object.keys(await manager.listMCPTools(ctx))).toEqual(['shared', 'local', 'personal']);
    expect(mcpClientMock.instances[1].connections).toEqual({
      personal: { transport: 'sse', url: base.url, headers: { User: '9' } },
    });

    entries.find((entry) => entry.name === 'personal').transport = 'stdio';
    expect(Object.keys(await manager.listMCPTools(ctx))).toEqual(['shared', 'local']);
  });

  it('renders environment and current user variables in MCP options', async () => {
    const rendered = await renderMCPOptions(
      {
        transport: 'http',
        url: 'https://{{ $env.MCP_HOST }}/users/{{ currentUser.id }}',
        headers: {
          Authorization: 'Bearer {{ $env.API_TOKEN }}',
          'X-User': '{{ $user.name }}',
        },
        useUserContext: true,
      },
      createApp(),
      createCtx(7),
    );

    expect(rendered).toMatchObject({
      transport: 'http',
      url: 'https://mcp.example.test/users/7',
      headers: {
        Authorization: 'Bearer env-token',
        'X-User': 'user-7',
      },
      useUserContext: true,
    });
  });

  it('renders NocoBase request in MCP options', async () => {
    const rendered = await renderMCPOptions(
      {
        transport: 'http',
        url: 'https://{{ $env.MCP_HOST }}/mcp',
        headers: {
          Authorization: 'Bearer {{ request.token }}',
          'X-Role': '{{ request.headers.x-role }}',
        },
        useUserContext: true,
      },
      createApp(),
      createCtx(7),
    );

    expect(rendered).toMatchObject({
      headers: {
        Authorization: 'Bearer request-token',
        'X-Role': 'admin',
      },
    });
  });

  it('does not render NocoBase request for shared MCP options', async () => {
    const rendered = await renderMCPOptions(
      {
        transport: 'http',
        url: 'https://{{ $env.MCP_HOST }}/mcp',
        headers: {
          Authorization: 'Bearer {{ request.token }}',
        },
        useUserContext: false,
      },
      createApp(),
      createCtx(7),
    );

    expect(rendered.headers).toMatchObject({
      Authorization: 'Bearer ',
    });
  });

  it('excludes user-bound records when rebuilding the shared client', async () => {
    const manager = new DefaultMCPManager(createApp() as any) as any;
    manager.listMCP = vi.fn().mockResolvedValue([]);

    await manager.rebuildClient();

    expect(manager.listMCP).toHaveBeenCalledWith({ enabled: true, useUserContext: false });
    expect(mcpClientMock.instances).toHaveLength(0);
  });

  it('registers user-bound tools from filter ctx', async () => {
    const manager = new DefaultMCPManager(createApp() as any) as any;
    manager.listMCP = vi.fn().mockResolvedValue([
      {
        name: 'profile',
        enabled: true,
        transport: 'http',
        url: 'https://{{ $env.MCP_HOST }}/{{ currentUser.id }}',
        headers: {},
        useUserContext: true,
      },
    ]);
    const registered: any[] = [];

    await manager.getMCPToolsProvider()(
      {
        registerTools: (tool) => registered.push(tool),
        registerDynamicTools: vi.fn(),
      },
      { ctx: createCtx(9) },
    );

    expect(registered).toHaveLength(1);
    expect(registered[0].definition.name).toBe('mcp-profile-getProfile');
    expect(mcpClientMock.instances[0].connections.profile.url).toBe('https://mcp.example.test/9');
  });

  it('lists user-bound tools from ctx', async () => {
    const manager = new DefaultMCPManager(createApp() as any) as any;
    manager.listMCP = vi.fn().mockResolvedValue([
      {
        name: 'profile',
        enabled: true,
        transport: 'http',
        url: 'https://{{ $env.MCP_HOST }}/{{ currentUser.id }}',
        headers: {},
        useUserContext: true,
      },
    ]);

    const tools = await manager.listMCPTools(createCtx(11));

    expect(tools.profile).toEqual([
      {
        name: 'mcp-profile-getProfile',
        title: 'getProfile',
        description: 'Get profile from profile',
        serverName: 'profile',
        permission: 'ALLOW',
      },
    ]);
    expect(mcpClientMock.instances[0].connections.profile.url).toBe('https://mcp.example.test/11');
  });

  it('returns empty tools and logs warning when user-bound MCP initialization fails', async () => {
    const app = createApp();
    const manager = new UserContextMCPClientManager({
      app,
      listEntries: async () => [
        {
          name: 'profile',
          enabled: true,
          transport: 'http',
          url: 'https://{{ $env.MCP_HOST }}/{{ currentUser.id }}',
          headers: {},
          useUserContext: true,
        },
      ],
      buildConnection: () => ({ failInitialize: true }) as any,
    });

    await expect(manager.getToolsMap(createCtx(1))).resolves.toEqual({});
    expect(app.log.warn).toHaveBeenCalledWith('fail to get user-bound mcp tools', expect.any(Error));
    expect(mcpClientMock.instances[0].close).toHaveBeenCalledTimes(1);
  });

  it('reuses cached user-bound tools and refreshes them after TTL', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(0);

    const manager = new UserContextMCPClientManager({
      app: createApp(),
      ttlMs: 10,
      maxSize: 10,
      listEntries: async () => [
        {
          name: 'profile',
          enabled: true,
          transport: 'http',
          url: 'https://{{ $env.MCP_HOST }}/{{ currentUser.id }}',
          headers: {},
          useUserContext: true,
        },
      ],
      buildConnection: (options) => options as any,
    });

    await manager.getToolsMap(createCtx(1));
    await manager.getToolsMap(createCtx(1));
    expect(mcpClientMock.instances).toHaveLength(1);

    vi.setSystemTime(11);
    await manager.getToolsMap(createCtx(1));

    expect(mcpClientMock.instances).toHaveLength(2);
    expect(mcpClientMock.instances[0].close).toHaveBeenCalledTimes(1);
  });

  it('evicts the oldest user-bound cache entry when max size is exceeded', async () => {
    const manager = new UserContextMCPClientManager({
      app: createApp(),
      ttlMs: 1000,
      maxSize: 1,
      listEntries: async () => [
        {
          name: 'profile',
          enabled: true,
          transport: 'http',
          url: 'https://{{ $env.MCP_HOST }}/{{ currentUser.id }}',
          headers: {},
          useUserContext: true,
        },
      ],
      buildConnection: (options) => options as any,
    });

    await manager.getToolsMap(createCtx(1));
    await manager.getToolsMap(createCtx(2));

    expect(mcpClientMock.instances).toHaveLength(2);
    expect(mcpClientMock.instances[0].close).toHaveBeenCalledTimes(1);

    await manager.clear();
    expect(mcpClientMock.instances[1].close).toHaveBeenCalledTimes(1);
  });
});
