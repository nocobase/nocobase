---
function: Runner 运行事件上报
---

```json
[
  {
    "key": "runner-event-reporting.conversation-progress",
    "title": "在个别过程记录被拒收或上传持续超时时继续查看会话进度",
    "expected": "后续正常步骤和正文仍实时出现，结束后提示过程记录不完整，网络较慢或短暂断网恢复后记录传全时没有提示。",
    "requires": ["runner"]
  },
  {
    "key": "runner-event-reporting.conversation-cancel",
    "title": "在上传受阻时停止会话",
    "expected": "取消后会话很快停止，已处理的消息仍显示为已处理，可以继续发下一句，执行机没有留下本轮的事件文件。",
    "requires": ["runner"]
  },
  {
    "key": "runner-event-reporting.conversation-completion",
    "title": "上传受阻后在原会话继续交流",
    "expected": "过程持续被拦时，执行结束后 45 秒内显示回复。同一次执行中追问的各轮结果仍可查看。最终回复也被拦时，两分钟内提示未收到回复，可以发下一句。",
    "requires": ["runner"]
  },
  {
    "key": "runner-event-reporting.usage-exhausted",
    "title": "查看免费用量耗尽的运行原因",
    "expected": "即使服务商同时返回 429，运行历史也将免费用量已达上限显示为额度用完。",
    "requires": ["runner"]
  },
  {
    "key": "runner-event-reporting.transient-throttle",
    "title": "在短时限流后继续运行",
    "expected": "服务商仅返回请求过多时，同一次运行退避后重试，服务恢复后运行完成。",
    "requires": ["runner"]
  },
  {
    "key": "runner-event-reporting.long-acp-command",
    "title": "执行包含长 Shell 命令的 ACP 任务",
    "expected": "运行历史持续更新并显示任务已完成，打开缩短标题的工具调用可以查看完整命令。",
    "requires": ["runner"]
  },
  {
    "key": "runner-event-reporting.acp-tool-category",
    "title": "查看 ACP 对话中命令与文件操作的分类",
    "expected": "对话过程按 ACP 报告的操作类型汇总运行命令、读取文件和编辑文件的次数，重新打开会话后仍显示相同的分类与次数。",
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
