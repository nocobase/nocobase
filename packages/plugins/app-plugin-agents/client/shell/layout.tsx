/* eslint-disable react-refresh/only-export-components -- the layout extension's provider and aside are made together */
/**
 * What the plugin adds to the application's signed-in layout (`layoutExtensions`): a provider around it, holding the
 * panel's state for the signed-in person (`ChatProvider`, the AI form registry), and the panel beside the content. The
 * provider is small and always there, so the ✦ button, "Ask Agent" and the pages' context reach it; the panel itself is
 * a separate chunk (`client/panel/`), downloaded once the page is idle after sign-in, or earlier when the Agent button
 * is hovered or focused or the panel opens. Until it arrives, a placeholder of the same size stands in for it.
 */
import { useApiClient, useRealtimeReadiness } from '@nocobase/app-client';
import type { AppClientLayoutExtensionDefinition } from '@nocobase/app-client/plugins';
import { useAuthentication } from '@nocobase/app-plugin-authentication/client';
import { QueryClientProvider } from '@tanstack/react-query';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type PropsWithChildren,
  type ReactElement,
} from 'react';
import { useHref } from 'react-router';

import { PageDraftStoreContext, PageDraftStore } from '../chat/page-draft.js';
import { CONVERSATIONS_TOPIC } from '../../shared/conversations.js';
import { AIFormRegistryProvider } from '../chat/ai-form.js';
import { CHAT_DOCK_QUERY, clearPanelState } from '../chat/panel-state.js';
import { useChatPages } from '../chat/chat-pages.js';
import { ChatProvider, useChatPanel } from '../chat/provider.js';
import { clearUnsentMessages } from '../chat/unsent-messages.js';
import { agentsQueryClient } from '../query.js';
import { AgentsOptionsContext, type ResolvedAgentsOptions } from './options.js';
import { ChatPanelPlaceholder } from './panel-placeholder.js';
import {
  ChatPanelPreloadContext,
  chatPanelPreloader,
  loadChatPanel,
  loadedChatPanel,
  useChatPanelPreload,
} from './panel-preload.js';

/** `requestIdleCallback`, or a short timer where the browser has none (Safari). */
function whenIdle(callback: () => void): () => void {
  if (typeof window.requestIdleCallback === 'function') {
    const handle = window.requestIdleCallback(callback, { timeout: 5_000 });
    return () => window.cancelIdleCallback(handle);
  }
  const handle = window.setTimeout(callback, 1_000);
  return () => window.clearTimeout(handle);
}

/** How long no request of the page may finish before the panel's preload starts, and the longest wait for that. */
const QUIET_MS = 1_000;
const QUIET_LIMIT_MS = 10_000;

/**
 * `callback` once the page's own requests have settled (none finished for `QUIET_MS`, or `QUIET_LIMIT_MS` at most)
 * and the browser is idle, so the preload does not take bandwidth from what the page is still loading.
 */
function whenPageSettles(callback: () => void): () => void {
  let cancelIdle = (): void => {};
  let quiet: number | undefined;
  let observer: PerformanceObserver | null = null;
  const settle = (): void => {
    observer?.disconnect();
    window.clearTimeout(quiet);
    window.clearTimeout(limit);
    cancelIdle = whenIdle(callback);
  };
  const wait = (): void => {
    window.clearTimeout(quiet);
    quiet = window.setTimeout(settle, QUIET_MS);
  };
  const limit = window.setTimeout(settle, QUIET_LIMIT_MS);
  try {
    observer = new PerformanceObserver(wait);
    observer.observe({ type: 'resource' });
  } catch {
    // Without resource timing, the quiet period starts at the load event.
  }
  wait();
  return () => {
    observer?.disconnect();
    window.clearTimeout(quiet);
    window.clearTimeout(limit);
    cancelIdle();
  };
}

/**
 * Loads the panel ahead of its first opening: once the page has loaded and settled and the browser is idle, then the conversation
 * list once the realtime topic is subscribed. Children reach `preload` through `useChatPanelPreload()`.
 */
function PanelPreload({ children }: PropsWithChildren): ReactElement {
  const api = useApiClient();
  const { available } = useChatPanel();
  const subscribed = useRealtimeReadiness([CONVERSATIONS_TOPIC]);
  // One per sign-in: IdentityChat mounts anew for each person.
  const preloader = useMemo(() => chatPanelPreloader(api), [api]);
  const preload = useCallback(() => {
    if (available) preloader(subscribed);
  }, [preloader, available, subscribed]);
  const [idle, setIdle] = useState(false);
  useEffect(() => {
    if (!available) return undefined;
    // A person who asked the browser to save data downloads the panel when they reach for it.
    if (
      (navigator as { connection?: { saveData?: boolean } }).connection
        ?.saveData
    )
      return undefined;
    let cancel = (): void => {};
    const schedule = (): void => {
      cancel = whenPageSettles(() => setIdle(true));
    };
    if (document.readyState === 'complete') schedule();
    else window.addEventListener('load', schedule, { once: true });
    return () => {
      window.removeEventListener('load', schedule);
      cancel();
    };
  }, [available]);
  // Again once the topic is subscribed, for the conversation list; what is already fresh is not fetched again.
  useEffect(() => {
    if (idle) preload();
  }, [idle, preload]);
  return (
    <ChatPanelPreloadContext.Provider value={preload}>
      {children}
    </ChatPanelPreloadContext.Provider>
  );
}

