/* eslint-disable react-refresh/only-export-components -- the provider and its hook are intentionally colocated */
/**
 * Holds one `ChatController` for the signed-in person. Every page of an application renders `ChatClientProvider`, but
 * the controller brings the AI SDK, so this module imports only its type: the first surface that shows or sends
 * messages creates it (`useChatController`), and until then realtime announcements only refresh the cached queries.
 */
import { useApiClient } from '@nocobase/app-client';
import {
  createContext,
  useContext,
  useLayoutEffect,
  useMemo,
  useRef,
  type ReactElement,
  type ReactNode,
} from 'react';

import { agentsKeys } from '../api/keys.js';
import { agentsQueryClient } from '../query.js';
import { ChatApi } from './api.js';
import type { ChatController } from './controller.js';
import { ChatQueries } from './queries.js';
import { unsentMessages, type UnsentMessages } from './unsent-messages.js';

export class ChatControllerHost {
  /** Null until a surface opens a chat. */
  controller: ChatController | null = null;
  readonly queries: ChatQueries = new ChatQueries();
  private active = true;
  constructor(
    readonly api: ChatApi,
    /** Where messages the server refused are kept across a reload; without it they last as long as the controller. */
    private readonly unsent?: UnsentMessages,
  ) {}
  open(
    create: (
      api: ChatApi,
      queries: ChatQueries,
      unsent?: UnsentMessages,
    ) => ChatController,
  ): ChatController {
    return (this.controller ??= create(this.api, this.queries, this.unsent));
  }
  activate(): void {
    this.active = true;
    // Forgets what another person left in the tab, even when this one never opens a chat.
    this.unsent?.read();
    this.controller?.activate();
  }
  invalidate(): void {
    if (!this.active) return;
    this.active = false;
    if (this.controller) this.controller.invalidate();
    else {
      this.queries.stop();
      // As the controller does: every snapshot belongs to the person who is leaving.
      agentsQueryClient().removeQueries({ queryKey: agentsKeys.all });
    }
  }
  dispose(): void {
    this.controller?.dispose();
  }
}

const HostContext = createContext<ChatControllerHost | null>(null);

export function ChatClientProvider({
  children,
  hostRef,
  unsentBase,
  unsentOwner,
}: {
  children?: ReactNode;
  /** Receives the host, for `ChatProvider`, which renders this provider inside itself. */
  hostRef?: { current: ChatControllerHost | null };
  /** The application's base path and the signed-in person: whose refused messages a reload keeps; none without both. */
  unsentBase?: string;
  unsentOwner?: string;
}): ReactElement {
  const api = useApiClient();
  const host = useMemo(
    () =>
      new ChatControllerHost(
        new ChatApi(api),
        unsentBase && unsentOwner
          ? unsentMessages(unsentBase, unsentOwner)
          : undefined,
      ),
    [api, unsentBase, unsentOwner],
  );
  useLayoutEffect(() => {
    if (!hostRef) return undefined;
    hostRef.current = host;
    return () => {
      if (hostRef.current === host) hostRef.current = null;
    };
  }, [hostRef, host]);
  const lifetimesRef = useRef(new Map<ChatControllerHost, number>());
  useLayoutEffect(() => {
    host.activate();
    const lifetimes = lifetimesRef.current;
    lifetimes.set(host, (lifetimes.get(host) ?? 0) + 1);
    return () => {
      host.invalidate();
      lifetimes.set(host, (lifetimes.get(host) ?? 1) - 1);
      queueMicrotask(() => {
        if (lifetimes.get(host) === 0) {
          host.dispose();
          lifetimes.delete(host);
        }
      });
    };
  }, [host]);
  return <HostContext.Provider value={host}>{children}</HostContext.Provider>;
}

export function useChatControllerHost(): ChatControllerHost {
  const host = useContext(HostContext);
  if (!host) throw new Error('ChatProvider is required.');
  return host;
}
