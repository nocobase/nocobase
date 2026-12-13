---
function: Personal API keys
---

```json
[
  {
    "key": "api-keys.list",
    "title": "A user reviews their personal keys",
    "expected": "The personal key list shows keys belonging to the signed-in user.",
    "permission": true
  },
  {
    "key": "api-keys.create",
    "title": "用户以所选权限新建个人密钥",
    "expected": "签发的密钥可以读取其权限范围内的资源。手机宽度（390px）下，个人 API 密钥标题旁的新建入口只显示加号，读屏名称为「新建密钥」；桌面宽度显示加号和文字。",
    "permission": true
  },
  {
    "key": "api-keys.scoped-access",
    "title": "A user calls the API with a limited key",
    "expected": "Requests within scope return the permitted data while requests outside scope are denied.",
    "permission": true
  },
  {
    "key": "api-keys.rotate",
    "title": "A user rotates a personal key",
    "expected": "The new key works and the previous key stops authenticating.",
    "permission": true
  },
  {
    "key": "api-keys.revoke",
    "title": "A user revokes a personal key",
    "expected": "The removed key no longer authenticates API requests.",
    "permission": true
  },
  {
    "key": "api-keys.personal-own-only",
    "title": "A member manages only their own personal API keys",
    "expected": "Personal settings › API keys lists only the member's own keys; opening or revoking another member's key by its id answers not found and leaves that key working. A member whose roles do not include Personal API keys · Create is offered no create button and a direct request is refused with API_KEY_CREATION_FORBIDDEN, while listing and revoking their existing keys still work.",
    "permission": true
  },
  {
    "key": "api-keys.capped-by-owner",
    "title": "A personal API key can do only what its owner may do now",
    "expected": "A key created with Plugins · View reads the plugin list. After the owner's role loses that grant, the same key is refused with 403 and its detail shows the grant as lapsed; after the grant is restored, the key works again without being changed. A key never offers or holds actions its owner lacks or human-only actions such as managing users, API keys or model service keys.",
    "permission": true
  },
  {
    "key": "api-keys.system-keys-admin",
    "title": "只有 API 密钥管理者能查看和管理系统密钥",
    "expected": "持有「API 密钥 · 查看」的身份能看到「系统设置 › API 密钥」及其中的密钥和规则，但没有创建、轮换或吊销操作；持有「API 密钥 · 管理」的身份还能创建、轮换和吊销：手机宽度（390px）下标题同一行显示只有加号的创建按钮，读屏名称为「新建系统密钥」，旁边保留「更多操作」按钮，桌面宽度显示加号和「新建系统密钥」文字，点击进入新建系统密钥页面。两者都没有的成员看不到该页面。任何 API 密钥（即使属于管理员）尝试创建、轮换或吊销密钥时都会被拒绝。",
    "permission": true
  },
  {
    "key": "api-keys.page-exclusion",
    "title": "An administrator limits a key to business actions",
    "expected": "The key editor offers no page access grants. A request that explicitly grants page access is rejected, including for a page the administrator can open.",
    "permission": true
  }
]
```
