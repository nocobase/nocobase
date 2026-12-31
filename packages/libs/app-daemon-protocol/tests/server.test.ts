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
function connect(version = 3, node: string = nodeId) {
  const socket = new Socket();
  const session = new DaemonSession(socket, {
    nodeId: node,
    serverId,
    timeoutMs: 60000,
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
  expect(connect(2, 'abcdefghijkl').socket.terminate).toHaveBeenCalledOnce();
  expect(connect(4).socket.terminate).toHaveBeenCalledOnce();
  const { socket } = connect(3, 'abcdefghijkl');
  expect(socket.frames).toHaveLength(1);
  socket.receive({ type: 'heartbeat' });
  expect(socket.terminate).toHaveBeenCalledOnce();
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
  await expect(pending).rejects.toThrow('DAEMON_HEARTBEAT_TIMEOUT');
  expect(vi.getTimerCount()).toBe(0);
});
test('times out individual requests and closes on disconnect', async () => {
  vi.useFakeTimers();
  const { socket, session } = connect();
  const pending = session.request({ query });
  vi.advanceTimersByTime(30000);
  socket.receive({ type: 'heartbeat', hostReady: true });
  vi.advanceTimersByTime(30000);
  await expect(pending).rejects.toThrow('DAEMON_REQUEST_TIMEOUT');
  const next = session.request({ query });
  socket.emit('close');
  await expect(next).rejects.toThrow('DAEMON_DISCONNECTED');
  expect(vi.getTimerCount()).toBe(0);
});
