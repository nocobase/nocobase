/** Translate only structured quota evidence; never infer reset times from prose. */
import {
  antigravityQuotaTarget,
  type QuotaReport,
  type QuotaWindow,
} from '@nocobase/agent-protocol';
const object = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
const reset = (value: unknown): string | null =>
  typeof value === 'number' &&
  Number.isFinite(value) &&
  value > 0 &&
  value < 8640000000000
    ? new Date(value * 1000).toISOString()
    : null;
export function claudeQuota(
  value: unknown,
  model?: string,
): QuotaReport | undefined {
  const info = object(value);
  const windows = new Map<string, QuotaWindow>();
  const add = (
    name: string,
    sample: Record<string, unknown>,
    rejected: boolean,
  ) => {
    const family =
      name === 'seven_day_opus'
        ? 'opus'
        : name === 'seven_day_sonnet'
          ? 'sonnet'
          : name === 'seven_day_overage_included'
            ? 'fable'
            : undefined;
    if (family && model && !model.toLowerCase().includes(family)) return;
    if (!family && !['five_hour', 'seven_day', 'overage'].includes(name))
      return;
    const utilization = sample.utilization;
    const resetsAt = reset(sample.resetsAt);
    const usedPercent =
      typeof utilization === 'number' && Number.isFinite(utilization)
        ? Math.min(100, Math.max(0, utilization * 100))
        : undefined;
    // An optional field absent from the top-level event must not erase a window's snapshot.
    const previous = windows.get(name);
    windows.set(name, {
      window: name,
      scope: family && model ? 'model' : 'tool',
      target: family && model ? model : '',
      resetsAt: resetsAt ?? previous?.resetsAt ?? null,
      exhausted: rejected,
      ...(usedPercent === undefined
        ? previous?.usedPercent === undefined
          ? {}
          : { usedPercent: previous.usedPercent }
        : { usedPercent }),
    });
  };
  for (const [name, sample] of Object.entries(object(info.unifiedWindows)))
    if (sample && typeof sample === 'object') add(name, object(sample), false);
  if (typeof info.rateLimitType === 'string')
    add(
      info.rateLimitType,
      info,
      info.status === 'rejected' &&
        info.overageStatus !== 'allowed' &&
        info.overageStatus !== 'allowed_warning',
    );
  return windows.size ? { windows: [...windows.values()] } : undefined;
}
export function codexQuota(
  value: unknown,
  exhausted = false,
  error?: unknown,
): QuotaReport | undefined {
  const limits = object(value);
  let windows: QuotaWindow[] = [];
  let replacesUsage =
    !exhausted && (limits.limitId == null || limits.limitId === 'codex');
  for (const key of ['primary', 'secondary']) {
    const item = object(limits[key]);
    const usedPercent =
      typeof item.usedPercent === 'number' && Number.isFinite(item.usedPercent)
        ? Math.min(100, Math.max(0, item.usedPercent))
        : undefined;
    if (limits[key] != null && usedPercent === undefined) replacesUsage = false;
    if (usedPercent === undefined && !reset(item.resetsAt)) continue;
    windows.push({
      window:
        typeof item.windowDurationMins === 'number'
          ? `${item.windowDurationMins}m`
          : key,
      scope: 'tool',
      target: '',
      resetsAt: reset(item.resetsAt),
      ...(usedPercent === undefined ? {} : { usedPercent }),
      exhausted: exhausted && usedPercent !== undefined && usedPercent >= 100,
    });
  }
  if (exhausted) {
    const info = object(error);
    const structured = object(info.usageLimitExceeded);
    const errorReset = reset(structured.resetsAt ?? info.resetsAt);
    if (!windows.some((window) => window.exhausted)) {
      const highest = windows.reduce<QuotaWindow | undefined>(
        (best, window) =>
          !best || (window.usedPercent ?? -1) > (best.usedPercent ?? -1)
            ? window
            : best,
        undefined,
      );
      if (highest)
        windows = windows.map((window) =>
          window === highest ? { ...window, exhausted: true } : window,
        );
      else
        windows.push({
          window: 'account',
          scope: 'tool',
          target: '',
          resetsAt: errorReset,
          exhausted: true,
        });
    }
    if (errorReset)
      windows = windows.map((window) =>
        window.exhausted ? { ...window, resetsAt: errorReset } : window,
      );
  }
  return windows.length
    ? { windows, ...(replacesUsage ? { replacesUsage: true } : {}) }
    : undefined;
}

/** Only the leased model's group can affect admission or determine when the interrupted run may resume. */
export function antigravityQuota(
  value: unknown,
  model: string,
  exhausted = false,
  defaultModel = '',
): QuotaReport | undefined {
  const location = antigravityQuotaTarget(model);
  const group = model ? location : antigravityQuotaTarget(defaultModel);
  const windows = new Map<string, QuotaWindow>();
  const groups = object(object(object(value).command).data).groups;
  if (group.scope === 'provider' && Array.isArray(groups)) {
    const name =
      group.target === 'gemini' ? 'Gemini Models' : 'Claude and GPT models';
    const buckets = object(
      groups.find((item) => object(item).name === name),
    ).buckets;
    if (Array.isArray(buckets))
      for (const item of buckets) {
        const {
          window,
          remaining_fraction: left,
          reset_time: time,
        } = object(item);
        const key =
          window === '5h'
            ? 'five_hour'
            : window === 'weekly'
              ? 'seven_day'
              : undefined;
        if (
          !key ||
          typeof left !== 'number' ||
          !Number.isFinite(left) ||
          left > 1
        )
          continue;
        const resetsAt =
          typeof time === 'string' &&
          /^\d{4}-\d\d-\d\dT/.test(time) &&
          Number.isFinite(Date.parse(time))
            ? new Date(time).toISOString()
            : null;
        windows.set(key, {
          ...location,
          window: key,
          usedPercent: (1 - Math.max(0, left)) * 100,
          resetsAt,
          exhausted: left <= 0,
        });
      }
  }
  if (exhausted && ![...windows.values()].some((w) => w.exhausted)) {
    windows.set('account', {
      ...location,
      window: 'account',
      resetsAt: null,
      exhausted: true,
    });
  }
  return windows.size ? { windows: [...windows.values()] } : undefined;
}
