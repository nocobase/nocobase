/* eslint-disable react-refresh/only-export-components -- the provider shares its controller with the hooks */
import { useApiClient, useRealtimeReadiness } from '@nocobase/app-client';
import {
  createContext,
  use,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useSyncExternalStore,
  type ReactElement,
  type ReactNode,
} from 'react';
import { CONVERSATIONS_TOPIC } from '../../shared/conversations.js';
import type { ChatController, StreamState } from './controller.js';

type Runtime = Pick<
  typeof import('./controller.js'),
  'ChatController' | 'createChatApi' | 'useSDKChat'
>;
let loaded: Runtime | undefined;
let pending: Promise<Runtime> | undefined;

/** Load the streaming SDK when a chat surface is opened. Keep failed downloads retryable. */
export function loadChatRuntime(): Promise<Runtime> {
  pending ??= import('./controller.js').then(
    (runtime) => (loaded = runtime),
    (error: unknown) => {
      pending = undefined;
      throw error;
    },
  );
  return pending;
}

function useChatRuntime(): Runtime {
  const { runtime } = useChatControllerScope();
  return runtime ?? loaded ?? use(loadChatRuntime());
}

type ControllerScope = {
  readonly runtime: Runtime | undefined;
  readonly current: () => ChatController | undefined;
  readonly get: (runtime: Runtime) => ChatController;
};
const ControllerContext = createContext<ControllerScope | null>(null);

export function ChatClientProvider({
  children,
  runtime,
}: {
  children?: ReactNode;
  runtime?: Runtime;
}): ReactElement {
  const host = useApiClient();
  const scope = useMemo(() => {
    let controller: ChatController | undefined;
    let mounted = false;
    return {
      runtime,
      current: () => controller,
      get: (runtime: Runtime) => {
        controller ??= new runtime.ChatController(runtime.createChatApi(host));
        return controller;
      },
      activate: () => {
        mounted = true;
        controller?.activate();
      },
      release: () => {
        mounted = false;
        controller?.invalidate();
        queueMicrotask(() => {
          if (!mounted) {
            controller?.dispose();
            controller = undefined;
          }
        });
      },
    };
  }, [host, runtime]);
  useLayoutEffect(() => {
    scope.activate();
    return scope.release;
  }, [scope]);
  return (
    <ControllerContext.Provider value={scope}>
      {children}
    </ControllerContext.Provider>
  );
}

export function useChatControllerScope(): ControllerScope {
  const scope = useContext(ControllerContext);
  if (!scope) throw new Error('ChatProvider is required.');
  return scope;
}

export function useChatController(): ChatController {
  const scope = useChatControllerScope();
  return scope.get(useChatRuntime());
}

export function useChatStream(id: string | null): StreamState | undefined {
  const controller = useChatController();
  const ready = useRealtimeReadiness([CONVERSATIONS_TOPIC]);
  const { useSDKChat } = useChatRuntime();
  useSDKChat({ chat: controller.chat(id ?? 'draft') });
  useSyncExternalStore(
    controller.subscribe,
    controller.snapshot,
    controller.snapshot,
  );
  useEffect(() => {
    if (ready && id) return controller.followStream(id);
  }, [controller, id, ready]);
  return id ? controller.state(id) : undefined;
}
export function useChatStreamState(id: string | null): StreamState | undefined {
  const controller = useChatController();
  const { useSDKChat } = useChatRuntime();
  useSDKChat({ chat: controller.chat(id ?? 'draft') });
  useSyncExternalStore(
    controller.subscribe,
    controller.snapshot,
    controller.snapshot,
  );
  return id ? controller.state(id) : undefined;
}
