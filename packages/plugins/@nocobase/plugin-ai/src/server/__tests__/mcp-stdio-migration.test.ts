/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { mockDatabase } from '@nocobase/database';
import clientsDefinition from '../collections/ai-mcp-clients';
import permissionsDefinition from '../collections/ai-mcp-tool-permissions';
import DisableLegacyStdio from '../migrations/20261229000000-disable-legacy-stdio';

it.each([false, true])(
  'disables only unmanaged Stdio and preserves saved tool permissions (underscored: %s)',
  async (underscored) => {
    const db = mockDatabase({ underscored, tablePrefix: 'legacy_stdio_' });
    const clients = db.collection({ ...clientsDefinition, sortable: false });
    const permissions = db.collection(permissionsDefinition);
    const migration = new DisableLegacyStdio({
      db,
      sequelize: db.sequelize,
      queryInterface: db.sequelize.getQueryInterface(),
    });
    const legacy = { transport: 'stdio', command: 'original', args: ['server.js'], env: { MODE: 'test' } };
    const records = [
      { ...legacy, name: 'legacy', fromFile: false, enabled: true },
      { ...legacy, name: 'unknown', fromFile: null, enabled: true },
      { ...legacy, name: 'disabled', fromFile: false, enabled: false },
      { ...legacy, name: 'deployed', fromFile: true, enabled: true },
      { ...legacy, name: 'paused', fromFile: true, enabled: false },
      { name: 'remote', transport: 'http', enabled: true },
      { name: 'events', transport: 'sse', enabled: true },
    ];
    const saved = { serverName: 'legacy', toolName: 'get-items', permission: 'ASK' };
    try {
      await db.sync();
      await clients.repository.create({ values: records });
      await permissions.repository.create({ values: saved });
      await migration.up();
      await migration.up();
      for (const record of records) {
        const stored = await clients.repository.findOne({ filterByTk: record.name });
        expect(stored.toJSON()).toMatchObject({
          ...record,
          enabled: ['legacy', 'unknown'].includes(record.name) ? false : record.enabled,
        });
      }
      expect((await permissions.repository.findOne()).toJSON()).toMatchObject(saved);
    } finally {
      await permissions.model.drop();
      await clients.model.drop();
      await db.close();
    }
  },
);
