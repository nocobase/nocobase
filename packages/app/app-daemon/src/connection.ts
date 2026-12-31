import WebSocket from 'ws';
import { detectInstallation } from '@nocobase/app-cli-client/install';
import metadata from '../package.json' with { type: 'json' };
import path from 'node:path';
import {
  connectPath,
  daemonMessageLimit,
  mainMessageSchema,
  resourceReportHeader,
  updateReportHeader,
  storageReportHeader,
  recycleHeader,
  type NodeIdentity,
  type DaemonMessage,
} from '@nocobase/app-daemon-protocol';
import type { AppDaemon } from './daemon.js';
import { apiPath, type Settings } from './config.js';
import { sampleInstanceStorage, sampleNodeResources } from './resources.js';

export function connectMain(
  daemon: AppDaemon,
  settings: Settings,
  identity: NodeIdentity,
): () => void {
  const url = new URL(apiPath(settings, connectPath).slice(1), settings.main);
  const secure = url.protocol === 'https:';
  url.protocol = secure ? 'wss:' : 'ws:';
  const version =
    detectInstallation(path.resolve(import.meta.dirname, '..'))?.version ??
    metadata.version;
  let stopped = false;
  let connection: WebSocket | undefined;
  let retry: NodeJS.Timeout | undefined;
  let delay = 1000;
  function connect(): void {
    const socket = new WebSocket(url, {
      headers: {
        'User-Agent': `nocobase-daemon/${version}`,
        [resourceReportHeader]: '1',
        [updateReportHeader]: '1',
        [storageReportHeader]: '1',
        [recycleHeader]: '1',
        Authorization: `Bearer ${identity.credential}`,
      },
      ...(secure ? { rejectUnauthorized: !settings.allowUntrusted } : {}),
      handshakeTimeout: 10_000,
      maxPayload: daemonMessageLimit,
      perMessageDeflate: false,
    });
    connection = socket;
    let welcomed = false;
    let resourceTimer: NodeJS.Timeout | undefined;
    let storageTimer: NodeJS.Timeout | undefined;
    const controller = new AbortController();
    let scanning = false;
    const reportStorage = async (): Promise<void> => {
      if (scanning || socket.readyState !== WebSocket.OPEN) return;
      scanning = true;
      try {
        const reading = await sampleInstanceStorage(
          settings.directory,
          controller.signal,
        );
        const frame = JSON.stringify({
          type: 'storage',
          reading,
        } satisfies DaemonMessage);
        if (
          socket.readyState === WebSocket.OPEN &&
          Buffer.byteLength(frame) <= daemonMessageLimit
        )
          socket.send(frame);
      } finally {
        scanning = false;
      }
    };
    let sampling = false;
    const reportResources = async (): Promise<void> => {
      if (sampling || socket.readyState !== WebSocket.OPEN) return;
      sampling = true;
      try {
        const reading = await sampleNodeResources(settings.directory);
        send({ type: 'resources', reading });
      } finally {
        sampling = false;
      }
    };
    let revision = 0;
    let lastContact = Date.now();
    let reportedPort: number | null | undefined;
    const send = (message: DaemonMessage): void => {
      if (socket.readyState === WebSocket.OPEN)
        socket.send(JSON.stringify(message));
    };
    const reportHealth = () => {
      if (Date.now() - lastContact > 45_000) return socket.terminate();
      if (!welcomed) return;
      const { port, ...health } = daemon.status();
      if (port !== reportedPort) {
        reportedPort = port;
        send({
          type: 'report',
          revision: ++revision,
          ...health,
          config: { ...settings.report, port },
        });
      } else send({ type: 'heartbeat', ...health });
    };
    const heartbeat = setInterval(reportHealth, 10_000);
    heartbeat.unref();
    const unsubscribe = daemon.onReady(reportHealth);
    socket.on('ping', () => {
      lastContact = Date.now();
    });
    socket.on('open', () => send(daemon.hello()));
    socket.on('message', (data, binary) => {
      lastContact = Date.now();
      void (async () => {
        if (binary || !Buffer.isBuffer(data))
          throw new Error('DAEMON_INVALID_MESSAGE');
        const message = mainMessageSchema.parse(
          JSON.parse(data.toString('utf8')),
        );
        if (welcomed === (message.type === 'welcome'))
          throw new Error('DAEMON_INVALID_MESSAGE');
        if (message.type === 'welcome') {
          // The first report must precede any commands accepted from Main.
          await daemon.handle(message, (reply) => {
            if (reply.type === 'report') {
              reportedPort = reply.config.port;
              revision = reply.revision;
              welcomed = true;
              delay = 1000;
            }
            send(reply);
          });
          void daemon.updates
            .welcome((value) => {
              if (message.updateReports) send({ type: 'update', ...value });
            }, controller.signal)
            .catch(() => console.warn('Daemon update check failed.'));
          if (message.resourceReports && socket.readyState === WebSocket.OPEN) {
            const report = () => void reportResources().catch(() => undefined);
            report();
            resourceTimer = setInterval(report, 60_000);
            resourceTimer.unref();
          }
          if (message.storageReports && socket.readyState === WebSocket.OPEN) {
            const report = () => void reportStorage().catch(() => undefined);
            report();
            storageTimer = setInterval(report, 5 * 60_000);
            storageTimer.unref();
          }
        } else
          await daemon.handle(
            message,
            send,
            () =>
              !stopped &&
              connection === socket &&
              socket.readyState === WebSocket.OPEN,
          );
        if (
          message.type === 'command' &&
          message.command.method === 'recycleHost'
        )
          reportHealth();
      })().catch(() => socket.close(1008, 'DAEMON_INVALID_MESSAGE'));
    });
    socket.on('error', () => {
      if (!stopped && !welcomed)
        console.warn('Could not connect to Main. Retrying.');
    });
    socket.on('close', (_code, reason) => {
      unsubscribe();
      clearInterval(heartbeat);
      clearInterval(resourceTimer);
      clearInterval(storageTimer);
      controller.abort();
      if (stopped) return;
      if (reason.toString() === 'DAEMON_PROTOCOL_MISMATCH')
        console.warn(
          'Main requires a different Daemon protocol version. Run nocobase-daemon update --check.',
        );
      retry = setTimeout(connect, delay);
      delay = Math.min(delay * 2, 30_000);
    });
  }
  connect();
  return () => {
    stopped = true;
    clearTimeout(retry);
    connection?.terminate();
  };
}
