---
function: Command Code 执行工具
---

```json
[
  {
    "key": "command-code.detect-login",
    "title": "管理员检查尚未登录 Command Code 的执行机",
    "expected": "运行环境将 Command Code 显示为待登录，并提示使用运行 Runner 的账号执行 command-code login。",
    "requires": ["runner"]
  },
  {
    "key": "command-code.enable",
    "title": "管理员启用已登录的 Command Code",
    "expected": "保存后，运行环境显示 Command Code 已启用。",
    "requires": ["runner"]
  },
  {
    "key": "command-code.select-model",
    "title": "成员为编码 Agent 选择 Command Code 模型",
    "expected": "编码工具选择器在 Command Code 下显示已启用执行机上报的模型。",
    "requires": ["runner"]
  },
  {
    "key": "command-code.continue",
    "title": "成员继续已有的 Command Code 对话",
    "expected": "Command Code 在原对话中引用上一轮内容回答追问。",
    "requires": ["runner"]
  }
]
```
