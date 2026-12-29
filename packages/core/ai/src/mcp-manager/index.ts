/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { SequelizeCollectionManager } from '@nocobase/data-source-manager';
import { Op, Transaction } from '@nocobase/database';
import { Registry } from '@nocobase/utils';
import { MultiServerMCPClient, StdioConnection, StreamableHTTPConnection } from '@langchain/mcp-adapters';
import { StructuredToolInterface } from '@langchain/core/tools';
import { MCPEntry, MCPFilter, MCPManager, MCPOptions, MCPTestResult, MCPToolEntry } from './types';
import type { DynamicToolsProvider, Permission, ToolsRegistration } from '../tools-manager/types';
import type { Context } from '@nocobase/actions';
import { isAllowedMCPTransport, normalizeMCPOptions, renderMCPOptions } from './options-renderer';
import { UserContextMCPClientManager } from './user-context-client-manager';
import { MCPToolPermissionError } from './errors';

export class DefaultMCPManager implements MCPManager {
  private readonly mcpRegistry = new Registry<MCPEntry>({ override: true });
  private readonly provideCollectionManager: () => { collectionManager: SequelizeCollectionManager };
  private mode = 'memory';
  private client: MultiServerMCPClient | null = null;
  private toolsMap: Record<string, StructuredToolInterface[]> = {};
  private readonly userContextClientManager: UserContextMCPClientManager;

  constructor(private readonly app: any) {
    this.provideCollectionManager = () => app.mainDataSource;
    this.userContextClientManager = new UserContextMCPClientManager({
      app,
      listEntries: () => this.listMCP({ enabled: true, useUserContext: true }),
      buildConnection: (options) => this.buildMCPConnection(options),
    });
  }

  async init() {
    if (this.mode === 'memory') {
      await this.persistence();
      this.mode = 'database';
    }
    try {
      await this.rebuildClient();
    } catch (e) {
      this.app.log.error('fail to init mcp clients', e);
    }
  }

  async registerMCP(registration: { [key: string | symbol]: MCPOptions }): Promise<void> {
    if (this.mode === 'memory') {
      for (const [name, options] of Object.entries(registration)) {
        const entry = this.normalizeEntry(name, options);
        entry.fromFile = entry.fromFile === true || this.mcpRegistry.get(name)?.fromFile === true;
        this.mcpRegistry.register(name, entry);
      }
    } else {
      for (const [name, options] of Object.entries(registration)) {
        await this.persistenceEntry({
          name,
          ...this.normalizeEntry(name, options),
        });
      }
    }
  }

  async getMCP(name: string): Promise<MCPEntry> {
    return (await this.aiMcpClientsModel?.findOne({ where: { name } }))?.toJSON() as MCPEntry;
  }

  async listMCP(filter: MCPFilter = {}): Promise<MCPEntry[]> {
    const where = {};
    if (filter.name) {
      where['name'] = {
        [Op.substring]: filter.name,
      };
    }
    if (filter.enabled != null) {
      where['enabled'] = filter.enabled;
    }
    if (filter.transport) {
      where['transport'] = filter.transport;
    }
    if (filter.useUserContext != null) {
      where['useUserContext'] =
        filter.useUserContext === true
          ? true
          : {
              [Op.or]: [false, null],
            };
    }
    return (await this.aiMcpClientsModel?.findAll({ where }))?.map((item) => item.toJSON() as MCPEntry) ?? [];
  }

  async rebuildClient(): Promise<void> {
    // Close existing client if exists
    if (this.client) {
      try {
        await this.client.close();
      } catch (e) {
        // Ignore close errors
      }
      this.client = null;
    }
    this.toolsMap = {};

    // Get all enabled MCP entries
    const entries = await this.listMCP({ enabled: true, useUserContext: false });

    const connections: Record<string, StdioConnection | StreamableHTTPConnection> = {};
    for (const entry of entries) {
      if (!entry.enabled || entry.useUserContext || !isAllowedMCPTransport(entry)) {
        continue;
      }
      try {
        connections[entry.name] = this.buildMCPConnection(await renderMCPOptions(entry, this.app));
      } catch {
        this.app.log.warn('Skipping invalid MCP configuration', entry.name);
      }
    }
    if (!Object.keys(connections).length) {
      return;
    }

    // Create new client and initialize connections
    this.client = new MultiServerMCPClient(connections);
    const toolsMap = await this.client.initializeConnections();

    // Cache tools for each server
    for (const [serverName, tools] of Object.entries(toolsMap)) {
      this.toolsMap[serverName] = tools as StructuredToolInterface[];
    }
  }

  getClient(): MultiServerMCPClient | null {
    return this.client;
  }

