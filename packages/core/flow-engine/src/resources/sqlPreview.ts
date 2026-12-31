/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import type { FlowModel } from '../models/flowModel';

// A JS block can access a shared SQLResource via ctx.resource, ctx.model or
// ctx.model.context. The resource still belongs to its original flow runtime.
const previews = new WeakMap<FlowModel, Set<object>>();
const rendered = new WeakMap<FlowModel, object>();

// Cancelling the editor can leave a draft's buttons mounted. Its callbacks
// must stay in preview until the block renders the saved script again.
export function trackRenderedSqlPreview(model: FlowModel, preview?: object) {
  if (preview) rendered.set(model, preview);
  else rendered.delete(model);
}

export async function withSqlPreview<T>(model: FlowModel, preview: object, run: () => Promise<T>) {
  const active = previews.get(model) ?? new Set<object>();
  // Nested RunJS calls can share the same preview.
  if (active.has(preview)) return run();
  active.add(preview);
  previews.set(model, active);
  try {
    return await run();
  } finally {
    active.delete(preview);
    if (!active.size) previews.delete(model);
  }
}

export function activeSqlPreview(model: FlowModel): object | undefined {
  return previews.get(model)?.values().next().value ?? rendered.get(model);
}
