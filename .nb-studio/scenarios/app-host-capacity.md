---
function: App Host capacity policy
---

```json
[
  {
    "key": "app-host-capacity.keep-idle",
    "title": "An operator keeps idle applications running on a full host",
    "expected": "The new start returns APP_CAPACITY_EXCEEDED while the idle application continues to serve requests."
  },
  {
    "key": "app-host-capacity.reclaim-idle",
    "title": "An operator admits an application on a full host with capacity eviction enabled",
    "expected": "The new application starts after the host stops the least recently used eligible idle application."
  },
  {
    "key": "app-host-capacity.expire-idle",
    "title": "An operator uses an idle timeout while protecting applications from capacity eviction",
    "expected": "The idle application stops when its configured idle timeout expires."
  },
  {
    "key": "app-host-capacity.persist-policy",
    "title": "A control plane changes a managed host's capacity policy",
    "expected": "The host reports the new policy immediately and continues to report it after restart."
  },
  {
    "key": "app-host-capacity.file-cache",
    "title": "An operator starts an application after heavy file activity in a memory-limited container",
    "expected": "The application starts when reclaimable inactive file cache covers the shortfall and all other budgets permit the start."
  },
  {
    "key": "app-host-capacity.check-start",
    "title": "A control plane checks whether a managed host can start another application",
    "expected": "The status reports whether one additional cold start fits, the blocking resource when it cannot fit, and the remaining memory headroom."
  },
  {
    "key": "app-host-capacity.rotation",
    "title": "An operator checks whether restarting a managed host could relieve memory pressure",
    "expected": "The host reports inactive loaded revisions and the current process identity. The controller recommends rotation only after three consecutive memory refusals in that process."
  },
  {
    "key": "app-host-capacity.drain",
    "title": "An operator drains a host with long-lived connections",
    "expected": "After the connection grace period, the host closes remaining WebSockets as soon as pending HTTP responses finish or the drain deadline expires."
  },
  {
    "key": "app-host-capacity.cancel-drain",
    "title": "An operator cancels host maintenance after memory pressure clears",
    "expected": "The same host accepts requests and new application versions again."
  },
  {
    "key": "app-host-capacity.recover",
    "title": "An operator retries a failed application after host maintenance",
    "expected": "The recovered application serves requests and the healthy applications keep running."
  }
]
```
