# App Daemon protocol

Import `DaemonSession` from `@nocobase/app-daemon-protocol/server` on the controller. Authenticate the WebSocket upgrade first, set the transport payload limit to `daemonMessageLimit`, then create one session per socket using the registered node and server IDs. The caller owns authorization and routing by node.

```ts
const session = new DaemonSession(socket, {
  nodeId,
  serverId,
  onMessage(message) {
    if (message.type === 'report') publishStatus(message);
  },
  onClose() {
    unregister(socket);
  },
});
```

After the initial report, call `await session.request({ query: { method: 'describeHost' } })` to discover features on this connection. Send a supported command with `session.request({ command }, onProgress)`. The promise resolves to the wire outcome, including a remote failure code. Missing lifecycle features, disconnection and request timeout reject locally. The default timeout is 60 seconds (configurable with `timeoutMs`). Queries have a fixed timeout. Progress resets the idle timer for that command, and heartbeats reset it for all commands except `prepareArtifact`. Commands expire after one hour even with continuous activity. A timeout does not cancel remote work.

Use `onMessage` for reports and durable results. Call `session.acknowledge(operationId)` after saving a result. The session pings every ten seconds and drops stale connections after 45 seconds at the next check. Call `session.close()` when replacing the connection.
