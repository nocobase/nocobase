import {
  ToolInfoSchema,
  ToolStatusDetailSchema,
  MAX_STATUS_DETAIL_LENGTH,
  createRedactor,
  type AgentTool,
  type ToolInfo,
} from '../protocol/index.ts';
import type { AgentAdapter } from '../agent/adapters/types.ts';

export const MODEL_REFRESH_INTERVAL_MS: number = 5 * 60_000;
export const MODEL_DETECTION_TIMEOUT_MS = 60_000;
export const TOOL_DETECTION_TIMEOUT_MS = 30_000;
const CLEANUP_TIMEOUT_MS = 3_000;
const detailRedactor = createRedactor();

function reportableDetail(detail: string | undefined): string | undefined {
  if (!detail) return undefined;
  const redacted = detailRedactor
    .text(detail.replace(/[\p{Cc}\p{Cf}]/gu, ' '))
    .trim()
    .slice(0, MAX_STATUS_DETAIL_LENGTH);
  const result = ToolStatusDetailSchema.safeParse(redacted);
  return result.success ? result.data : undefined;
}

class DetectionDeadline extends Error {}

/** A deadline also cancels the command; late results never reach the cache. */
async function bounded<T>(
  detect: (signal: AbortSignal) => Promise<T>,
  stop: AbortSignal,
  timeout: number,
): Promise<T> {
  const controller = new AbortController();
  const signal = AbortSignal.any([stop, controller.signal]);
  const timer = setTimeout(() => controller.abort(), timeout);
  let onAbort: () => void = () => {};
  try {
    signal.throwIfAborted();
    const aborted = new Promise<never>((_resolve, reject) => {
      onAbort = () => reject(new DetectionDeadline());
      signal.addEventListener('abort', onAbort, { once: true });
    });
    return await Promise.race([detect(signal), aborted]);
  } finally {
    clearTimeout(timer);
    signal.removeEventListener('abort', onAbort);
  }
}

/**
 * The coding tools whose program is on this machine, by the adapters' file checks alone: nothing is started and no
 * sign-in is read. A tool whose adapter cannot check without starting it is left out.
 */
export async function installedTools(
  adapters: ReadonlyMap<AgentTool, AgentAdapter>,
): Promise<AgentTool[]> {
  const found = await Promise.all(
    [...adapters].map(async ([kind, adapter]) => {
      try {
        return adapter.fingerprint &&
          (await adapter.fingerprint()) !== 'missing'
          ? kind
          : undefined;
      } catch {
        return undefined;
      }
    }),
  );
  return found.filter((kind): kind is AgentTool => kind !== undefined);
}

export async function detectTools(
  adapters: ReadonlyMap<AgentTool, AgentAdapter>,
  signal: AbortSignal = new AbortController().signal,
): Promise<ToolInfo[]> {
  const results = await Promise.all(
    [...adapters].map(
      async ([kind, adapter]): Promise<ToolInfo | undefined> => {
        try {
          const { installed, ...base } = await bounded(
            (input) => adapter.detect(input),
            signal,
            TOOL_DETECTION_TIMEOUT_MS,
          );
          if (!signal.aborted)
            return ToolInfoSchema.parse({
              kind,
              ...base,
              status:
                base.status ??
                (installed
                  ? base.authenticated
                    ? 'ready'
                    : 'needsLogin'
                  : 'notInstalled'),
            });
        } catch {
          // A failed inspection must not advertise the previous installation.
        }
        return signal.aborted
          ? undefined
          : { kind, authenticated: false, status: 'failed' };
      },
    ),
  );
  return results.filter((tool): tool is ToolInfo => tool !== undefined);
}

/** Fresh inspection instances never replace the adapters driving active runs. */
export class ToolCapabilitiesCache {
  private pending?: Promise<void>;
  private readonly detecting = new Set<Promise<unknown>>();
  private lastRefresh = -Infinity;
  private readonly fingerprints = new Map<AgentTool, string>();
  private force = new Set<AgentTool>();
  private readonly stopped = new AbortController();
  private readonly adaptersFor: () => ReadonlyMap<AgentTool, AgentAdapter>;
  public tools: readonly ToolInfo[];
  private readonly now: () => number;
  private readonly timeoutMs: number;
  constructor(
    adaptersFor: () => ReadonlyMap<AgentTool, AgentAdapter>,
    tools: readonly ToolInfo[],
    now: () => number = Date.now,
    timeoutMs: number = MODEL_DETECTION_TIMEOUT_MS,
  ) {
    this.adaptersFor = adaptersFor;
    this.tools = tools;
    this.now = now;
    this.timeoutMs = timeoutMs;
  }