  getMCPToolsProvider(): DynamicToolsProvider {
    return async (register: ToolsRegistration, filter): Promise<void> => {
      const toolsMap = await this.getActiveToolsMap(filter?.ctx);
      const permissions = await this.readToolPermissions(Object.keys(toolsMap));
      for (const [serverName, tools] of Object.entries(toolsMap)) {
        for (const tool of tools) {
          register.registerTools({
            scope: 'GENERAL',
            from: 'mcp',
            defaultPermission: this.resolveToolPermission(permissions, serverName, tool.name),
            introduction: { title: tool.name, about: tool.description },
            definition: {
              name: `mcp-${serverName}-${tool.name}`,
              description: tool.description || `MCP tool: ${tool.name} from ${serverName}`,
              schema: tool.schema,
            },
            invoke: async (ctx: Context, args: Parameters<typeof tool.invoke>[0]) => {
              const entry = await this.getMCP(serverName);
              if (!entry?.enabled || !isAllowedMCPTransport(entry)) {
                throw new Error(ctx.t('MCP server is disabled or deleted', { ns: '@nocobase/plugin-ai' }));
              }
              try {
                return await tool.invoke(args);
              } catch (error: unknown) {
                return {
                  status: 'error' as const,
                  content: error instanceof Error ? error.message : 'Tool invocation failed',
                };
              }
            },
          });
        }
      }
    };
  }

  private async getActiveToolsMap(ctx?: Context): Promise<Record<string, StructuredToolInterface[]>> {
    // Connection caches are not configuration authorities, including on other application instances.
    const entries = (await this.listMCP({ enabled: true })).filter(isAllowedMCPTransport);
    const sharedServers = new Set(entries.filter((entry) => !entry.useUserContext).map((entry) => entry.name));
    const userServers = new Set(entries.filter((entry) => entry.useUserContext).map((entry) => entry.name));
    const userToolsMap = ctx ? await this.userContextClientManager.getToolsMap(ctx) : {};
    return {
      ...Object.fromEntries(Object.entries(this.toolsMap).filter(([name]) => sharedServers.has(name))),
      ...Object.fromEntries(Object.entries(userToolsMap).filter(([name]) => userServers.has(name))),
    };
  }

  private async readToolPermissions(serverNames: string[]): Promise<Map<string, Permission>> {
    if (!serverNames.length) {
      return new Map();
    }
    const records = await this.collectionManager.getCollection('aiMcpToolPermissions').model.findAll({
      where: { serverName: { [Op.in]: serverNames } },
    });
    return new Map(
      records.map((record) => [
        JSON.stringify([record.get('serverName'), record.get('toolName')]),
        record.get('permission') === 'ALLOW' ? 'ALLOW' : 'ASK',
      ]),
    );
  }

  private resolveToolPermission(
    permissions: Map<string, Permission>,
    serverName: string,
    toolName: string,
  ): Permission {
    return permissions.get(JSON.stringify([serverName, toolName])) ?? (toolName.startsWith('get') ? 'ALLOW' : 'ASK');
  }

  async listMCPTools(ctx?: Context): Promise<Record<string, MCPToolEntry[]>> {
    const toolsMap = await this.getActiveToolsMap(ctx);
    const permissions = await this.readToolPermissions(Object.keys(toolsMap));
    return Object.fromEntries(
      Object.entries(toolsMap).map(([serverName, tools]) => [
        serverName,
        tools.map((tool) => ({
          name: `mcp-${serverName}-${tool.name}`,
          title: tool.name,
          description: tool.description,
          serverName,
          permission: this.resolveToolPermission(permissions, serverName, tool.name),
        })),
      ]),
    );
  }

  async updateMCPToolPermission(toolName: string, permission: Permission, ctx?: Context): Promise<void> {
    if (typeof toolName !== 'string' || !toolName.trim() || !['ASK', 'ALLOW'].includes(permission)) {
      throw new MCPToolPermissionError('INVALID_PERMISSION');
    }
    // Resolve from metadata, never by splitting the public name: both identifiers may contain hyphens.
    const matches = Object.values(await this.listMCPTools(ctx))
      .flat()
      .filter((tool) => tool.name === toolName);
    if (matches.length !== 1) {
      throw new MCPToolPermissionError('TOOL_NOT_FOUND_OR_AMBIGUOUS');
    }
    const tool = matches[0];
    await this.sequelize.transaction({ type: Transaction.TYPES.IMMEDIATE }, async (transaction) => {
      const server = await this.aiMcpClientsModel.findOne({
        where: { name: tool.serverName, enabled: true },
        transaction,
        lock: transaction.LOCK.UPDATE,
      });
      if (!server) {
        throw new MCPToolPermissionError('TOOL_NOT_FOUND_OR_AMBIGUOUS');
      }
      const permissionModel = this.collectionManager.getCollection('aiMcpToolPermissions').model;
      await permissionModel.upsert(
        { serverName: tool.serverName, toolName: tool.title, permission },
        {
          transaction,
          // Sequelize expects physical column names here, including when underscored is enabled.
          conflictFields: ['serverName', 'toolName'].map((name) => permissionModel.getAttributes()[name].field || name),
        },
      );
    });
  }

  async clearUserContextCache(): Promise<void> {
    await this.userContextClientManager.clear();
  }

