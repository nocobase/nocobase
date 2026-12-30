/**
 * Ends the draft of a sync for good once a change of its source takes effect, wherever that was made: in the settings
 * of the source, in Authentication, by another instance, by a `config` command or in a configuration file. Changing the
 * settings back does not bring the draft back.
 *
 * The draft is held before the change is saved or applied, which waits for it. Removing what was read comes after, and
 * may fail: the draft stays held then, also after a restart.
 */
import { randomUUID } from 'node:crypto';

import type {
  AppConfigAccessor,
  AppConfigChangeSettled,
  AppConfigUpcomingChange,
} from '@nocobase/app-server/config';
import type { DatabaseConnection } from '@nocobase/db';

import { errorDetails } from './connection-test.js';
import type { SourceCatalog } from './catalog.js';
import { matchesFingerprint } from './fingerprint.js';
import {
  holdDraft,
  holdsAreOver,
  invalidateDraft,
  mayBeSaved,
  openDrafts,
  releaseDraft,
  type OpenDraft,
} from './runs.js';

export interface SourceDraftsOptions {
  readonly config: AppConfigAccessor;
  readonly catalog: SourceCatalog;
  readonly connection: () => DatabaseConnection;
  readonly warn: (details: object, message: string) => void;
}

/**
 * Whether a change leaves a draft of the source behind. `revision` is the one the configuration has with the change,
 * once that is known: a draft that started with it is a new one.
 */
type LeavesBehind = (
  draft: OpenDraft,
  revision?: string,
) => boolean | Promise<boolean>;

export class SourceDrafts {
  /** What is left to do after earlier changes, oldest first. One stays until the database took it. */
  private readonly pending: (() => Promise<void>)[] = [];
  private work: Promise<void> = Promise.resolve();
  private unsubscribe: (() => void) | undefined;
  /** Called with every draft that was ended, to stop what still reads for it. */
  public onEnded: ((runId: string) => void) | undefined;

  public constructor(private readonly options: SourceDraftsOptions) {}

  /** Takes part in every change of the configuration from now on. */
  public watch(): void {
    this.unsubscribe = this.options.config.beforeChange?.((change) =>
      this.prepare(change),
    );
  }

  /** Holds the drafts a change leaves behind. A change whose drafts cannot be held is refused. */
  private async prepare(
    change: AppConfigUpcomingChange,
  ): Promise<AppConfigChangeSettled | undefined> {
    const { config, warn } = this.options;
    const sources = this.changedSources(change);
    if (!sources.size) return undefined;
    const db = this.options.connection();
    const hold = {
      id: randomUUID(),
      // A reload saves nothing, so nothing but its own answer tells whether it was applied.
      revision: change.kind === 'update' ? change.revision : null,
    };
    const held: string[] = [];
    const release = () =>
      this.finish(async () => {
        for (const id of held) await releaseDraft(db, id, [hold.id]);
      });
    try {
      for (const draft of await openDrafts(db))
        if (
          await sources.get(draft.sourceId)?.(
            draft,
            change.kind === 'reload' ? change.revision : undefined,
          )
        ) {
          held.push(draft.id);
          await holdDraft(db, draft.id, hold);
        }
    } catch (error) {
      warn(
        errorDetails(error),
        'A change of a sync source was refused, because its draft could not be held.',
      );
      await release();
      throw error;
    }
    return (outcome) => {
      if (outcome === 'rolledBack') return release();
      // The draft stays held until the revision of the store tells more.
      if (outcome === 'unknown') return undefined;
      const revision = config.revisions?.().store;
      return this.finish(async () => {
        // Also one that started with the old settings since the others were held.
        for (const draft of await openDrafts(db))
          if (
            draft.settings.holds?.some(({ id }) => id === hold.id) ||
            (await sources.get(draft.sourceId)?.(draft, revision))
          )
            await this.end(draft.id);
      });
    };
  }

  /** The sources whose directory or connection a change touches. */
  private changedSources({
    previous,
    next,
  }: AppConfigUpcomingChange): ReadonlyMap<string, LeavesBehind> {
    const before = this.options.catalog.of(previous);
    const after = this.options.catalog.of(next);
    const sources = new Map<string, LeavesBehind>();
    const configured = after.configured();
    for (const [id, entry] of before.configured()) {
      const now = configured.get(id);
      if (!now) sources.set(id, () => true);
      else if (after.understands(now)) {
        const settings = after.settingsOf(now, id);
        if (settings === undefined || settings !== before.settingsOf(entry, id))
          // One that started with the new settings, in another instance, matches them.
          sources.set(
            id,
            async (draft) =>
              !(await matchesFingerprint(settings, draft.settings.sourceKey)),
          );
      } else if (before.movedOn(entry, { catalog: after, entry: now }))
        // Nothing to compare with here, but a draft that started after the change knows its revision.
        sources.set(
          id,
          ({ settings }, revision) =>
            (revision === undefined || settings.configRevision !== revision) &&
            before.movedOn(
              entry,
              { catalog: after, entry: now },
              settings.authenticatorReads,
            ),
        );
    }
    return sources;
  }

  /** Does something about drafts after a change. When the database refuses it, `settle` tries again. */
  private async finish(task: () => Promise<void>): Promise<void> {
    this.pending.push(task);
    try {
      await this.settle();
    } catch (error) {
      this.options.warn(
        errorDetails(error),
        'The draft of a changed sync source could not be updated yet.',
      );
    }
  }

  /** Finishes what an earlier change left to do. Call it before anything goes on with a draft. */
  public settle(): Promise<void> {
    const next = this.work.then(async () => {
      for (let task = this.pending[0]; task; task = this.pending[0]) {
        await task();
        this.pending.shift();
      }
    });
    this.work = next.catch(() => {});
    return next;
  }

  /**
   * Decides about a held draft when whoever held it is gone, such as a command that was stopped. Returns `false` while
   * the change may still be on its way.
   */
  public async resolve(
    draft: Pick<OpenDraft, 'id' | 'settings'>,
  ): Promise<boolean> {
    if (!holdsAreOver(draft)) return false;
    const { config, connection } = this.options;
    await config.reload();
    await this.settle();
    if (mayBeSaved(draft, config.revisions?.().store)) await this.end(draft.id);
    else
      await releaseDraft(
        connection(),
        draft.id,
        draft.settings.holds?.map(({ id }) => id) ?? [],
      );
    return true;
  }

  /**
   * Ends the drafts whose source changed while the application was down, or right before it stopped. Throws when such a
   * draft cannot even be held: the application must not run with the changed settings then, as nothing would be left
   * to show it once they are changed back.
   */
  public async recover(): Promise<void> {
    const { catalog, config, connection } = this.options;
    const revision = config.revisions?.().store;
    for (const draft of await openDrafts(connection())) {
      const entry = catalog.configured().get(draft.sourceId);
      const changed =
        draft.invalidReason !== null && mayBeSaved(draft, revision);
      if (
        !changed &&
        entry &&
        // Without its plugin nothing can be told about a source.
        (!catalog.hasType(entry) ||
          (await matchesFingerprint(
            catalog.settingsOf(entry, draft.sourceId),
            draft.settings.sourceKey,
          )))
      )
        continue;
      if (!changed)
        await holdDraft(connection(), draft.id, {
          id: randomUUID(),
          revision: null,
        });
      await this.finish(() => this.end(draft.id));
    }
  }

  public close(): void {
    this.unsubscribe?.();
  }

  private async end(runId: string): Promise<void> {
    if (await invalidateDraft(this.options.connection(), runId))
      this.onEnded?.(runId);
  }
}
