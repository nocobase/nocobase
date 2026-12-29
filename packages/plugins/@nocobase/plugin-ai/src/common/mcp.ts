/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

export const stdioMigrationMessage =
  'Legacy Stdio servers are unavailable. A deployment administrator must review each configuration, add it to storage/ai/mcp/servers.json with the same name, and restart NocoBase. Previously enabled servers may start immediately.';

export const requiresStdioMigration = (transport: unknown, fromFile: unknown): boolean =>
  transport === 'stdio' && fromFile !== true;
