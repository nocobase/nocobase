// A crash can hand the port to another application before we observe the
// worker's exit. Match the TCP connection's local port to the peer port
// reported over IPC by the worker before sending even a health check.
export function monitorBackend() {
  const accepted = new Set();
  const pending = new Map();
  return {
    ready: false,
    onMessage(message) {
      if (message.type === 'ready') {
        this.ready = true;
      } else if (message.type === 'restart') {
        this.ready = false;
        accepted.clear();
        for (const { socket } of pending.values()) socket.destroy();
        pending.clear();
      } else if (message.type === 'accepted') {
        const connection = pending.get(message.port);
        if (connection) {
          pending.delete(message.port);
          connection.forward();
        } else {
          accepted.add(message.port);
        }
      } else if (message.type === 'closed') {
        accepted.delete(message.port);
      }
    },
    confirm(socket, forward) {
      if (!this.ready) return socket.destroy();
      const port = socket.localPort;
      // The IPC message and TCP connect event may arrive in either order.
      if (accepted.delete(port)) return forward();
      pending.set(port, { socket, forward });
      socket.once('close', () => {
        if (pending.get(port)?.socket === socket) pending.delete(port);
      });
    },
  };
}