  invalidate(): void {
    this.force = new Set(this.adaptersFor().keys());
    this.lastRefresh = -Infinity;
    this.refresh();
  }

  refresh(): void {
    if (
      this.stopped.signal.aborted ||
      this.pending ||
      this.now() - this.lastRefresh < MODEL_REFRESH_INTERVAL_MS
    )
      return;
    this.lastRefresh = this.now();
    const adapters = [...this.adaptersFor()];
    const forced = this.force;
    this.force = new Set();
    let cursor = 0;
    const inspectNext = async (): Promise<void> => {
      while (cursor < adapters.length && !this.stopped.signal.aborted) {
        const [kind, adapter] = adapters[cursor++];
        try {
          const fingerprint = adapter.fingerprint
            ? await adapter.fingerprint()
            : undefined;
          if (
            fingerprint !== undefined &&
            this.fingerprints.get(kind) === fingerprint &&
            !forced.has(kind)
          )
            continue;
          if (fingerprint !== undefined)
            this.fingerprints.set(kind, fingerprint);
          const detected = await this.inspect(
            (signal) => adapter.detect(signal),
            Math.min(TOOL_DETECTION_TIMEOUT_MS, this.timeoutMs),
          );
          const { installed, ...fields } = detected;
          const base = ToolInfoSchema.parse({
            kind,
            ...fields,
            status:
              fields.status ??
              (installed
                ? fields.authenticated
                  ? 'ready'
                  : 'needsLogin'
                : 'notInstalled'),
          });
          if (!installed || !base.authenticated) {
            this.replace(kind, base);
            continue;
          }
          if (!adapter.detectModels) {
            this.replace(kind, {
              ...base,
              modelsDetectionStatus:
                base.modelsDetectionStatus ?? 'unsupported',
            });
            continue;
          }
          try {
            const capability = await this.inspect((signal) =>
              adapter.detectModels!(signal),
            );
            this.replace(
              kind,
              ToolInfoSchema.parse({
                ...base,
                ...capability,
                modelsDetectionDetail: reportableDetail(
                  capability.modelsDetectionDetail,
                ),
                modelsDetectedAt: new Date(this.now()).toISOString(),
              }),
            );
          } catch (error) {
            const timedOut = error instanceof DetectionDeadline;
            this.replace(kind, {
              ...base,
              modelsDetectionStatus: 'failed',
              modelsDetectionError: timedOut
                ? 'Model detection timed out'
                : 'Model detection failed',
              ...(timedOut
                ? {
                    modelsDetectionDetail: `Model discovery exceeded ${this.timeoutMs} ms`,
                  }
                : {}),
              modelsDetectedAt: new Date(this.now()).toISOString(),
            });
          }
        } catch {
          this.replace(kind, { kind, authenticated: false, status: 'failed' });
        }
      }
    };
    this.pending = Promise.all([inspectNext(), inspectNext()])
      .then(() => undefined)
      // oxlint-disable-next-line typescript/no-misused-promises -- Promise.finally waits for the cleanup promise.
      .finally(async () => {
        await this.cleanup();
        this.pending = undefined;
        if (this.force.size) this.refresh();
      });
  }

  private inspect<T>(
    detect: (signal: AbortSignal) => Promise<T>,
    timeout = this.timeoutMs,
  ): Promise<T> {
    return bounded(
      (signal) => {
        const work = detect(signal);
        this.detecting.add(work);
        void work.then(
          () => this.detecting.delete(work),
          () => this.detecting.delete(work),
        );
        return work;
      },
      this.stopped.signal,
      timeout,
    );
  }

  private replace(kind: AgentTool, value?: ToolInfo): void {
    if (this.stopped.signal.aborted) return;
    const index = this.tools.findIndex((tool) => tool.kind === kind);
    this.tools =
      index < 0
        ? [...this.tools, ...(value ? [value] : [])]
        : this.tools.flatMap((tool) =>
            tool.kind === kind ? (value ? [value] : []) : [tool],
          );
  }

  private async cleanup(): Promise<void> {
    let timer: NodeJS.Timeout | undefined;
    await Promise.race([
      Promise.allSettled([...this.detecting]),
      new Promise<void>((resolve) => {
        timer = setTimeout(resolve, CLEANUP_TIMEOUT_MS);
      }),
    ]);
    clearTimeout(timer);
    this.detecting.clear();
  }

  async stop(): Promise<void> {
    this.stopped.abort();
    await this.cleanup();
  }
}
