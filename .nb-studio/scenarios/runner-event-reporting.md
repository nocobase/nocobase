---
function: Runner 运行事件上报
---

```json
[
  {
    "key": "runner-event-reporting.long-acp-command",
    "title": "执行包含长 Shell 命令的 ACP 任务",
    "expected": "运行历史持续更新并显示任务已完成，打开缩短标题的工具调用可以查看完整命令。",
    "requires": ["runner"]
  },
  {
    "key": "runner-event-reporting.rejected-batch",
    "title": "查看服务端拒收运行事件的原因",
    "expected": "服务端拒收事件后，任务在数秒内显示失败及拒收原因，执行机上该任务的 Agent 进程已停止。",
    "requires": ["runner"]
  }
]
```
