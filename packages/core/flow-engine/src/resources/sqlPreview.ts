/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { JSRunner, type JSRunnerOptions } from '../JSRunner';
import type { FlowModel } from '../models/flowModel';

// A JS block can access a shared SQLResource via ctx.resource, ctx.model or
// ctx.model.context. The resource still belongs to its original flow runtime.
type SqlPreview = () => boolean;
const previews = new WeakMap<FlowModel, Set<SqlPreview>>();
const rendered = new WeakMap<FlowModel, SqlPreview>();

// Cancelling the editor can leave a draft's buttons mounted. Its callbacks
// must stay in preview until the block renders the saved script again.
export function trackRenderedSqlPreview(model: FlowModel, preview?: SqlPreview) {
  if (preview) rendered.set(model, preview);
  else rendered.delete(model);
}

// Both editor diagnostics and RunJS can use a resource initialized by a previous render.
// Mark that resource's model only while the preview is running. Keep JSRunner itself unchanged.
export class SqlPreviewRunner extends JSRunner {
  constructor(
    options: JSRunnerOptions,
    private model: FlowModel,
    private preview: SqlPreview,
  ) {
    super(options);
  }

  async run(code: string) {
    const active = previews.get(this.model) ?? new Set<SqlPreview>();
    if (active.has(this.preview)) return super.run(code);
    active.add(this.preview);
    previews.set(this.model, active);
    try {
      return await super.run(code);
    } finally {
      active.delete(this.preview);
    }
  }
}

export function activeSqlPreview(model: FlowModel): SqlPreview | undefined {
  return previews.get(model)?.values().next().value ?? rendered.get(model);
}
