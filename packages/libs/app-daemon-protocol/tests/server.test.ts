import { randomUUID } from 'node:crypto';
import { EventEmitter } from 'node:events';
import { test, expect, vi, afterEach } from 'vitest';
import { DaemonSession } from '../src/server.js';
import { mainMessageSchema, type MainMessage } from '../src/index.js';

class Socket extends EventEmitter {
  frames: MainMessage[] = [];
  send(text: string) {
    this.frames.push(mainMessageSchema.parse(JSON.parse(text)));
  }
  ping = vi.fn();
  close = vi.fn();
  terminate = vi.fn();
  receive(data: unknown) {
    this.emit('message', Buffer.from(JSON.stringify(data)), false);
  }
  id() {
    const frame = this.frames.at(-1);
    if (!frame || !('requestId' in frame)) throw new Error('Missing request');
    return frame.requestId;
  }
}
const nodeId = randomUUID();
const serverId = randomUUID();
const query = { method: 'describeHost' } as const;
const command = {
  method: 'stopDeployment',
  input: {
    appId: 'example',
    scope: { id: 'dpl.' + nodeId, backend: 'in-process' },
  },
} as const;
function connect(version = 3, node: string = nodeId, onMessage?: () => void) {
  const socket = new Socket();
  const session = new DaemonSession(socket, {
    nodeId: node,
    serverId,
    onMessage,
  });
  socket.receive({ type: 'hello', protocolVersion: version, serverId });
  socket.receive({
    type: 'report',
    revision: 1,
    hostReady: true,
    config: {
      name: 'Remote',
      host: 'localhost',
      port: 1234,
      internalAddress: null,
      publicAddress: null,
    },
  });
  return { socket, session };
}
afterEach(() => {
  vi.useRealTimers();
});
test.each([2, 3])(
  'negotiates protocol %i and gates commands per feature',
  async (version) => {
    const { socket, session } = connect(version);
    expect(socket.frames[0]).toEqual({
      type: 'welcome',
      nodeId,
      protocolVersion: version,
    });
    await expect(session.request({ command })).rejects.toThrow(
      'DAEMON_FEATURE_UNAVAILABLE',
    );
    const description = session.request({ query });
    socket.receive({
      type: 'response',
      requestId: socket.id(),
      outcome: { ok: true, value: { daemonFeatures: ['stopDeployment'] } },
    });
    await description;
    await expect(
      session.request({ command: { ...command, method: 'restartApp' } }),
    ).rejects.toThrow('DAEMON_FEATURE_UNAVAILABLE');
    const progress = vi.fn();
    const first = session.request({ command }, progress);
    const requestId = socket.id();
    const second = session.request({ query });
    socket.receive({ type: 'progress', requestId, entry: { step: 1 } });
    expect(progress).toHaveBeenCalledWith({ step: 1 });
    socket.receive({
      type: 'response',
      requestId: socket.id(),
      outcome: { ok: true, value: {} },
    });
    socket.receive({
      type: 'response',
      requestId,
      outcome: { ok: false, code: 'HOST_APP_NOT_FOUND' },
    });
    expect(await second).toEqual({ ok: true, value: {} });
    expect(await first).toEqual({ ok: false, code: 'HOST_APP_NOT_FOUND' });
    await expect(session.request({ command })).rejects.toThrow(
      'DAEMON_FEATURE_UNAVAILABLE',
    );
    session.close();
  },
);
test('refuses incompatible versions and malformed frames', () => {
  expect(connect(2, 'abcdefghijkl').socket.close).toHaveBeenCalledWith(
    1008,
    'DAEMON_PROTOCOL_MISMATCH',
  );
  expect(connect(4).socket.close).toHaveBeenCalledWith(
    1008,
    'DAEMON_PROTOCOL_MISMATCH',
  );
  const { socket } = connect(3, 'abcdefghijkl');
  expect(socket.frames).toHaveLength(1);
  socket.receive({ type: 'heartbeat' });
  expect(socket.close).toHaveBeenCalledWith(1008, 'DAEMON_INVALID_MESSAGE');
});
test('expires idle sessions and releases pending requests', async () => {
  vi.useFakeTimers();
  const { socket, session } = connect();
  vi.advanceTimersByTime(40000);
  expect(socket.ping).toHaveBeenCalledTimes(4);
  socket.receive({ type: 'heartbeat', hostReady: true });
  const pending = session.request({ query });
  vi.advanceTimersByTime(40000);
  expect(socket.terminate).not.toHaveBeenCalled();
  vi.advanceTimersByTime(10000);
  expect(socket.terminate).toHaveBeenCalledOnce();
  await expect(pending).rejects.toThrow('DAEMON_HEARTBEAT_TIMEOUT');
  expect(vi.getTimerCount()).toBe(0);
});
test('times out individual requests and closes on disconnect', async () => {
  vi.useFakeTimers();
  const { socket, session } = connect();
  const pending = session.request({ query });
  vi.advanceTimersByTime(30000);
  socket.receive({ type: 'progress', requestId: socket.id(), entry: {} });
  socket.receive({ type: 'heartbeat', hostReady: true });
  vi.advanceTimersByTime(30000);
  await expect(pending).rejects.toThrow('DAEMON_REQUEST_TIMEOUT');
  const next = session.request({ query });
  socket.emit('close');
  await expect(next).rejects.toThrow('DAEMON_DISCONNECTED');
  expect(vi.getTimerCount()).toBe(0);
});

