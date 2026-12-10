---
function: App Host configuration publishing
---

```json
[
  {
    "key": "app-host-config.publish-live",
    "title": "A control plane changes a running application's log level without a restart",
    "expected": "The application logs at the new level without restarting, and the App Host reports the new revision as the last published configuration."
  },
  {
    "key": "app-host-config.reject-invalid",
    "title": "A control plane publishes invalid configuration to a running application",
    "expected": "The App Host refuses it with CONFIG_INVALID and the invalid paths, the application keeps running with its previous configuration, and it still starts after a restart."
  },
  {
    "key": "app-host-config.reject-restart-change",
    "title": "A control plane publishes a change that needs a restart in live-only mode",
    "expected": "The App Host refuses it with CONFIG_REQUIRES_RESTART and the paths that need a restart, and the application and its configuration file stay unchanged."
  },
  {
    "key": "app-host-config.rollback-failed-reload",
    "title": "A control plane publishes configuration that the application fails to reload",
    "expected": "The App Host answers CONFIG_PUBLISH_FAILED and the application runs with its previous configuration file."
  },
  {
    "key": "app-host-config.keep-after-host-restart",
    "title": "An operator restarts the App Host after a configuration was published",
    "expected": "The application runs with the configuration published last, and a backup taken afterwards contains that configuration."
  },
  {
    "key": "app-host-config.status",
    "title": "A control plane reviews an application's configuration status",
    "expected": "The status lists the last published revision, the paths waiting for a restart and the deployment paths overridden by the store or the environment, without any configuration values."
  },
  {
    "key": "app-host-config.docker-live-only",
    "title": "A control plane publishes live-only configuration to an application on the Docker backend",
    "requires": ["docker"],
    "expected": "The App Host refuses it with CONFIG_REQUIRES_RESTART, and describeHost shows that the Docker backend cannot reload configuration in place."
  },
  {
    "key": "app-host-config.docker-rollback-unhealthy",
    "title": "A control plane publishes configuration that makes a Docker application fail its health check",
    "requires": ["docker"],
    "expected": "The App Host answers CONFIG_PUBLISH_FAILED, the application's original container keeps serving requests with its previous configuration, and the deployment is not marked as needing attention."
  }
]
```
