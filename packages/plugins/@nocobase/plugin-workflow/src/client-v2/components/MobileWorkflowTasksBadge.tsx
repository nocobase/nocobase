/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { useFlowContext } from '@nocobase/flow-engine';
import { Badge } from 'antd';
import React, { type PropsWithChildren } from 'react';
import {
  getWorkflowTaskRegistry,
  getWorkflowTaskTypeKeys,
  useWorkflowTaskCounts,
  type WorkflowTaskFlowContext,
} from '../taskCenter';

export function MobileWorkflowTasksBadge({ children }: PropsWithChildren) {
  const ctx = useFlowContext() as WorkflowTaskFlowContext;
  const taskTypes = getWorkflowTaskRegistry(ctx);
  const { counts } = useWorkflowTaskCounts(ctx, taskTypes);
  const total = getWorkflowTaskTypeKeys(taskTypes, true).reduce((sum, key) => sum + (counts[key]?.pending ?? 0), 0);
  return (
    <Badge count={total} size="small">
      {children}
    </Badge>
  );
}
