/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { ResourceOptions } from '@nocobase/resourcer';
import { Repository, type Model } from '@nocobase/database';
import type { Context, Next } from '@nocobase/actions';
import { isRemoteMCPTransport, MCPOptions, MCPTestResult, MCPToolPermissionError } from '@nocobase/ai';
import { requiresStdioMigration, stdioMigrationMessage } from '../../common/mcp';

const namespace = '@nocobase/plugin-ai';
const toolPermissionErrorMessages: Record<MCPToolPermissionError['code'], string> = {
  INVALID_PERMISSION: 'Invalid MCP tool permission',
  TOOL_NOT_FOUND_OR_AMBIGUOUS: 'MCP tool not found or ambiguous',
};
const stdioMessage = 'Stdio MCP servers can only be configured in storage/ai/mcp/servers.json.';
const protectedMessage =
  'This MCP server is managed by deployment configuration. Only its enabled state can be changed.';
const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

const needsMigration = (record: Model) => requiresStdioMigration(record.get('transport'), record.get('fromFile'));

function validateRemoteValues(ctx: Context, values: Record<string, unknown>, requireTransport: boolean) {
  if (values.transport === 'stdio') {
    ctx.throw(403, ctx.t(stdioMessage, { ns: namespace }));
  }
  if ((requireTransport || Object.hasOwn(values, 'transport')) && !isRemoteMCPTransport(values.transport)) {
    ctx.throw(400, ctx.t('Transport must be either http or sse.', { ns: namespace }));
  }

  // Remote forms submit empty placeholders for process settings.
  const { command, args, env, restart, headers, url, useUserContext, enabled } = values;
  const hasProcessSettings =
    (command != null && command !== '') ||
    (args != null && (!Array.isArray(args) || args.length > 0)) ||
    [env, restart].some((value) => value != null && (!isRecord(value) || Object.keys(value).length > 0));
  const invalidHeaders =
    headers != null &&
    (!isRecord(headers) ||
      Object.entries(headers).some(([key, value]) => key.includes('{{') || typeof value !== 'string'));
  if (
    hasProcessSettings ||
    invalidHeaders ||
    Object.keys(values).some((key) => key.includes('{{')) ||
    (url != null && typeof url !== 'string') ||
    (useUserContext !== undefined && typeof useUserContext !== 'boolean') ||
    (enabled !== undefined && typeof enabled !== 'boolean')
  ) {
    ctx.throw(400, ctx.t('Invalid MCP configuration', { ns: namespace }));
  }
}

async function protectMCPWrites(ctx: Context, next: Next) {
  const { actionName, params } = ctx.action;
  if (!['create', 'update', 'destroy', 'firstOrCreate', 'updateOrCreate'].includes(actionName)) {
    return next();
  }

  const repository = ctx.db.getRepository('aiMcpClients');
  if (actionName === 'destroy') {
    const matches = await repository.find({
      filter: params.filter,
      filterByTk: params.filterByTk,
      fields: ['name', 'transport', 'fromFile'],
    });
    if (matches.some(needsMigration)) {
      ctx.throw(403, ctx.t(stdioMigrationMessage, { ns: namespace }));
    }
    if (matches.some((record) => record.get('fromFile') === true)) {
      ctx.throw(403, ctx.t(protectedMessage, { ns: namespace }));
    }
    return next();
  }

  const rawValues: unknown = params.values;
  const rows: unknown[] = Array.isArray(rawValues) ? rawValues : [rawValues];
  const sanitizedRows: Record<string, unknown>[] = [];
  for (const row of rows) {
    if (!isRecord(row)) {
      ctx.throw(400, ctx.t('Invalid MCP configuration', { ns: namespace }));
    }
    const values = { ...row };
    delete values.fromFile;
    sanitizedRows.push(values);
  }
  params.values = Array.isArray(rawValues) ? sanitizedRows : sanitizedRows[0];

  // Preflight every row before any builtin action can write; never forward pagination into the protection query.
  for (const values of sanitizedRows) {
    let matches: Model[] = [];
    if (actionName === 'update') {
      matches = await repository.find({
        filter: Array.isArray(rawValues) ? undefined : params.filter,
        filterByTk: Array.isArray(rawValues) ? values.name : params.filterByTk,
        fields: ['name', 'transport', 'fromFile'],
      });
    } else if (actionName === 'firstOrCreate' || actionName === 'updateOrCreate') {
      const match = await repository.findOne({ filter: Repository.valuesToFilter(values, params.filterKeys) });
      matches = match ? [match] : [];
      if (actionName === 'firstOrCreate' && match) {
        continue;
      }
    }
    if (matches.some(needsMigration)) {
      ctx.throw(403, ctx.t(stdioMigrationMessage, { ns: namespace }));
    }
    const enabledOnly = Object.keys(values).length === 1 && Object.hasOwn(values, 'enabled');
    if (!enabledOnly && matches.some((record) => record.get('fromFile') === true)) {
      ctx.throw(403, ctx.t(protectedMessage, { ns: namespace }));
    }
    const creating = actionName !== 'update' && !matches.length;
    validateRemoteValues(ctx, values, creating);
  }
  await next();
}

