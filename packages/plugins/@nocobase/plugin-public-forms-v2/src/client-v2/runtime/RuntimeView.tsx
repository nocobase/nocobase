/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { FlowEngineProvider, FlowModelRenderer, FlowViewContextProvider } from '@nocobase/flow-engine';
import React from 'react';
import type { Runtime } from './createRuntime';

export function RuntimeView({ runtime }: { runtime: Runtime }) {
  return (
    <FlowEngineProvider engine={runtime.engine}>
      <FlowViewContextProvider context={runtime.engine.context}>
        <FlowModelRenderer model={runtime.model} showFlowSettings={false} />
      </FlowViewContextProvider>
    </FlowEngineProvider>
  );
}
