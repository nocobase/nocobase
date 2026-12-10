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
    "key": "app-host-capacity.check-start",
    "title": "A control plane checks whether a managed host can start another application",
    "expected": "The status reports whether one additional cold start fits, the blocking resource when it cannot fit, and the remaining memory headroom."
  }
]
```
