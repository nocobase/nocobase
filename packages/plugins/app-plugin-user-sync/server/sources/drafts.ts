/**
 * Ends the draft of a sync for good once a change of its source was saved, wherever that was done: in the settings of
 * the source, in Authentication, by another instance or by a `config` command. Changing the settings back does not
 * bring the draft back.
 */
import type { AppConfigAccessor } from '@nocobase/app-server/config';
import type { DatabaseConnection } from '@nocobase/db';

import { errorDetails } from './connection-test.js';
import type { SourceCatalog } from './catalog.js';
import { matchesFingerprint } from './fingerprint.js';
import { invalidateDraft, openDrafts, type OpenDraft } from './runs.js';

export interface SourceDraftsOptions {
  readonly config: AppConfigAccessor;
  readonly catalog: SourceCatalog;
  readonly connection: () => DatabaseConnection;
  readonly warn: (details: object, message: string) => void;
}

/** For each source, whether a draft was left behind by one change of the configuration. */
type Ended = ReadonlyMap<
  string,
  (draft: OpenDraft) => boolean | Promise<boolean>
>;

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
        const revision = config.revisions?.().store;
        const ended = new Map<
          string,
          (draft: OpenDraft) => boolean | Promise<boolean>
        >();
        for (const [id, entry] of before.configured()) {
          const now = catalog.configured().get(id);
          if (!now) ended.set(id, () => true);
          else if (catalog.understands(now)) {
            // Compared with the draft instead of `before`: when both sections change at once, `before` has the new
            // values of the other one. A draft that started with the new settings matches them.
            const settings = catalog.settingsOf(now, id);
            ended.set(
              id,
              async (draft) =>
                !(await matchesFingerprint(settings, draft.settings.sourceKey)),
            );
          } else if (before.movedOn(entry, { catalog, entry: now }))
            // Nothing to compare with here, but a draft that started after the change knows its revision.
            ended.set(
              id,
              ({ settings }) =>
                (revision === undefined ||
                  settings.configRevision !== revision) &&
                before.movedOn(
                  entry,
                  { catalog, entry: now },
                  settings.authenticatorReads,
                ),
            );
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
        for (const draft of await openDrafts(this.options.connection()))
          // Only drafts of the settings that were replaced: one of the new settings may have started already.
          if (await ended.get(draft.sourceId)?.(draft))
            await this.end(draft.id);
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
        !(await matchesFingerprint(
          catalog.settingsOf(entry, draft.sourceId),
          draft.settings.sourceKey,
        ))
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
