import type {
  TableViewConfig,
  TableViewSettings,
} from '../../../shared/table-views.js';
import type { TableViewStore } from './table-views.js';

/** A change of a person's table settings that is not stored yet, or whose answer has not arrived. */
export interface SettingsWrite {
  /** The person's settings once it is stored: null for a reset, absent when it leaves them as they are. */
  config?: TableViewConfig | null;
  readonly done: Promise<void>;
  /** Ends the write, whatever its outcome. */
  readonly finish: () => void;
}

/**
 * The unfinished writes of one person and table, oldest first. They outlive the list that started them: a list left
 * while it saves and opened again must neither read the settings from before the save nor save ahead of it.
 */
export class SettingsWrites {
  private readonly unfinished = new Set<SettingsWrite>();
  private started = 0;

  begin(config?: TableViewConfig | null): SettingsWrite {
    let resolve = (): void => {};
    const done = new Promise<void>((settle) => {
      resolve = settle;
    });
    const write: SettingsWrite = {
      ...(config === undefined ? {} : { config }),
      done,
      finish: () => {
        this.unfinished.delete(write);
        resolve();
      },
    };
    this.started += 1;
    this.unfinished.add(write);
    return write;
  }

  /** Runs a write once the earlier ones have ended. What `run` does with the answer happens before any later one. */
  async track<T>(
    run: () => Promise<T>,
    config?: TableViewConfig | null,
  ): Promise<T> {
    const write = this.begin(config);
    try {
      await this.earlier(write);
      return await run();
    } finally {
      write.finish();
    }
  }

  /** The settings the unfinished writes lead to: null after a reset, undefined when none changes them. */
  get config(): TableViewConfig | null | undefined {
    return [...this.unfinished]
      .filter((write) => write.config !== undefined)
      .at(-1)?.config;
  }

  /** The writes that began before `write`. */
  before(write: SettingsWrite): readonly SettingsWrite[] {
    const all = [...this.unfinished];
    return all.slice(0, Math.max(0, all.indexOf(write)));
  }

  /** Waits until the writes that began before `write` have ended. */
  async earlier(write: SettingsWrite): Promise<void> {
    await Promise.all(this.before(write).map((other) => other.done));
  }

  /**
   * Reads the settings once nothing is being written, and again when a write began meanwhile: that answer may predate
   * the write. Answers undefined once `active` says nobody is waiting any more.
   */
  async read(
    load: () => Promise<TableViewSettings>,
    active: () => boolean,
  ): Promise<TableViewSettings | undefined> {
    while (active()) {
      if (this.unfinished.size) {
        await Promise.all([...this.unfinished].map((write) => write.done));
        continue;
      }
      const started = this.started;
      const settings = await load();
      if (started === this.started) return settings;
    }
    return undefined;
  }
}

const writesByStore = new WeakMap<
  TableViewStore,
  Map<string, SettingsWrites>
>();

export function settingsWritesOf(
  store: TableViewStore,
  cacheKey: string,
): SettingsWrites {
  let byKey = writesByStore.get(store);
  if (!byKey) {
    byKey = new Map();
    writesByStore.set(store, byKey);
  }
  let writes = byKey.get(cacheKey);
  if (!writes) {
    writes = new SettingsWrites();
    byKey.set(cacheKey, writes);
  }
  return writes;
}