/** The panel state belongs to one person: a sign-out or a change of person starts from nothing. */
function IdentityChat({
  userId,
  options,
  children,
}: PropsWithChildren<{
  readonly userId: string;
  readonly options: ResolvedAgentsOptions;
}>): ReactElement | null {
  // oxlint-disable-next-line react/hook-use-state -- Keep the initial value for this mount.
  const [pageDrafts] = useState(() => new PageDraftStore());
  const { detail } = useChatPages(options.chatPath);
  const [ready, setReady] = useState(false);
  useLayoutEffect(() => {
    // The cache is not per person; the stored panel state is (`readPanelState` checks its owner), so a reload
    // reopens the panel where this person left it.
    agentsQueryClient().clear();
    let active = true;
    // Let the previous person's controller clean up before the next one mounts.
    queueMicrotask(() => {
      if (active) setReady(true);
    });
    return () => {
      active = false;
      // Signed out or another person signed in: nothing of this person's panel or data stays behind.
      clearPanelState();
      agentsQueryClient().clear();
    };
  }, []);
  if (!ready) return null;
  return (
    <AIFormRegistryProvider>
      <ChatProvider
        memoryScope={userId}
        conversationPath={
          // Without a conversation page, links to one would land on the application's fallback.
          detail
            ? (id) => `${options.chatPath}/${encodeURIComponent(id)}`
            : undefined
        }
      >
        {options.panel && options.panel.defaultOpen ? <OpenOnce /> : null}
        <PageDraftStoreContext.Provider value={pageDrafts}>
          {options.panel ? <PanelPreload>{children}</PanelPreload> : children}
        </PageDraftStoreContext.Provider>
      </ChatProvider>
    </AIFormRegistryProvider>
  );
}

/** `panel.defaultOpen`: opens the panel once per sign-in on a screen wide enough to dock it. */
function OpenOnce(): null {
  const { openChat, open } = useChatPanel();
  const doneRef = useRef(false);
  useEffect(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    if (!open && window.matchMedia?.(CHAT_DOCK_QUERY).matches) openChat();
  }, [open, openChat]);
  return null;
}

/**
 * The panel's code, or the placeholder until it arrives. Not `lazy()`: React holds back a suspended tree's content
 * for up to 300 ms after its fallback appeared, which delayed every first opening although the code had arrived.
 */
function LoadedPanel({ width }: { readonly width: number }): ReactElement {
  // oxlint-disable-next-line react/hook-use-state -- the state holds a component, rendered by its name.
  const [Panel, setPanel] = useState(loadedChatPanel);
  const [error, setError] = useState<Error | null>(null);
  useEffect(() => {
    if (Panel) return undefined;
    let active = true;
    loadChatPanel().then(
      (loaded) => {
        if (active) setPanel(() => loaded);
      },
      (reason: unknown) => {
        if (active)
          setError(
            reason instanceof Error ? reason : new Error(String(reason)),
          );
      },
    );
    return () => {
      active = false;
    };
  }, [Panel]);
  // As `lazy()` did: the application's error boundary shows a failed download.
  if (error) throw error;
  if (!Panel) return <ChatPanelPlaceholder width={width} />;
  return <Panel width={width} />;
}

/** The panel, once it has been opened; it stays mounted while closed so its conversation keeps its place. */
function PanelAside({
  options,
}: {
  readonly options: ResolvedAgentsOptions;
}): ReactElement | null {
  const { available, open } = useChatPanel();
  const preload = useChatPanelPreload();
  const [opened, setOpened] = useState(false);
  if (open && !opened) setOpened(true);
  // Opening (a click, ⌘J / Ctrl+J, a `?chat=` link) starts the data with the code, not once the code has run.
  useEffect(() => {
    if (open) preload();
  }, [open, preload]);
  if (!available || !options.panel || !(open || opened)) return null;
  return (
    <QueryClientProvider client={agentsQueryClient()}>
      <LoadedPanel width={options.panel.width} />
    </QueryClientProvider>
  );
}

/** The layout extension for `options`: the provider always, the aside unless the panel is turned off. */
export function agentsLayoutExtension(
  options: ResolvedAgentsOptions,
): AppClientLayoutExtensionDefinition {
  function AgentsLayoutProvider({ children }: PropsWithChildren): ReactElement {
    const { session, isPending } = useAuthentication();
    const userId = isPending ? null : (session?.user.id ?? null);
    const base = useHref('/');
    // Signing out leaves the signed-in layout. Not in IdentityChat, which also unmounts while the session is read
    // again; a different person signing in without leaving is covered by the owner the messages are kept with.
    useLayoutEffect(() => () => clearUnsentMessages(base), [base]);
    return (
      <AgentsOptionsContext.Provider value={options}>
        {userId ? (
          <IdentityChat key={userId} userId={userId} options={options}>
            {children}
          </IdentityChat>
        ) : (
          children
        )}
      </AgentsOptionsContext.Provider>
    );
  }
  function AgentsPanelAside(): ReactElement | null {
    return <PanelAside options={options} />;
  }
  return {
    name: 'agents',
    provider: AgentsLayoutProvider,
    ...(options.panel ? { aside: AgentsPanelAside } : {}),
  };
}
