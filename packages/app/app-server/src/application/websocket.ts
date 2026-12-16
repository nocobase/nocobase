import type { AppWebSocketHandler } from '@nocobase/app-websocket';
import {
  createServiceToken,
  type ServiceContainer,
  type ServiceToken,
} from '@nocobase/service-provider';
import {
  createRealtimeWebSocketHandler,
  REALTIME_WEBSOCKET_PATH,
} from '../realtime/websocket.js';

export interface AppWebSocketRegistry {
  /**
   * Register an exact, application-relative pathname from a service provider during startup.
   * The handler authenticates the request before accepting the upgrade. Clients without an Origin
   * must send their credentials in the Authorization header.
   */
  register(pathname: string, handler: AppWebSocketHandler): void;
}

/** Available when the application uses its default WebSocket handler. */
export const webSocketRegistryToken: ServiceToken<AppWebSocketRegistry> =
  createServiceToken<AppWebSocketRegistry>(
    '@nocobase/app-server/websocket-registry',
  );

export function createDefaultWebSocketHandler(
  container: ServiceContainer,
): AppWebSocketHandler {
  const handlers = new Map<string, AppWebSocketHandler>();
  container.instance(webSocketRegistryToken, {
    register(pathname, handler) {
      if (
        !pathname.startsWith('/') ||
        URL.parse(pathname, 'http://localhost')?.pathname !== pathname
      ) {
        throw new Error(`Invalid WebSocket pathname "${pathname}".`);
      }
      if (pathname === REALTIME_WEBSOCKET_PATH || handlers.has(pathname)) {
        throw new Error(
          `WebSocket pathname "${pathname}" is already registered.`,
        );
      }
      handlers.set(pathname, handler);
    },
  });

  const realtime = createRealtimeWebSocketHandler(container);
  return (request, env) => {
    const url = new URL(request.url);
    const handler = handlers.get(url.pathname);
    if (!handler) return realtime(request, env);

    const origin = request.headers.get('origin');
    if (origin !== null && origin !== url.origin) {
      return Response.json(
        { error: 'WebSocket origin is not allowed.' },
        { status: 403 },
      );
    }
    if (origin === null && !request.headers.get('authorization')?.trim()) {
      return Response.json(
        { error: 'WebSocket authorization is required without an Origin.' },
        { status: 401 },
      );
    }
    return handler(request, env);
  };
}