const archive = {
  command: {
    method: 'prepareArtifact',
    input: {
      url: 'https://example.test/archive',
      digest: 'a'.repeat(64),
      size: 1,
      grant: '1234567890123.' + 'a'.repeat(43),
    },
  },
} as const;
const policy = {
  command: {
    method: 'setCapacityPolicy',
    input: { evictIdleOnCapacity: true },
  },
} as const;
const heartbeat = { type: 'heartbeat', hostReady: true };

test('renews only the progressing archive, even without a progress listener', async () => {
  vi.useFakeTimers();
  const { socket, session } = connect();
  const idle = session.request(archive);
  const active = session.request(archive);
  const requestId = socket.id();
  for (let i = 0; i < 3; i++) {
    vi.advanceTimersByTime(25_000);
    socket.receive(heartbeat);
    socket.receive({ type: 'progress', requestId, entry: { step: i } });
  }
  await expect(idle).rejects.toThrow('DAEMON_REQUEST_TIMEOUT');
  socket.receive({
    type: 'response',
    requestId,
    outcome: { ok: true, value: 'ready' },
  });
  expect(await active).toEqual({ ok: true, value: 'ready' });
  session.close();
});

test('heartbeats keep a silent command alive for at most an hour', async () => {
  vi.useFakeTimers();
  const { socket, session } = connect();
  const pending = session.request(policy);
  for (let i = 0; i < 119; i++) {
    vi.advanceTimersByTime(30_000);
    socket.receive(heartbeat);
  }
  expect(vi.getTimerCount()).toBe(2);
  vi.advanceTimersByTime(30_000);
  await expect(pending).rejects.toThrow('DAEMON_REQUEST_TIMEOUT');
  session.close();
  expect(vi.getTimerCount()).toBe(0);
});

test('isolates throwing and rejected callbacks from concurrent requests', async () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  const { socket, session } = connect(3, nodeId, () =>
    Promise.reject(new Error('consumer')),
  );
  try {
    const first = session.request(policy, () => {
      throw new Error('consumer');
    });
    const requestId = socket.id();
    const second = session.request({ query });
    socket.receive({ type: 'progress', requestId, entry: {} });
    const outcome = { ok: true, value: {} };
    socket.receive({ type: 'response', requestId, outcome });
    socket.receive({ type: 'response', requestId: socket.id(), outcome });
    expect(await Promise.all([first, second])).toEqual([outcome, outcome]);
    expect(warn).toHaveBeenCalledTimes(2);
    expect(socket.close).not.toHaveBeenCalled();
  } finally {
    session.close();
    warn.mockRestore();
  }
});