export const aiMcpClients: ResourceOptions = {
  name: 'aiMcpClients',
  middleware: protectMCPWrites,
  actions: {
    testConnection: async (ctx: Context, next: Next) => {
      const { filterByTk, values } = ctx.action.params;
      let options: MCPOptions;
      if (filterByTk != null) {
        if (typeof filterByTk !== 'string' || !filterByTk) {
          ctx.throw(403, ctx.t(stdioMessage, { ns: namespace }));
        }
        const record = await ctx.db.getRepository('aiMcpClients').findOne({ filterByTk });
        if (!record) {
          ctx.throw(404, ctx.t('MCP server not found', { ns: namespace }));
        }
        if (needsMigration(record)) {
          ctx.throw(403, ctx.t(stdioMigrationMessage, { ns: namespace }));
        }
        if (record.get('transport') === 'stdio') {
          // Never merge any request field into a saved process configuration.
          options = record.toJSON() as MCPOptions;
          if (!options.command) {
            ctx.body = {
              success: false,
              error: ctx.t('Command is required for stdio transport', { ns: namespace }),
            } satisfies MCPTestResult;
            await next();
            return;
          }
        } else if (!isRemoteMCPTransport(record.get('transport'))) {
          ctx.throw(400, ctx.t('Invalid MCP configuration', { ns: namespace }));
        }
      }
      if (!options) {
        if (!isRecord(values)) {
          ctx.throw(400, ctx.t('Invalid MCP configuration', { ns: namespace }));
        }
        validateRemoteValues(ctx, values, true);
        const { transport, url, headers, useUserContext } = values;
        options = { transport, url, headers, useUserContext } as MCPOptions;
      }

      const plugin = ctx.app.pm.get('ai');
      ctx.body = await plugin.ai.mcpManager.testConnection(options, ctx);
      await next();
    },
    rebuildClient: async (ctx, next) => {
      const plugin = ctx.app.pm.get('ai');
      await plugin.ai.mcpManager.rebuildClient();
      ctx.body = { success: true };
      await next();
    },
    listTools: async (ctx, next) => {
      const plugin = ctx.app.pm.get('ai');
      ctx.body = await plugin.ai.mcpManager.listMCPTools(ctx);
      await next();
    },
    listSavedTools: async (ctx: Context, next: Next) => {
      const { filterByTk } = ctx.action.params;
      if (typeof filterByTk !== 'string' || !filterByTk) {
        return ctx.throw(400, ctx.t('Invalid MCP configuration', { ns: namespace }));
      }
      const server = await ctx.db.getRepository('aiMcpClients').findOne({
        filterByTk,
        fields: ['name', 'transport', 'fromFile'],
      });
      if (!server || !needsMigration(server)) {
        return ctx.throw(404, ctx.t('MCP server not found', { ns: namespace }));
      }

      // Only saved overrides survive a restart. Do not connect to a legacy server to discover tools.
      const serverName = server.get('name');
      const records = await ctx.db.getModel('aiMcpToolPermissions').findAll({
        where: { serverName },
        attributes: ['toolName', 'permission'],
        order: [['toolName', 'ASC']],
      });
      ctx.body = {
        [serverName]: records.map((record) => ({
          name: record.get('toolName'),
          title: record.get('toolName'),
          permission: record.get('permission'),
          serverName,
        })),
      };
      await next();
    },
    updateToolPermission: async (ctx, next) => {
      const values: unknown = ctx.action.params.values;
      if (
        !isRecord(values) ||
        typeof values.toolName !== 'string' ||
        !values.toolName.trim() ||
        (values.permission !== 'ASK' && values.permission !== 'ALLOW')
      ) {
        return ctx.throw(400, ctx.t('Invalid MCP tool permission', { ns: namespace }));
      }
      const { toolName, permission } = values;
      const plugin = ctx.app.pm.get('ai');
      try {
        await plugin.ai.mcpManager.updateMCPToolPermission(toolName, permission, ctx);
      } catch (error: unknown) {
        if (error instanceof MCPToolPermissionError) {
          return ctx.throw(400, ctx.t(toolPermissionErrorMessages[error.code], { ns: namespace }));
        }
        throw error;
      }
      ctx.body = { success: true };
      await next();
    },
  },
};

export default aiMcpClients;
