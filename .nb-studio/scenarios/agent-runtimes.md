---
function: Agent runtime administration
---

```json
[
  {
    "key": "agent-runtimes.self-service",
    "title": "A member generates a personal runtime installation command",
    "expected": "Personal settings offers an installation command without requiring access to the Runtimes settings page. An API key cannot generate the command on the member’s behalf. The runtime is personal, and another member cannot retrieve the registration or change the runtime.",
    "permission": true
  },
  {
    "key": "agent-runtimes.list",
    "title": "An operator opens a runtime's details",
    "expected": "Runtimes shows the selected runtime's connection state and capabilities.",
    "permission": true
  },
  {
    "key": "agent-runtimes.connect",
    "title": "An operator connects an authorized Runner",
    "expected": "The registered Runner appears online with the expected capabilities.",
    "permission": true,
    "requires": ["runner"]
  },
  {
    "key": "agent-runtimes.enable-trae",
    "title": "在执行机上启用 TRAE CLI",
    "expected": "执行机的工具列表显示已启用的 TRAE CLI。",
    "permission": true,
    "requires": ["runner"]
  },
  {
    "key": "agent-runtimes.trae-login",
    "title": "找到执行机上 TRAE CLI 的登录方法",
    "expected": "新增编码 Agent 时，未登录的 TRAE CLI 显示 traecli login 指引。",
    "requires": ["runner"]
  },
  {
    "key": "agent-runtimes.trae-unattended-run",
    "title": "用已登录并支持全权限模式的 TRAE CLI 执行无人值守任务",
    "expected": "任务完成并显示命令执行结果，期间无需人工确认。",
    "requires": ["runner"]
  },
  {
    "key": "agent-runtimes.identify-processes",
    "title": "An operator identifies the Runner processes on a shared Linux host",
    "expected": "The process list shows distinct titles for the Runner launcher, daemon, and worker without exposing their versioned executable paths.",
    "requires": ["runner"]
  },
  {
    "key": "agent-runtimes.configure",
    "title": "An operator changes Runner settings",
    "expected": "The runtime details show the saved name and configuration.",
    "permission": true,
    "requires": ["runner"]
  },
  {
    "key": "agent-runtimes.revoke",
    "title": "An operator revokes a Runner",
    "expected": "The revoked Runner is displayed as revoked and receives no new work.",
    "permission": true,
    "requires": ["runner"]
  },
  {
    "key": "agent-runtimes.delete",
    "title": "An operator removes a retired Runner",
    "expected": "The Runner no longer appears in the runtime list.",
    "permission": true,
    "requires": ["runner"]
  },
  {
    "key": "agent-runtimes.clear-quota",
    "title": "An operator clears a resolved quota wait",
    "expected": "The runtime's quota display clears the selected waiting state.",
    "permission": true,
    "requires": ["runner"]
  },
  {
    "key": "agent-runtimes.diagnose-gateway-error",
    "title": "An operator identifies a gateway that rejected a Runner report",
    "expected": "The Runner log shows the HTTP status, the reported server, and a short, redacted error summary when available.",
    "requires": ["runner"]
  },
  {
    "key": "agent-runtimes.report-large-output",
    "title": "An operator reviews a remote Runner's large run output through a size-limited proxy",
    "expected": "The run history shows the complete output and the finished status even when the uncompressed report exceeds the proxy's upload limit.",
    "requires": ["runner"]
  },
  {
    "key": "agent-runtimes.retry-model-service-outage",
    "title": "A member's coding run recovers after a temporary model service outage",
    "expected": "The run history shows the run completed on the same Runner after the temporary model service error cleared.",
    "requires": ["runner"]
  },
  {
    "key": "agent-runtimes.find",
    "title": "An administrator finds a runtime in a long list",
    "expected": "Searching by name, machine or owner and filtering by status, usage scope and coding tool narrow the table, shown 20 per page; Clear filters brings every runtime back."
  },
  {
    "key": "agent-runtimes.share-link",
    "title": "An administrator shares a link to a runtime",
    "expected": "Opening a runtime adds ?runtime=<id> to the address; opening that address shows the runtime's sheet directly, and the browser's Back closes it."
  },
  {
    "key": "agent-runtimes.quota-ceiling",
    "title": "Two administrators set different tools' pause thresholds at once",
    "expected": "Each Apply shows a banner naming the tool and its threshold, and after a reload both tools keep the thresholds that were saved; a save that raced another is refused with a message instead of overwriting it.",
    "permission": true
  },
  {
    "key": "agent-runtimes.accept-jobs",
    "title": "An operator lets a Runner take build jobs",
    "expected": "Turning on Accept jobs for a Runner shows the switch on after a reload, and the Runner starts receiving queued build jobs; turned off, it receives no new jobs.",
    "requires": ["runner"]
  },
  {
    "key": "agent-runtimes.personal-clear-quota",
    "title": "A member clears a quota wait on their personal runtime",
    "expected": "The quota wait shown on the member's own runtime disappears after clearing it, and waiting work resumes; another member's runtime offers no such action.",
    "permission": true,
    "requires": ["runner"]
  },
  {
    "key": "agent-runtimes.personal-variable",
    "title": "A member sets a variable for their own runtime",
    "expected": "The variable appears in the member's own variable list with a secret value masked, and remains after a reload; other members do not see it.",
    "permission": true
  },
  {
    "key": "agent-runtimes.personal-variable-remove",
    "title": "A member removes one of their personal variables",
    "expected": "The removed variable disappears from the member's own variable list after a reload, and their other variables stay unchanged."
  },
  {
    "key": "agent-runtimes.personal-variable-reveal",
    "title": "A member reveals one of their personal secret variables",
    "expected": "Revealing shows the member the saved value of their own secret variable, and another member cannot reveal it.",
    "permission": true
  }
]
```
