import { createUuid } from '@nocobase/app-client';
import { createContext, type Context } from 'react';
import type { ChatContextInput } from './context-model.js';
import type { ModelRef, ReasoningLevel } from '../../shared/models.js';
import type {
  ConversationMode,
  ConversationRunner,
  MessageAttachment,
} from '../../shared/conversations.js';

export interface PageDraft {
  id: string | null;
  agent: string | null;
  /** The kind of agent the panel was switched to; null or left out: chosen from the agents. */
  agentMode?: ConversationMode | null;
  text: string;
  files: readonly File[];
  /** The files already uploaded, by file: the receiving composer keeps them instead of uploading them again. */
  uploaded?: ReadonlyMap<File, MessageAttachment>;
  context?: ChatContextInput;
  model: ModelRef | null;
  thinking: ReasoningLevel | undefined;
  search: boolean;
  /** A Coding Agent's effort chosen in the composer: null for the Agent's default, left out when none was chosen. */
  effort?: string | null;
  /** The runtime chosen for a new Coding Agent conversation; null or left out: Auto. */
  runner?: ConversationRunner | null;
  /** The runtime an existing conversation's next message switches to. */
  pendingRunner?: ConversationRunner | null;
  /** The prefill the box already took (`ChatPanelValue.draft`): a remounted composer does not fill it in again. */
  prefill?: { readonly nonce: number; readonly text: string } | null;
}

/**
 * Why the message box is read: `peek` only looks, `move` hands it to another surface (refused while a message is being
 * sent), `leave` keeps it because the composer goes away.
 */
type DraftRead = 'peek' | 'move' | 'leave';

interface DraftReaders {
  /**
   * Null while a message is being sent. After `move` and `leave` the uploads it returned are handed over: the composer
   * no longer discards them as it goes away.
   */
  editor?: (
    read: DraftRead,
  ) => Pick<PageDraft, 'text' | 'files' | 'uploaded' | 'prefill'> | null;
  /** Everything the next message carries, with the selected UI sources read now. */
  context?: () => Promise<ChatContextInput>;
  /** What an earlier handover brought along and is still to be sent; the rest stays with the page's own sources. */
  carried?: () => ChatContextInput | undefined;
  choices?: () => Pick<
    PageDraft,
    | 'agent'
    | 'model'
    | 'thinking'
    | 'search'
    | 'effort'
    | 'runner'
    | 'pendingRunner'
  >;
}

/** The conversation a surface shows, kept up to date while it does. */
export interface ShownConversation {
  id: string | null;
  /** `ChatPanelValue.composerRevision`: another one asked for a fresh composer. */
  revision: number;
}

type Discard = (attachment: MessageAttachment) => void;

/** The message box of one surface: the side panel, or one visit to the full page. */
export class DraftSurface {
  readonly readers: DraftReaders = {};
  readonly kind: 'panel' | 'page';
  readonly #store: PageDraftStore;
  #shown: ShownConversation | null = null;
  #moved = false;
  #sending = false;
  readonly #listeners = new Set<() => void>();

  constructor(store: PageDraftStore, kind: 'panel' | 'page') {
    this.#store = store;
    this.kind = kind;
  }

  /** Whether the composer is sending a message, when it cannot be handed over. */
  get sending(): boolean {
    return this.#sending;
  }

