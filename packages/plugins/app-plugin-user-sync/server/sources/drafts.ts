/**
 * Ends the draft of a sync for good once a change of its source was saved, wherever that was done: in the settings of
 * the source, in Authentication or by another instance. Changing the settings back does not bring the draft back.
 */
import { isDeepStrictEqual } from 'node:util';

import type { AppConfigAccessor } from '@nocobase/app-server/config';
import type { DatabaseConnection } from '@nocobase/db';

import { errorDetails } from './connection-test.js';
import type { SourceCatalog } from './catalog.js';
import { invalidateDraft, openDrafts } from './runs.js';

export interface SourceDraftsOptions {
  readonly config: AppConfigAccessor;
  readonly catalog: SourceCatalog;
  readonly connection: () => DatabaseConnection;
  readonly warn: (details: object, message: string) => void;
}

/** The sources one change of the configuration moved on, with the `sourceKey` their drafts were read with. */
type Ended = ReadonlyMap<string, string>;

export class SourceDrafts {
  /** Changes whose drafts are still to be ended, oldest first. One stays until the database took it. */
  private readonly pending: Ended[] = [];
  private work: Promise<void> = Promise.resolve();
  private unsubscribe: (() => void)[] = [];
  /** Called with every draft that was ended, to stop what still reads for it. */
  public onEnded: ((runId: string) => void) | undefined;

  public constructor(private readonly options: SourceDraftsOptions) {}

  /**
   * Listens to the settings of sources and of authenticators. A save waits for its listeners, so the drafts are ended
   * before it is answered.
   */
  public watch(): void {
    const { config, catalog, warn } = this.options;
    this.unsubscribe = ['userSync', 'auth'].map((section) =>
      config.subscribe<unknown>(section, async ({ previous }) => {
        const before = catalog.withSection(section, previous);
        const ended = new Map<string, string>();
        for (const [id, entry] of before.configured()) {
          const old = before.settingsOf(entry, id);
          const now = catalog.configured().get(id);
          if (
            old &&
            !isDeepStrictEqual(old, now && catalog.settingsOf(now, id))
          )
            ended.set(id, old.key);
        }
        if (!ended.size) return;
        this.pending.push(ended);
        try {
          await this.settle();
        } catch (error) {
          // It stays pending, and nothing goes on with a draft before it was settled.
          warn(
            errorDetails(error),
            'The draft of a changed sync source could not be removed yet.',
          );
        }
      }),
    );
  }

  /** Finishes what an earlier change left to do. Call it before anything goes on with a draft. */
  public settle(): Promise<void> {
    const next = this.work.then(async () => {
      for (let ended = this.pending[0]; ended; ended = this.pending[0]) {
        for (const { id, sourceId, settings } of await openDrafts(
          this.options.connection(),
        ))
          // Only drafts of the settings that were replaced: one of the new settings may have started already.
          if (ended.get(sourceId) === settings.sourceKey) await this.end(id);
        this.pending.shift();
      }
    });
    this.work = next.catch(() => {});
    return next;
  }

  /** Ends the drafts whose source changed, or was being changed, when the application stopped. */
  public async recover(): Promise<void> {
    const { catalog, connection } = this.options;
    for (const draft of await openDrafts(connection())) {
      const entry = catalog.configured().get(draft.sourceId);
      // Without its plugin nothing can be told about a source.
      if (entry && !catalog.hasType(entry)) continue;
      if (
        draft.invalidReason !== null ||
        !entry ||
        catalog.sourceKey(entry, draft.sourceId) !== draft.settings.sourceKey
      )
        await this.end(draft.id);
    }
  }

  public close(): void {
    for (const unsubscribe of this.unsubscribe.splice(0)) unsubscribe();
  }

  private async end(runId: string): Promise<void> {
    if (await invalidateDraft(this.options.connection(), runId))
      this.onEnded?.(runId);
  }
}
