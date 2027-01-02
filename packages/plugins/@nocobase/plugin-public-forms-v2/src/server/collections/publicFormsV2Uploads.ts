/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { defineCollection } from '@nocobase/database';

// Files uploaded by visitors. A file can only be attached to a submission made by the session that uploaded it.
export default defineCollection({
  name: 'publicFormsV2Uploads',
  dataCategory: 'runtime',
  migrationRules: ['schema-only'],
  fields: [
    { type: 'string', name: 'token', unique: true },
    { type: 'string', name: 'formKey', index: true },
    { type: 'string', name: 'sessionId', index: true },
    { type: 'string', name: 'fieldName' },
    { type: 'string', name: 'fileCollection' },
    { type: 'string', name: 'fileId' },
    { type: 'date', name: 'claimedAt' },
  ],
});
