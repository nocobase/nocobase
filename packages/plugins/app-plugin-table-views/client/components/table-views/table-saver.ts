import { ApiClientError } from '@nocobase/app-client';

import type {
  TableView,
  TableViewConfig,
} from '../../../shared/table-views.js';
import type { TableViewStore } from './table-views.js';

const SAVE_DELAY_MS = 400;

/** What a table's saver calls: the write itself and what to do with its outcome. */
export interface TableSaverHost {
  /** Answers `undefined` when the write was not sent because another one is under way. */
  readonly send: (config: TableViewConfig) => Promise<TableView | undefined>;
  readonly onSaving: () => void;
  /** `pending` is a newer change made meanwhile, which is sent next. */
  readonly onSaved: (
    view: TableView,
    pending: TableViewConfig | undefined,
  ) => void;
  readonly onFailed: (error: unknown) => void;
}

/**
 * Saves one table's settings: one write at a time, with the newest change waiting for the one in flight. Each table the
 * page shows gets a saver of its own, so whatever is waiting, under way or failed stays with the table it was made on.
 */
export class TableSaver {
  private host?: TableSaverHost;
  private queued?: TableViewConfig;
  private failed?: TableViewConfig;
  private inFlight = false;
  private timer?: ReturnType<typeof setTimeout>;
  private left = false;

  public constructor(
    public readonly store: TableViewStore,
    /** The person and the table. */
    public readonly cacheKey: string,
  ) {}

  /** Whether the page left this table or shows another in its place. */
  public get isLeft(): boolean {
    return this.left;
  }

  /** Called after every render of the table, so that a write sees its latest settings. */
  public connect(host: TableSaverHost): void {
    this.host = host;
  }

  public enter(): void {
    this.left = false;
  }

  /** Saves a change still waiting at once rather than dropping it; a failed save can no longer be retried. */
  public leave(): void {
    this.left = true;
    if (this.timer === undefined) return;
    this.stopTimer();
    void this.flush();
  }

  public change(config: TableViewConfig): void {
    this.queued = config;
    this.stopTimer();
    this.timer = setTimeout(() => {
      this.timer = undefined;
      void this.flush();
    }, SAVE_DELAY_MS);
  }

  public retry(): void {
    if (!this.left) void this.flush();
  }

  /** Forgets every change not saved yet: the settings were replaced. */
  public clear(): void {
    this.stopTimer();
    this.queued = undefined;
    this.failed = undefined;
  }

  private stopTimer(): void {
    clearTimeout(this.timer);
    this.timer = undefined;
  }

  private async flush(): Promise<void> {
    const host = this.host;
    if (!host || this.inFlight) return;
    const config = this.failed ?? this.queued;
    if (!config) return;
    this.inFlight = true;
    host.onSaving();
    try {
      const view = await host.send(config);
      if (this.failed === config) this.failed = undefined;
      if (this.queued === config) this.queued = undefined;
      // The host of the latest render, which may have changed during the write.
      if (view) this.host?.onSaved(view, this.queued);
    } catch (error) {
      // A refused write (4xx) is not retried as is; a lost answer is, with its key, before anything newer.
      const refused =
        error instanceof ApiClientError &&
        error.status >= 400 &&
        error.status < 500;
      if (refused) {
        if (this.queued === config) this.queued = undefined;
        this.failed = undefined;
      } else this.failed = config;
      this.inFlight = false;
      this.host?.onFailed(error);
      return;
    }
    this.inFlight = false;
    if (this.queued) void this.flush();
  }
}
