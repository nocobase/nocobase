/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { defineCollection } from '@nocobase/database';

/**
 * Which role may run which SQL. Neither `flowSql` nor `roles` has a relation to this collection. Roles that may configure
 * the interface can edit `flowSql`, and a relation would let them change the permissions as well.
 */
export default defineCollection({
  name: 'flowSqlRoles',
  dataCategory: 'system',
  dumpRules: 'required',
  migrationRules: ['overwrite', 'schema-only'],
  autoGenId: false,
  timestamps: false,
  fields: [
    { type: 'string', name: 'sqlUid', primaryKey: true },
    { type: 'string', name: 'roleName', primaryKey: true },
  ],
});
