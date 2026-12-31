import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import {
  daemonMessageLimit,
  daemonMessageSchema,
  mainMessageSchema,
  supportsProtocolVersion,
  type Command,
  type Query,
  type DaemonMessage,
  type MainMessage,
  type Outcome,
} from './index.js';

export interface DaemonSocket {
  on(
    event: 'message',
    listener: (data: unknown, binary: boolean) => void,
  ): void;
  on(event: 'close' | 'error', listener: () => void): void;
  send(text: string): void;
  ping(): void;
  terminate(): void;
}

type Progress = Extract<DaemonMessage, { type: 'progress' }>['entry'];
type Request = { command: Command } | { query: Query };
interface Pending {
  resolve: (value: Outcome) => void;
  reject: (error: Error) => void;
  progress?: (entry: Progress) => void;
  timer: NodeJS.Timeout;
  describe: boolean;
}

export interface SessionOptions {
  nodeId: string;
  serverId: string;
  timeoutMs?: number;
  reports?: Pick<
    Extract<MainMessage, { type: 'welcome' }>,
    'resourceReports' | 'storageReports' | 'updateReports'
  >;
  onMessage?: (message: DaemonMessage) => void;
  onClose?: (reason: string) => void;
}

/** Attach one session per authenticated upgrade. Identity comes from the caller, never from the wire. */
export class DaemonSession {
  private state: 'hello' | 'report' | 'ready' | 'closed' = 'hello';
  private readonly pending = new Map<string, Pending>();
  private features = new Set<string>();
  private lastSeen = Date.now();
  private readonly heartbeat: NodeJS.Timeout;
  private readonly socket: DaemonSocket;
  private readonly options: SessionOptions;

  constructor(socket: DaemonSocket, options: SessionOptions) {
    this.socket = socket;
    this.options = options;
    this.heartbeat = setInterval(() => {
      if (Date.now() - this.lastSeen >= 45000)
        return this.close('DAEMON_HEARTBEAT_TIMEOUT');
      try {
        socket.ping();
      } catch {
        this.close();
      }
    }, 10000);
    this.heartbeat.unref();
    socket.on('close', () => this.close());
    socket.on('error', () => this.close());
    socket.on('message', (data, binary) => {
      if (this.state === 'closed') return;
      try {
        if (
          binary ||
          !Buffer.isBuffer(data) ||
          data.length > daemonMessageLimit
        )
          return this.close('DAEMON_INVALID_MESSAGE');
        this.receive(
          daemonMessageSchema.parse(JSON.parse(data.toString('utf8'))),
        );
      } catch {
        this.close('DAEMON_INVALID_MESSAGE');
      }
    });
  }

  private send(message: MainMessage): void {
    const frame = JSON.stringify(mainMessageSchema.parse(message));
    if (Buffer.byteLength(frame) > daemonMessageLimit)
      throw new Error('DAEMON_INVALID_MESSAGE');
    this.socket.send(frame);
  }

  private receive(message: DaemonMessage): void {
    if (this.state === 'hello') {
      const { nodeId, serverId, reports } = this.options;
      if (
        message.type !== 'hello' ||
        message.serverId !== serverId ||
        !supportsProtocolVersion(message.protocolVersion, nodeId)
      )
        return this.close('DAEMON_PROTOCOL_MISMATCH');
      this.state = 'report';
      this.send({
        ...reports,
        type: 'welcome',
        protocolVersion: message.protocolVersion,
        nodeId,
      });
      return;
    }
    if (
      message.type === 'hello' ||
      (this.state === 'report' && message.type !== 'report')
    )
      return this.close('DAEMON_INVALID_MESSAGE');
    if (message.type === 'report' || message.type === 'heartbeat') {
      this.state = 'ready';
      this.lastSeen = Date.now();
    }
    if (message.type === 'response' || message.type === 'progress') {
      const request = this.pending.get(message.requestId);
      if (!request) return;
      if (message.type === 'progress') return request.progress?.(message.entry);
      clearTimeout(request.timer);
      this.pending.delete(message.requestId);
      if (request.describe) {
        const parsed = z
          .object({ daemonFeatures: z.array(z.string()) })
          .safeParse(message.outcome.ok && message.outcome.value);
        this.features = new Set(parsed.data?.daemonFeatures);
      }
      request.resolve(message.outcome);
      return;
    }
    this.options.onMessage?.(message);
  }

  async request(
    input: Request,
    progress?: (entry: Progress) => void,
  ): Promise<Outcome> {
    if (this.state !== 'ready') throw new Error('DAEMON_DISCONNECTED');
    if ('command' in input) {
      const method = input.command.method;
      if (
        (method === 'startDeployment' ||
          method === 'stopDeployment' ||
          method === 'restartApp') &&
        !this.features.has(method)
      )
        throw new Error('DAEMON_FEATURE_UNAVAILABLE');
    }
    const requestId = randomUUID();
    return new Promise<Outcome>((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(requestId);
        reject(new Error('DAEMON_REQUEST_TIMEOUT'));
      }, this.options.timeoutMs ?? 30000);
      this.pending.set(requestId, {
        resolve,
        reject,
        timer,
        progress,
        describe: 'query' in input && input.query.method === 'describeHost',
      });
      try {
        this.send(
          'command' in input
            ? { type: 'command', requestId, command: input.command }
            : { type: 'query', requestId, query: input.query },
        );
      } catch (error) {
        clearTimeout(timer);
        this.pending.delete(requestId);
        reject(
          error instanceof Error ? error : new Error('DAEMON_DISCONNECTED'),
        );
      }
    });
  }

  acknowledge(operationId: string): void {
    if (this.state !== 'ready') throw new Error('DAEMON_DISCONNECTED');
    this.send({ type: 'ack', operationId });
  }

  close(reason = 'DAEMON_DISCONNECTED'): void {
    if (this.state === 'closed') return;
    this.state = 'closed';
    clearInterval(this.heartbeat);
    for (const request of this.pending.values()) {
      clearTimeout(request.timer);
      request.reject(new Error(reason));
    }
    this.pending.clear();
    this.socket.terminate();
    this.options.onClose?.(reason);
  }
}
