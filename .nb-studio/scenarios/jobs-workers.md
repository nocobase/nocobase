---
function: Jobs in worker threads
---

```json
[
  {
    "key": "jobs-workers.job",
    "title": "An application developer runs a CPU-heavy ordinary job in a Worker",
    "expected": "The job completes with its progress recorded in order, and the application keeps answering requests while it computes."
  },
  {
    "key": "jobs-workers.host-methods",
    "title": "An application developer saves a Worker job's result through main-thread services",
    "expected": "The result computed in the Worker is saved by the service the application exposed to it."
  },
  {
    "key": "jobs-workers.schedule",
    "title": "An application developer runs a recurring schedule in a Worker",
    "expected": "Each firing runs with the schedule's declared payload and finishes without state left over from earlier firings."
  },
  {
    "key": "jobs-workers.retry",
    "title": "An application developer sees a failed Worker job retried",
    "expected": "The failure is reported with its original error, and the next attempt completes in a new Worker."
  },
  {
    "key": "jobs-workers.shutdown",
    "title": "An operator restarts the application while a Worker job runs",
    "expected": "The interrupted job runs again with the same job ID after the restart."
  },
  {
    "key": "jobs-workers.native",
    "title": "An application developer runs a native Worker entry as a job",
    "expected": "The job completes from the given file, URL or code entry with its registered name."
  }
]
```
