---
function: Queue Worker handlers
---

```json
[
  {
    "key": "queue-worker.process",
    "title": "A developer runs CPU-intensive work through a queue",
    "expected": "The report finishes in a Worker thread while the application continues responding to requests."
  },
  {
    "key": "queue-worker.rpc",
    "title": "A developer generates reports that use different application services concurrently",
    "expected": "Each report is saved with the data from its own registered services."
  },
  {
    "key": "queue-worker.rpc-contract",
    "title": "A developer checks a report worker's host configuration before starting the application",
    "expected": "TypeScript reports the missing host method for the report worker."
  },
  {
    "key": "queue-worker.native",
    "title": "A developer generates a report using a native Worker entry",
    "expected": "The native Worker saves the report using the configuration supplied for that job."
  },
  {
    "key": "queue-worker.retry",
    "title": "A developer retries a report after a Worker failure",
    "expected": "The report completes on a later attempt with a fresh Worker."
  },
  {
    "key": "queue-worker.cancel",
    "title": "A developer cancels a running report",
    "expected": "The queue records the report as canceled without starting another attempt."
  },
  {
    "key": "queue-worker.resume",
    "title": "An operator restarts an application during report generation",
    "expected": "The interrupted report runs again after restart without using up a retry."
  },
  {
    "key": "queue-worker.completed-shutdown",
    "title": "An operator restarts an application after a Worker reports completion",
    "expected": "The completed report stays out of the queue even if shutdown started while the Worker was exiting."
  }
]
```
