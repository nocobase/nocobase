---
function: Worker thread execution
---

```json
[
  {
    "key": "worker-thread.run",
    "title": "An application developer runs a standalone task in a Worker",
    "expected": "The task runner returns the computed result after the Worker exits."
  },
  {
    "key": "worker-thread.host-capabilities",
    "title": "An application developer combines host capabilities for a Worker task",
    "expected": "The Worker returns a result using data from the two host services exposed to it."
  },
  {
    "key": "worker-thread.host-contract",
    "title": "An application developer checks composed host methods against a Worker's requirements",
    "expected": "TypeScript accepts compatible synchronous and asynchronous implementations, allows extra methods, and reports missing methods or incompatible parameters or awaited results."
  },
  {
    "key": "worker-thread.cancel",
    "title": "An application developer cancels a CPU-bound Worker task",
    "expected": "The task runner reports an interruption after the Worker stops."
  },
  {
    "key": "worker-thread.diagnose-failure",
    "title": "An application developer diagnoses a failed Worker task",
    "expected": "The failure returned by the task runner includes the business error code and underlying cause."
  },
  {
    "key": "worker-thread.module",
    "title": "An application developer runs a task from a module export",
    "expected": "The task runner returns the result produced by adapting the selected export in the Worker."
  }
]
```
