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
}

// Owned by the signed-in layout. Only a handoff navigation may claim the snapshot.
interface DraftReaders {
  /** Null while a message is being sent. The uploads it returns are handed over: leaving no longer discards them. */
  editor?: () => Pick<PageDraft, 'text' | 'files' | 'uploaded'> | null;
  context?: () => Promise<ChatContextInput>;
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
export class PageDraftStore {
  readonly readers: DraftReaders = {};
  pending: { key: string; draft: PageDraft } | null = null;
  #sending = false;
  readonly #listeners = new Set<() => void>();

  /** Whether the panel's composer is sending a message, when it cannot be handed over. */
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

  save(draft: PageDraft): string {
    const key = createUuid();
    this.pending = { key, draft };
    return key;
  }
  release(key: string): void {
    if (this.pending?.key === key) this.pending = null;
  }
}
export const PageDraftStoreContext: Context<PageDraftStore | null> =
  createContext<PageDraftStore | null>(null);
export const RestoredPageDraftContext: Context<PageDraft | null> =
  createContext<PageDraft | null>(null);

export const CapturingPageDraftContext: Context<PageDraftStore | null> =
  createContext<PageDraftStore | null>(null);
