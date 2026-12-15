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
import RemoveMcpPermissionForeignKey from '../migrations/20261206000000-remove-mcp-permission-foreign-key';

const describeMigration = describe.runIf(['postgres', 'mysql', 'mariadb'].includes(process.env.DB_DIALECT));

describeMigration.each([false, true])('MCP permission foreign key migration (underscored: %s)', (underscored) => {
  it('removes the legacy reference while preserving overrides and their unique index', async () => {
    const db = mockDatabase({ underscored, tablePrefix: 'mcp_fk_test_' });
    const clients = db.collection({ ...clientsDefinition, sortable: false });
    const permissions = db.collection({
      ...permissionsDefinition,
      fields: [
        ...permissionsDefinition.fields.map((field) => {
          if (field.name === 'server') return { ...field, constraints: true };
          if (field.name === 'serverName') return { ...field, onDelete: 'CASCADE' };
          return field;
        }),
        {
          name: 'relatedPermission',
          type: 'belongsTo',
          target: 'aiMcpToolPermissions',
          foreignKey: 'relatedId',
          constraints: true,
        },
      ],
    });
    const qi = db.sequelize.getQueryInterface();
    const migration = new RemoveMcpPermissionForeignKey({ db, sequelize: db.sequelize, queryInterface: qi });
    const references = async () =>
      (await qi.getForeignKeyReferencesForTable(permissions.getTableNameWithSchema())) as { columnName: string }[];
    const override = { serverName: 'test-server', toolName: 'write', permission: 'ASK' };
    try {
      await migration.up();
      await db.sync();
      await clients.repository.create({ values: { name: 'test-server', transport: 'http' } });
      await permissions.repository.create({ values: override });
      expect(await references()).toHaveLength(2);

      await migration.up();
      await migration.up();
      const remaining = await references();
      expect(remaining).toHaveLength(1);
      expect(remaining[0]).toMatchObject({ columnName: permissions.model.getAttributes().relatedId.field });
      expect((await permissions.repository.findOne()).toJSON()).toMatchObject(override);
      await permissions.repository.create({ values: { ...override, toolName: 'read' } });
      await expect(permissions.repository.create({ values: override })).rejects.toMatchObject({
        name: 'SequelizeUniqueConstraintError',
      });

      if (db.isPostgresCompatibleDialect()) {
        await db.sequelize.query(`TRUNCATE TABLE ${clients.quotedTableName()}`);
        expect(await clients.repository.count()).toBe(0);
        expect(await permissions.repository.count()).toBe(2);
      }
    } finally {
      await permissions.model.drop();
      await clients.model.drop();
      await db.close();
    }
  });
});
