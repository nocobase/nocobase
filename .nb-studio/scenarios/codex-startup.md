---
function: Codex run startup
---

```json
[
  {
    "key": "codex-startup.recover",
    "title": "Complete a Codex run after a temporary startup stall",
    "expected": "The same run retries startup automatically and completes with the original prompt and any queued input delivered once.",
    "requires": ["runner"]
  },
  {
    "key": "codex-startup.timeout",
    "title": "Identify why Codex repeatedly stalled at startup",
    "expected": "The run fails promptly with a process error that names the unresponsive startup step and its timeout.",
    "requires": ["runner"]
  },
  {
    "key": "codex-startup.cancel",
    "title": "Stop a Codex run while it is starting",
    "expected": "The run is canceled immediately and no replacement process starts.",
    "requires": ["runner"]
  }
]
```
