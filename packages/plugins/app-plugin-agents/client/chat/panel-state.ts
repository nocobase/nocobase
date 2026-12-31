/**
 * The chat panel's state as plain data: whether it is open, at its usual width or covering the content, showing a
 * conversation or the history, and which conversation. It is kept in `sessionStorage` with the person it belongs to
 * (`owner`, the provider's `memoryKey`), so a reload in the same tab reopens the panel where it was for that person and
 * never for someone else; every access is guarded (private windows, full storage). A link opens the panel
 * with `?chat=<conversationId|new|history>` (and `chatMode=expanded`), which the panel applies and then removes.
 */
import type { ConversationMode } from '../../shared/conversations.js';

export type ChatPanelMode = 'docked' | 'expanded';
export type ChatPanelView = 'chat' | 'history';

export interface ChatPanelState {
  readonly open: boolean;
  readonly mode: ChatPanelMode;
  readonly view: ChatPanelView;
  /** Null: a new conversation, created on the server by its first message. */
  readonly conversationId: string | null;
  /** An explicit pick for this draft only. A fresh composer uses the person's shared agent preference. */
  readonly newAgentId: string | null;
  /** The kind of agent the person switched the panel to; null or left out: chosen from the agents (`resolveChatAgentMode`). */
  readonly agentMode?: ConversationMode | null;
  /**
   * The business scope of a conversation the panel opened through `openScopedChat`, and what it is about; it describes
   * the panel's conversation only while `conversationId` is still that conversation.
   */
  readonly scoped?: ChatScopedConversation | null;
}

/** A conversation opened in an online agent's business scope (`openScopedChat`). */
export interface ChatScopedConversation {
  readonly conversationId: string;
  /** The scope the conversation was created with, such as `approvals`. */
  readonly scope: string;
  /** What the conversation is about, such as an approval's id; null when the caller named nothing. */
  readonly subject: string | null;
}

export const CHAT_PANEL_STORAGE_KEY = 'nocobase:agents-chat-panel';
/** The query parameters of a link that opens the panel. */
export const CHAT_PARAM = 'chat';
export const CHAT_MODE_PARAM = 'chatMode';

export const INITIAL_PANEL_STATE: ChatPanelState = {
  open: false,
  mode: 'docked',
  view: 'chat',
  conversationId: null,
  newAgentId: null,
  agentMode: null,
  scoped: null,
};

/**
 * From this width the panel docks beside the content, which narrows to make room; below it, it floats over the
 * content's right side. At 1280px with the navigation open the content keeps about 720px, which every page lays out
 * in; floating there instead covered the pages' header actions and toolbars.
 */
export const CHAT_DOCK_QUERY = '(min-width: 1280px)';
/** Below this width the panel is a full-screen dialog opened from a floating button. */
export const CHAT_MOBILE_QUERY = '(max-width: 767px)';

/** The narrowest and widest the person may drag the docked panel to; it never takes more than half the window. */
export const CHAT_PANEL_MIN_WIDTH = 360;
export const CHAT_PANEL_MAX_WIDTH = 960;
/** The width the person dragged the panel to, kept across visits in `localStorage`. */
export const CHAT_PANEL_WIDTH_STORAGE_KEY = 'nocobase:agents-chat-panel-width';

export function clampPanelWidth(width: number): number {
  return Math.round(
    Math.min(CHAT_PANEL_MAX_WIDTH, Math.max(CHAT_PANEL_MIN_WIDTH, width)),
  );
}

function localStorageOf(storage?: Storage | null): Storage | null {
  if (storage) return storage;
  try {
    return typeof window === 'undefined' ? null : window.localStorage;
  } catch {
    return null;
  }
}

/** The width the person chose, or `fallback` (the application's `panel.width`) when they never dragged it. */
export function readPanelWidth(
  fallback: number,
  storage?: Storage | null,
): number {
  try {
    const value = Number(
      localStorageOf(storage)?.getItem(CHAT_PANEL_WIDTH_STORAGE_KEY),
    );
    return Number.isFinite(value) && value > 0
      ? clampPanelWidth(value)
      : fallback;
  } catch {
    return fallback;
  }
}

/** Remembers the dragged width; null forgets it, back to the application's width. */
export function writePanelWidth(
  width: number | null,
  storage?: Storage | null,
): void {
  try {
    const target = localStorageOf(storage);
    if (width === null) target?.removeItem(CHAT_PANEL_WIDTH_STORAGE_KEY);
    else
      target?.setItem(
        CHAT_PANEL_WIDTH_STORAGE_KEY,
        String(clampPanelWidth(width)),
      );
  } catch {
    // Not remembered; the width still holds for this visit.
  }
}