  setSending(sending: boolean): void {
    if (this.#sending === sending) return;
    this.#sending = sending;
    for (const listener of this.#listeners) listener();
  }

  readonly subscribe = (listener: () => void): (() => void) => {
    this.#listeners.add(listener);
    return () => this.#listeners.delete(listener);
  };

  register<K extends keyof DraftReaders>(
    key: K,
    reader: Required<DraftReaders>[K],
  ): () => void {
    this.readers[key] = reader;
    return () => {
      if (this.readers[key] === reader) delete this.readers[key];
    };
  }

  /** The unsent message as it is; null while it is being sent. */
  read(
    id: string | null,
    read: DraftRead,
    base: Partial<PageDraft> = {},
  ): PageDraft | null {
    const editor = this.readers.editor?.(read);
    if (editor === null) return null;
    const context = this.readers.carried?.();
    return {
      agent: null,
      model: null,
      thinking: undefined,
      search: false,
      ...(context ? { context } : {}),
      ...base,
      ...this.readers.choices?.(),
      text: '',
      files: [],
      ...editor,
      id,
    };
  }

  /** Hands the unsent message to the other surface; the key it is claimed by, or null while it is being sent. */
  move(
    to: 'panel' | 'page',
    id: string | null,
    base?: Partial<PageDraft>,
  ): string | null {
    const draft = this.read(id, 'move', base);
    if (!draft) return null;
    this.#moved = true;
    return this.#store.save(draft, to);
  }

  /** The move did not happen: what is written stays here. */
  cancelMove(): void {
    this.#moved = false;
  }

  /** Whether the full page handed this conversation's message to the panel, which has not shown it yet. */
  expects(id: string): boolean {
    const { pending } = this.#store;
    return (
      this.kind === 'panel' &&
      pending?.to === 'panel' &&
      pending.draft.id === id
    );
  }

  /**
   * The unsent message a composer that is about to show starts from. It only looks, as rendering may repeat; `show`
   * takes it. A composer that moves within the surface (such as into the phone's nested drawer) renders before the one
   * it replaces has left, so that one is read directly.
   */
  claim(id: string | null, revision: number): PageDraft | null {
    if (id !== null && this.expects(id))
      return this.#store.pending?.draft ?? null;
    if (this.#shown?.id === id && this.#shown.revision === revision)
      return this.read(id, 'peek');
    const { kept } = this.#store;
    if (!kept || kept.draft.id !== id) return null;
    // On the same surface a fresh composer was asked for; elsewhere only a saved conversation is the same one.
    return (kept.surface === this ? kept.revision === revision : id !== null)
      ? kept.draft
      : null;
  }

  /** A conversation shows, starting from `restored`; the returned function keeps its unsent message as it leaves. */
  show(
    shown: ShownConversation,
    restored: PageDraft | null,
    discard: Discard,
  ): () => void {
    this.#shown = shown;
    this.#moved = false;
    this.#store.settle(restored, discard);
    return () => {
      if (this.#shown === shown) this.#shown = null;
      if (this.#moved || this.#store.closed) return;
      const draft = this.read(shown.id, 'leave');
      if (draft)
        this.#store.keep({
          surface: this,
          revision: shown.revision,
          draft,
          discard,
        });
    };
  }
}

interface KeptDraft {
  readonly surface: DraftSurface;
  readonly revision: number;
  readonly draft: PageDraft;
  readonly discard: Discard;
}

/**
 * The unsent message between two composers of one person: handed over by a move to the other surface (`pending`), or
 * kept while the conversation does not show (`kept`), such as while a phone's panel is closed. It holds one message,
 * in memory: showing another conversation drops it. Owned by the signed-in layout.
 */
export class PageDraftStore {
  readonly panel: DraftSurface = new DraftSurface(this, 'panel');
  /** Only the handoff navigation, or the panel it opens, may claim it. */
  pending: { key: string; draft: PageDraft; to: 'panel' | 'page' } | null =
    null;
  kept: KeptDraft | null = null;
  closed = false;
  #replaced: KeptDraft[] = [];
  readonly #used = new WeakSet<PageDraft>();

  /** The message box of one visit to a full page. */
  createPage(): DraftSurface {
    return new DraftSurface(this, 'page');
  }

  save(draft: PageDraft, to: 'panel' | 'page' = 'page'): string {
    const key = createUuid();
    this.pending = { key, draft, to };
    return key;
  }

  release(key: string): void {
    if (this.pending?.key === key) this.pending = null;
  }

  /** A composer already started from it; what became of the message since is not in it. */
  used(draft: PageDraft): boolean {
    return this.#used.has(draft);
  }

  keep(kept: KeptDraft): void {
    // Not discarded yet: the composer showing next may have started from it.
    if (this.kept) this.#replaced.push(this.kept);
    this.kept = kept;
  }

  /** A composer started from `restored`: anything else kept is dropped, with its uploads. */
  settle(restored: PageDraft | null, discard?: Discard): void {
    if (restored) {
      this.#used.add(restored);
      if (this.pending?.draft === restored) this.pending = null;
    }
    const taken = new Set(restored?.uploaded?.values());
    const dropped = this.kept ? [...this.#replaced, this.kept] : this.#replaced;
    this.kept = null;
    this.#replaced = [];
    for (const item of dropped)
      for (const attachment of item.draft.uploaded?.values() ?? [])
        if (!taken.has(attachment)) (discard ?? item.discard)(attachment);
  }

  /** For as long as the person is signed in; the returned function drops everything as they leave. */
  open(): () => void {
    this.closed = false;
    return () => {
      this.closed = true;
      this.pending = null;
      this.settle(null);
    };
  }
}
export const PageDraftStoreContext: Context<PageDraftStore | null> =
  createContext<PageDraftStore | null>(null);
/** What the composer below starts from. */
export const RestoredPageDraftContext: Context<PageDraft | null> =
  createContext<PageDraft | null>(null);
/** The surface the composer below belongs to; null where nothing is handed over or kept. */
export const CapturingPageDraftContext: Context<DraftSurface | null> =
  createContext<DraftSurface | null>(null);
