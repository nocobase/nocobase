/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { defineCollection } from '@nocobase/database';

export default defineCollection({
  name: 'publicFormsV2',
  dataCategory: 'system',
  filterTargetKey: 'key',
  migrationRules: ['overwrite', 'schema-only'],
  createdBy: true,
  updatedBy: true,
  fields: [
    { type: 'uid', name: 'key', unique: true },
    { type: 'string', name: 'dataSource', allowNull: false, defaultValue: 'main' },
    { type: 'string', name: 'collection', allowNull: false },
    { type: 'boolean', name: 'enabled', defaultValue: false },
    // The configuration itself is stored as flow models whose root has the key of the form as its uid.
    { type: 'string', name: 'title' },
    { type: 'json', name: 'published' },
    { type: 'integer', name: 'publishedVersion', defaultValue: 0 },
    { type: 'date', name: 'publishedAt' },
    // Either a scrypt hash or an environment variable template such as {{ $env.FORM_PASSWORD }}.
    { type: 'text', name: 'password', hidden: true },
    // Signs the visitor sessions of this form only. Replacing it ends every session at once.
    { type: 'string', name: 'secret', hidden: true },
    { type: 'integer', name: 'sessionMinutes', defaultValue: 60 },
    { type: 'integer', name: 'ipHourlyLimit', defaultValue: 20 },
    { type: 'integer', name: 'formHourlyLimit', defaultValue: 500 },
  ],
});