function storageOf(storage?: Storage | null): Storage | null {
  if (storage) return storage;
  try {
    return typeof window === 'undefined' ? null : window.sessionStorage;
  } catch {
    return null;
  }
}

function text(value: unknown): string | null {
  return typeof value === 'string' && value ? value : null;
}

function scopedOf(value: unknown): ChatScopedConversation | null {
  if (!value || typeof value !== 'object') return null;
  const record = value as Record<string, unknown>;
  const conversationId = text(record.conversationId);
  const scope = text(record.scope);
  return conversationId && scope
    ? { conversationId, scope, subject: text(record.subject) }
    : null;
}

/** The stored state when it belongs to `owner` (the provider's `memoryKey`); the initial state otherwise. */
export function readPanelState(
  storage?: Storage | null,
  owner: string | null = null,
): ChatPanelState {
  try {
    const raw = storageOf(storage)?.getItem(CHAT_PANEL_STORAGE_KEY);
    if (!raw) return INITIAL_PANEL_STATE;
    const value = JSON.parse(raw) as Partial<
      Record<keyof ChatPanelState | 'owner', unknown>
    > | null;
    if (!value || typeof value !== 'object') return INITIAL_PANEL_STATE;
    if ((text(value.owner) ?? null) !== owner) return INITIAL_PANEL_STATE;
    return {
      open: value.open === true,
      mode: value.mode === 'expanded' ? 'expanded' : 'docked',
      view: value.view === 'history' ? 'history' : 'chat',
      conversationId: text(value.conversationId),
      // Older panels also saved the previous conversation's pick here.
      newAgentId: null,
      agentMode:
        value.agentMode === 'online' || value.agentMode === 'runner'
          ? value.agentMode
          : null,
      scoped: scopedOf(value.scoped),
    };
  } catch {
    return INITIAL_PANEL_STATE;
  }
}

export function writePanelState(
  state: ChatPanelState,
  storage?: Storage | null,
  owner: string | null = null,
): void {
  try {
    storageOf(storage)?.setItem(
      CHAT_PANEL_STORAGE_KEY,
      JSON.stringify({
        ...state,
        newAgentId: undefined,
        owner: owner ?? undefined,
      }),
    );
  } catch {
    // Not remembered; the panel still works for this visit.
  }
}

/** Forgets the stored state, such as when its person signs out. */
export function clearPanelState(storage?: Storage | null): void {
  try {
    storageOf(storage)?.removeItem(CHAT_PANEL_STORAGE_KEY);
  } catch {
    // Storage may be unavailable.
  }
}

/** What a link asks for: `?chat=<id>`, `?chat=new`, `?chat=history`; null without `chat`. */
export function panelStateFromSearch(
  search: URLSearchParams,
  current: ChatPanelState,
): ChatPanelState | null {
  const value = search.get(CHAT_PARAM)?.trim();
  if (!value) return null;
  const mode: ChatPanelMode =
    search.get(CHAT_MODE_PARAM) === 'expanded' ? 'expanded' : current.mode;
  if (value === 'history')
    return { ...current, open: true, mode, view: 'history' };
  return {
    ...current,
    open: true,
    mode,
    view: 'chat',
    conversationId: value === 'new' ? null : value,
    newAgentId: null,
  };
}

/** The search string without the panel's own parameters, once they have been applied. */
export function withoutPanelParams(search: URLSearchParams): string {
  const next = new URLSearchParams(search);
  next.delete(CHAT_PARAM);
  next.delete(CHAT_MODE_PARAM);
  const value = next.toString();
  return value ? `?${value}` : '';
}

/** The search of a link that opens the panel on `target` (a conversation id, `new` or `history`). */
export function chatLinkSearch(target: string): string {
  return `?${new URLSearchParams({ [CHAT_PARAM]: target }).toString()}`;
}

/** `⌘` on Apple platforms, `Ctrl` elsewhere. */
export function modifierKeyLabel(): string {
  if (typeof navigator === 'undefined') return 'Ctrl';
  const platform =
    (navigator as { userAgentData?: { platform?: string } }).userAgentData
      ?.platform ?? navigator.platform;
  return /mac|iphone|ipad/iu.test(platform) ? '⌘' : 'Ctrl';
}

/** ⌘J on macOS, Ctrl+J elsewhere; never with Shift or Alt, never while composing text. */
export function isChatShortcut(event: KeyboardEvent): boolean {
  if (event.isComposing || event.shiftKey || event.altKey) return false;
  if (event.key.toLowerCase() !== 'j' && event.code !== 'KeyJ') return false;
  return event.metaKey !== event.ctrlKey;
}