  async testConnection(options: MCPOptions, ctx?: Context): Promise<MCPTestResult> {
    const failure = (message: string): MCPTestResult => ({
      success: false,
      error: ctx?.t?.(message, { ns: '@nocobase/plugin-ai' }) ?? message,
    });
    if (!options || !isAllowedMCPTransport(options)) {
      return failure('Invalid MCP configuration');
    }

    let client: MultiServerMCPClient | null = null;
    let timeout: ReturnType<typeof setTimeout>;
    try {
      const renderedOptions = await renderMCPOptions(options, this.app, ctx);
      if (renderedOptions.transport === 'stdio' && !renderedOptions.command) {
        return failure('Command is required for stdio transport');
      }
      if (renderedOptions.transport !== 'stdio' && !renderedOptions.url) {
        return failure('URL is required for HTTP/SSE transport');
      }

      const connection = this.buildMCPConnection(renderedOptions);
      const serverName = 'test-server';

      client = new MultiServerMCPClient({
        [serverName]: connection,
      });

      // Initialize connections with timeout
      const toolsMap = await Promise.race([
        client.initializeConnections(),
        new Promise<never>((_resolve, reject) => {
          timeout = setTimeout(() => reject(new Error('Connection timeout (60s)')), 60000);
        }),
      ]);
      const tools = toolsMap[serverName] || [];

      // Get tool names for display
      const toolNames = tools.map((tool) => tool.name);

      return {
        success: true,
        message: 'Connection successful',
        toolsCount: tools.length,
        tools: toolNames.slice(0, 20), // Limit to 20 tools for display
        toolsTruncated: toolNames.length > 20,
      };
    } catch {
      // Adapter exceptions can contain deployment commands or rendered request data.
      return failure('Failed to connect to MCP server');
    } finally {
      clearTimeout(timeout);
      if (client) {
        try {
          await client.close();
        } catch (e) {
          // Ignore close errors
        }
      }
    }
  }

  private buildMCPConnection(options: MCPOptions): StdioConnection | StreamableHTTPConnection {
    const { transport, command, args, env, url, headers, restart } = options;

    const endpoint = transport === 'stdio' ? command : url;
    if (!isAllowedMCPTransport(options) || typeof endpoint !== 'string' || !endpoint.trim()) {
      throw new Error('Invalid MCP configuration');
    }

    if (transport === 'stdio') {
      const connection: StdioConnection = {
        transport: 'stdio',
        command,
        args: args || [],
      };

      if (env && Object.keys(env).length > 0) {
        connection.env = env;
      }

      if (restart && typeof restart === 'object' && !Array.isArray(restart)) {
        connection.restart = restart;
      }

      return connection;
    }

    // For http or sse transport
    const connection: StreamableHTTPConnection = {
      transport,
      url,
    };

    if (headers && Object.keys(headers).length > 0) {
      connection.headers = headers;
    }

    return connection;
  }

  async persistence(): Promise<void> {
    for (const entry of this.mcpRegistry.getValues()) {
      await this.persistenceEntry(entry);
    }
  }

  private async persistenceEntry(entry: MCPEntry): Promise<void> {
    const normalizedEntry = normalizeMCPOptions(entry) as MCPEntry;
    await this.sequelize.transaction(async (transaction) => {
      const existed = await this.aiMcpClientsModel.findOne({ where: { name: normalizedEntry.name }, transaction });
      if (existed) {
        // A same-name deployment can arrive on the first start, before the legacy row has been disabled.
        const legacyStdio = existed.get('transport') === 'stdio' && existed.get('fromFile') !== true;
        await existed.update(
          {
            ...(legacyStdio && { enabled: false }),
            transport: normalizedEntry.transport,
            command: normalizedEntry.command ?? null,
            args: normalizedEntry.args,
            env: normalizedEntry.env,
            url: normalizedEntry.url ?? null,
            headers: normalizedEntry.headers,
            restart: normalizedEntry.restart ?? {},
            useUserContext: normalizedEntry.useUserContext,
            fromFile: normalizedEntry.fromFile === true || existed.get('fromFile') === true,
          },
          { transaction },
        );
        return;
      }

      await this.aiMcpClientsModel.create(
        {
          ...normalizedEntry,
        },
        { transaction },
      );
    });
  }

  private normalizeEntry(name: string, options: MCPOptions): MCPEntry {
    const entry: MCPEntry = {
      name,
      enabled: true,
      ...options,
      args: options.args ?? [],
      env: options.env ?? {},
      useUserContext: options.useUserContext === true,
    };
    return normalizeMCPOptions(entry) as MCPEntry;
  }

  private get aiMcpClientsCollection() {
    return this.collectionManager.getCollection('aiMcpClients');
  }

  private get aiMcpClientsModel() {
    return this.aiMcpClientsCollection?.model;
  }

  private get sequelize() {
    return this.collectionManager.db.sequelize;
  }

  private get collectionManager() {
    return this.provideCollectionManager().collectionManager;
  }
}

export function defineMCP(options: MCPOptions) {
  return options;
}

export { isRemoteMCPTransport } from './options-renderer';
export * from './types';
export * from './errors';
