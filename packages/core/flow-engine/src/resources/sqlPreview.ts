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
const previews = new WeakMap<FlowModel, Set<{ scope: SqlPreview }>>();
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
    // A timer may refresh a shared resource after run() has returned. Only
    // enter preview while its callback runs, never while waiting for the timer.
    const host = typeof window !== 'undefined' ? window : globalThis;
    for (const name of ['setTimeout', 'setInterval'] as const) {
      if (name in (options.globals ?? {})) continue;
      const schedule = host[name].bind(host);
      const withPreview = this.withPreview.bind(this);
      this.register(name, (callback: TimerHandler, delay?: number, ...args: unknown[]) => {
        if (typeof callback !== 'function') return schedule(callback, delay, ...args);
        return schedule(
          function (this: unknown, ...params: unknown[]) {
            return withPreview(() => callback.apply(this, params));
          },
          delay,
          ...args,
        );
      });
    }
  }

  run(code: string) {
    return this.withPreview(() => super.run(code));
  }

  private async withPreview<T>(invoke: () => T | Promise<T>): Promise<T> {
    if (!this.preview()) return invoke();
    // Overlapping callbacks must each release only their own entry.
    const entry = { scope: this.preview };
    const active = previews.get(this.model) ?? new Set<typeof entry>();
    active.add(entry);
    previews.set(this.model, active);
    try {
      return await invoke();
    } finally {
      active.delete(entry);
    }
  }
}

export function activeSqlPreview(model: FlowModel): SqlPreview | undefined {
  return previews.get(model)?.values().next().value?.scope ?? rendered.get(model);
}
