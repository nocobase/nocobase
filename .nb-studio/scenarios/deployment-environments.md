---
function: Deployment environments and registries
---

```json
[
  {
    "key": "deployment-environments.environment-list",
    "title": "An operator opens a deployment environment",
    "expected": "The environment details show its configured driver and assigned applications.",
    "permission": true
  },
  {
    "key": "deployment-environments.environment-create",
    "title": "运维人员登记部署环境",
    "expected": "登记的环境以所填名称和驱动出现在列表中。手机宽度（390px）下，托管环境标题与只显示加号的「添加环境」按钮同一行，描述最多两行；桌面宽度显示加号和文字。",
    "permission": true
  },
  {
    "key": "deployment-environments.environment-edit",
    "title": "An operator changes an environment",
    "expected": "The environment details display the saved configuration after refresh.",
    "permission": true
  },
  {
    "key": "deployment-environments.environment-check",
    "title": "An operator checks a deployment environment connection",
    "expected": "The check shows the driver connectivity result for the intended environment.",
    "permission": true,
    "requires": ["docker"]
  },
  {
    "key": "deployment-environments.environment-variable-set",
    "title": "An operator sets an environment variable",
    "expected": "The environment's variable list shows the saved variable name without disclosing a protected value.",
    "permission": true
  },
  {
    "key": "deployment-environments.environment-variable-remove",
    "title": "An operator removes an environment variable",
    "expected": "The variable is no longer listed for that environment.",
    "permission": true
  },
  {
    "key": "deployment-environments.environment-delete",
    "title": "An operator removes an unused deployment environment",
    "expected": "The deleted environment no longer appears in the environment list.",
    "permission": true
  },
  {
    "key": "deployment-environments.registry-create",
    "title": "An operator registers a package registry",
    "expected": "The registry list shows the saved registry name and address.",
    "permission": true
  },
  {
    "key": "deployment-environments.registry-edit",
    "title": "An operator changes a package registry",
    "expected": "The registry configuration shows the updated address after reload.",
    "permission": true
  },
  {
    "key": "deployment-environments.registry-check",
    "title": "An operator checks a registered package registry",
    "expected": "The result shows whether the selected test registry could be reached.",
    "permission": true
  },
  {
    "key": "deployment-environments.registry-delete",
    "title": "An operator removes a disposable package registry",
    "expected": "The registry is absent from the registry list.",
    "permission": true
  }
]
```
