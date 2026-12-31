---
function: Remote App Host daemon
---

```json
[
  {
    "key": "app-daemon.enroll",
    "title": "An operator enrolls a remote host with the default controller",
    "expected": "The controller displays the connected node and its current host status."
  },
  {
    "key": "app-daemon.custom-path",
    "title": "An operator deploys an application through a custom API prefix",
    "expected": "The remote application serves the release downloaded from the configured controller path."
  },
  {
    "key": "app-daemon.stop",
    "title": "An operator stops a remote deployment",
    "expected": "The application stops serving requests and its data remains available for the next start."
  },
  {
    "key": "app-daemon.start",
    "title": "An operator starts a stopped deployment",
    "expected": "The application responds at its configured base path with the existing data."
  },
  {
    "key": "app-daemon.restart",
    "title": "An operator restarts one remote application",
    "expected": "The application serves requests from a new runtime without restarting the host."
  },
  {
    "key": "app-daemon.legacy",
    "title": "An operator requests a restart on an older daemon",
    "expected": "The controller reports that restart is unavailable and the existing connection stays active."
  },
  {
    "key": "app-daemon.update",
    "title": "An operator updates a remote daemon through a custom API prefix",
    "expected": "The node reconnects with the release offered under its configured prefix."
  }
]
```
