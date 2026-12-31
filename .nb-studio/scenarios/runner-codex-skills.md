---
function: 执行机上的 Codex 技能共享
---

```json
[
  {
    "key": "runner-codex-skills.shared",
    "title": "用户在不同工作区的 Codex 会话和任务中使用本机技能与线上技能",
    "expected": "每个工作区的 Codex 都能列出执行机上安装的个人技能和本次挂载的线上技能，两类技能文件各自保留在原目录。",
    "requires": ["runner"]
  },
  {
    "key": "runner-codex-skills.resume",
    "title": "用户继续使用没有自定义技能的旧会话",
    "expected": "原技能目录为空或只有内置技能的会话在恢复后可以使用本机个人技能，再次恢复仍然可用。",
    "requires": ["runner"]
  },
  {
    "key": "runner-codex-skills.preserve",
    "title": "用户继续使用含自定义技能的旧会话",
    "expected": "恢复会话后仍能使用原有自定义技能，原目录和文件内容保持不变。",
    "requires": ["runner"]
  }
]
```
