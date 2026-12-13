import { Agent, request } from 'node:https';
import type { Dispatcher } from 'undici';
import webPush from 'web-push';
import { parsePushProxy, type PushConfig } from './config.js';
import type { PushDeliveryOptions } from './service.js';
import { vapidKeys } from './keys.js';
import {
  PushTransportError,
  validateEndpoint,
  type Subscriptions,
} from './subscriptions.js';

/** Where the transport reports why a push could not be submitted; never given credentials or payloads. */
export interface PushTransportLogger {
  warn(details: object, message: string): void;
}

export interface PushTransport {
  send(
    subscription: ReturnType<Subscriptions['open']>,
    payload: object,
    config: PushConfig,
    signal: AbortSignal,
    options?: PushDeliveryOptions,
  ): Promise<number>;
  /** Closes the pooled connections; the next send opens new ones. */
  close(): Promise<void>;
}

/**
 * Failures that happen before the request reaches the push service: name resolution, refused or unreachable
 * connections, connect timeouts, TLS verification and proxy tunnels. Nothing was submitted, so a retry cannot
 * duplicate the notification.
 */
const NOT_SENT = new Set([
  'ECONNREFUSED',
  'ENOTFOUND',
  'EAI_AGAIN',
  'ENETUNREACH',
  'EHOSTUNREACH',
  'ENETDOWN',
  'EHOSTDOWN',
  'UND_ERR_CONNECT_TIMEOUT',
  'UND_ERR_PRX_TLS',
  'UND_ERR_PRX_CONN',
  'ERR_TLS_CERT_ALTNAME_INVALID',
  'CERT_HAS_EXPIRED',
  'CERT_NOT_YET_VALID',
  'DEPTH_ZERO_SELF_SIGNED_CERT',
  'SELF_SIGNED_CERT_IN_CHAIN',
  'UNABLE_TO_GET_ISSUER_CERT_LOCALLY',
  'UNABLE_TO_VERIFY_LEAF_SIGNATURE',
  'ERR_SOCKS_PROXY_CONNECTION_FAILED',
]);

/** The first error code in the cause chain, without reading messages that may carry proxy credentials. */
function errorCode(error: unknown): string | undefined {
  for (let current = error, depth = 0; current && depth < 5; depth++) {
    const code = (current as { code?: unknown }).code;
    if (typeof code === 'string' && code !== 'UND_ERR_ABORTED') return code;
    // Undici reports a refused CONNECT tunnel as an aborted request, which a cancelled send also is.
    if (
      code === 'UND_ERR_ABORTED' &&
      /HTTP Tunneling/u.test(String((current as Error).message))
    )
      return 'PROXY_TUNNEL_REFUSED';
    current = (current as { cause?: unknown }).cause;
  }
  return undefined;
}

export function createPushTransport(
  logger?: PushTransportLogger,
): PushTransport {
  // Keep-alive reuses the TLS session to each push service instead of a handshake per push.
  let agent: Agent | undefined;
  let proxied: { href: string; dispatcher: Dispatcher } | undefined;

  function failure(error: unknown, proxy: URL | undefined): PushTransportError {
    const code = errorCode(error);
    const sent = !(
      code &&
      (NOT_SENT.has(code) || code === 'PROXY_TUNNEL_REFUSED')
    );
    logger?.warn(
      {
        event: 'web_push.transport_failed',
        code,
        proxy: proxy ? `${proxy.protocol}//${proxy.host}` : undefined,
        submitted: sent ? 'unknown' : 'no',
      },
      'Web Push could not reach the push service.',
    );
    return new PushTransportError(
      proxy ? 'Web Push proxy transport failed.' : 'Web Push transport failed.',
      sent,
    );
  }

  async function dispatcher(proxy: URL): Promise<Dispatcher> {
    if (proxied?.href === proxy.href) return proxied.dispatcher;
    const { ProxyAgent, Socks5ProxyAgent } = await import('undici');
    // A changed proxy setting replaces the pool rather than adding another.
    if (proxied?.href === proxy.href) return proxied.dispatcher;
    const previous = proxied;
    proxied = {
      href: proxy.href,
      // The SOCKS5 agent decodes URL credentials itself. ProxyAgent would forward them as encoded overrides.
      dispatcher:
        proxy.protocol === 'socks5:'
          ? new Socks5ProxyAgent(proxy)
          : new ProxyAgent({ uri: proxy.href, connectTimeout: 5_000 }),
    };
    void previous?.dispatcher.close().catch(() => undefined);
    return proxied.dispatcher;
  }

  return {
    /** No redirects, no response bodies, and the queue's abort/deadline applies to the actual socket. */
    async send(subscription, payload, config, signal, options) {
      const endpoint = validateEndpoint(subscription.endpoint);
      const details = webPush.generateRequestDetails(
        subscription,
        JSON.stringify(payload),
        {
          contentEncoding: 'aes128gcm',
          TTL: options?.ttl ?? 300,
          urgency: options?.urgency ?? 'normal',
          vapidDetails: {
            subject: config.contact,
            ...vapidKeys(config.privateKey!),
          },
        },
      );
      if (config.proxyUrl) {
        signal.throwIfAborted();
        const proxy = parsePushProxy(config.proxyUrl);
        const { request: proxyRequest } = await import('undici');
        try {
          const response = await proxyRequest(endpoint, {
            dispatcher: await dispatcher(proxy),
            method: 'POST',
            headers: details.headers,
            body: details.body,
            signal,
          });
          // Discard the small status body so the pooled connection can be reused.
          await response.body.dump({ limit: 16_384 }).catch(() => undefined);
          return response.statusCode;
        } catch (error) {
          throw failure(error, proxy);
        }
      }
      agent ??= new Agent({ keepAlive: true, maxSockets: 64 });
      return new Promise((resolve, reject) => {
        const req = request(
          endpoint,
          { method: 'POST', headers: details.headers, signal, agent },
          (response) => {
            const status = response.statusCode ?? 500;
            // Read and drop the body so the kept-alive socket returns to the pool.
            response.on('error', () => undefined).resume();
            resolve(status);
          },
        );
        req.on('error', (error) => reject(failure(error, undefined)));
        req.end(details.body);
      });
    },
    async close() {
      agent?.destroy();
      agent = undefined;
      const current = proxied;
      proxied = undefined;
      await current?.dispatcher.close().catch(() => undefined);
    },
  };
}

let shared: PushTransport | undefined;

/** Sends one push through a process-wide pooled transport, for callers outside the plugin's own service. */
export function sendPush(
  subscription: ReturnType<Subscriptions['open']>,
  payload: object,
  config: PushConfig,
  signal: AbortSignal,
  options?: PushDeliveryOptions,
): Promise<number> {
  shared ??= createPushTransport();
  return shared.send(subscription, payload, config, signal, options);
}
