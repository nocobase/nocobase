---
function: Local development server
---

```json
[
  {
    "key": "cli-dev.start",
    "title": "A developer starts a local application",
    "expected": "The printed Local URL serves the application and its API responses come from the local backend."
  },
  {
    "key": "cli-dev.port-conflict",
    "title": "A developer starts an application while another process claims the selected backend port",
    "expected": "The command exits with a nonzero status and identifies the occupied port, and the other process receives no requests."
  },
  {
    "key": "cli-dev.startup-error",
    "title": "A developer starts an application whose backend fails to initialize",
    "expected": "The terminal reports the failure and returns to the prompt with no development server left running."
  },
  {
    "key": "cli-dev.reload",
    "title": "A developer updates backend code during local development",
    "expected": "The same Local URL returns the updated application response after the restart."
  },
  {
    "key": "cli-dev.recover",
    "title": "A developer fixes a backend error after a failed reload",
    "expected": "The original Local URL serves the corrected application without the developer restarting the command."
  },
  {
    "key": "cli-dev.reload-port-conflict",
    "title": "A developer reloads the backend while another application claims its port",
    "expected": "The command exits with a nonzero status and identifies the occupied port without sending requests to the other application."
  },
  {
    "key": "cli-dev.stop",
    "title": "A developer stops local development with Ctrl+C",
    "expected": "The command exits cleanly and releases the application and Vite ports."
  }
]
```
