/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import type { FlowDefinitionOptions, FlowModel, StepDefinition } from '@nocobase/flow-engine';

type Steps = Record<string, StepDefinition>;

/** A flow registered on a subclass replaces the inherited one, so the steps that stay have to be passed on. */
export function overrideFlow(
  Parent: Pick<typeof FlowModel, 'globalFlowRegistry'>,
  key: string,
  change: (steps: Steps) => Steps,
): FlowDefinitionOptions {
  const flow = Parent.globalFlowRegistry.getFlow(key);
  if (!flow) {
    throw new Error(`The flow "${key}" is not available in this version of NocoBase`);
  }
  return { ...flow.serialize(), key, steps: change(flow.steps) };
}
