/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { createContext, useContext } from 'react';

export interface BlockTemplateInfo {
  uid?: string;
  key?: string;
  title?: string;
  description?: string;
  configured?: boolean;
}

export const BlockTemplateInfoContext = createContext<BlockTemplateInfo>({});

export const useBlockTemplateInfo = () => {
  return useContext(BlockTemplateInfoContext);
};
