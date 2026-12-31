---
function: 执行机 Git 平台命令行工具
---

```json
[
  {
    "key": "runner-host-tools.preinstall",
    "title": "执行机所有者提前安装 Git 平台命令行工具",
    "expected": "执行 nocobase-runner host-tools install gitlab gitea 后，终端列出每个工具来自本机或执行机目录及其版本，nocobase-runner status 显示它们已就绪。",
    "requires": ["runner"]
  },
  {
    "key": "runner-host-tools.first-call",
    "title": "智能体首次调用缺少的平台命令行工具",
    "expected": "任务启动不等待安装；智能体第一次调用 glab 时自动安装并完成原命令，之后的调用直接执行，执行机状态显示该工具已就绪且由执行机管理。",
    "requires": ["runner", "gitHost"]
  },
  {
    "key": "runner-host-tools.offline-reuse",
    "title": "离线执行机使用本机已安装的官方命令行工具",
    "expected": "执行机断网且 PATH 前面有 Graphite 的 gt、后面有 Gitea 官方 gt 时，智能体调用 gt 直接使用官方 gt 完成命令，不尝试下载，执行机状态显示来自本机。",
    "requires": ["runner", "gitHost"]
  },
  {
    "key": "runner-host-tools.failure-recovery",
    "title": "安装失败后按提示恢复",
    "expected": "下载失败时只有这次调用失败，智能体读到安装命令和官方安装页面，执行机状态显示安装失败及不含本机路径的原因；执行机所有者手动安装后，下一次调用成功，状态恢复为已就绪。",
    "requires": ["runner"]
  }
]
```
