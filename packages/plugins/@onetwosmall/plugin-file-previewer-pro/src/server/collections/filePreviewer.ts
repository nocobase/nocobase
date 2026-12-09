/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { defineCollection } from '@nocobase/database';
import {
  DEFAULT_BASEMETAS_URL,
  DEFAULT_KKFILEVIEW_URL,
  DEFAULT_PREVIEWER_CONFIG,
  PREVIEWER_RESOURCE,
} from '../../shared/constants';

/**
 * Single-row settings collection. NocoBase 2.x imports every file of `server/collections` automatically
 * (`Plugin.loadCollections`), so the plugin must not register this collection by hand in `load()`.
 */
export default defineCollection({
  name: PREVIEWER_RESOURCE,
  dataCategory: 'business',
  dumpRules: 'required',
  migrationRules: ['overwrite', 'skip'],
  fields: [
    {
      type: 'string',
      name: 'previewType',
      defaultValue: DEFAULT_PREVIEWER_CONFIG.previewType,
    },
    {
      type: 'string',
      name: 'kkFileViewUrl',
      defaultValue: DEFAULT_KKFILEVIEW_URL,
    },
    {
      type: 'string',
      name: 'kkFileViewExtensions',
    },
    {
      type: 'string',
      name: 'customExtensions',
    },
    {
      type: 'string',
      name: 'basemetasUrl',
      defaultValue: DEFAULT_BASEMETAS_URL,
    },
  ],
});
