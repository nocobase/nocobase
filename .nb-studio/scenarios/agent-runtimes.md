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
    "key": "agent-runtimes.early-wake",
    "title": "A member queues work just after an idle single-app Runner wakes early",
    "expected": "The Runner picks up the queued work immediately after an isolated empty wake without waiting for the fallback interval.",
    "requires": ["runner"]
  },
  {
    "key": "agent-runtimes.mac-memory",
    "title": "An operator checks available memory on a Mac Runner",
    "expected": "The runtime reports free and inactive memory together, capped at physical memory, and continues reporting free memory if vm_stat fails.",
    "requires": ["runner", "device"]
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
    "title": "清除旧额度记录让暂停的工具恢复接活",
    "expected": "工具因达到暂停接活阈值或额度用尽而停止接活时，运行环境的所有者或管理员点击「已达额度阈值」或额度用尽标记旁的「清除」并确认后，提示消失，排队的工作立即被领取，原阈值数值不变；两种提示同时存在时清除一次即全部解除。只能查看的人看得到提示，但没有「清除」按钮。",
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
    "key": "agent-runtimes.antigravity-windows",
    "title": "An operator checks Antigravity usage by model group",
    "expected": "The runtime shows separate five-hour and weekly usage bars for Gemini and Claude / GPT after each group has run.",
    "requires": ["runner"]
  },
  {
    "key": "agent-runtimes.antigravity-threshold",
    "title": "An operator pauses new work for a model group at its usage threshold",
    "expected": "Only the group at the threshold shows a pause, and new work for the other group can still start.",
    "requires": ["runner"]
  },
  {
    "key": "agent-runtimes.antigravity-reset",
    "title": "A member resumes work after an Antigravity quota reset",
    "expected": "The pause clears at the last applicable reset and the original runtime can take the waiting work again.",
    "requires": ["runner"]
  },
  {
    "key": "agent-runtimes.acp-quota",
    "title": "A member finds a way to continue a task after an ACP tool runs out of quota",
    "expected": "The task explains the quota wait and offers to switch runtimes or agents, even if the reset time is unknown.",
    "requires": ["runner"]
  },
  {
    "key": "agent-runtimes.acp-rate-limit",
    "title": "A member uses the same runtime after a temporary ACP rate limit",
    "expected": "A temporary rate limit or a lack of model capacity leaves the runtime free of quota exhaustion warnings and able to accept new work.",
    "requires": ["runner"]
  },
  {
    "key": "agent-runtimes.interrupted-usage",
    "title": "An operator reviews token usage for an interrupted Antigravity run",
    "expected": "Usage history includes the tokens consumed before the interruption and counts reasoning only once in the output total.",
    "requires": ["runner"]
  },
  {
    "key": "agent-runtimes.quota-ceiling",
    "title": "Two administrators set different tools' pause thresholds at once",
    "expected": "Each Apply shows a banner naming the tool and its threshold, and after a reload both tools keep the thresholds that were saved; a save that raced another is refused with a message instead of overwriting it.",
    "permission": true
  },
  {
    "key": "agent-runtimes.empty",
    "title": "An administrator opens Runtimes before any runtime is connected",
    "expected": "The page says that no runtimes are connected yet and what connecting one allows, without column headers, filters or a zero count, and Add runtime appears once, in the page header."
  },
  {
    "key": "agent-runtimes.load-failed",
    "title": "An administrator opens Runtimes while the list cannot be loaded",
    "expected": "The page says that the runtimes could not be loaded and does not offer Add runtime or the empty-list text. Retry keeps the message on screen until the list loads, and then the runtimes and Add runtime appear."
  },
  {
    "key": "agent-runtimes.connect-unsaved",
    "title": "An administrator closes Add runtime after changing the concurrency",
    "expected": "Cancel, the close button, Escape and browser Back each ask whether to discard the changes. Keep editing leaves the dialog open with the changed concurrency, and Discard closes it. An unchanged form, or one whose install command is already shown, closes without asking."
  },
  {
    "key": "agent-runtimes.connect-failed",
    "title": "An administrator generates an install command while the server refuses it",
    "expected": "The dialog cannot be closed while the command is being generated. When it fails, the reason stays at the top of the form with every entered value kept, and trying again shows the install command once the server accepts it."
  }
]
```
