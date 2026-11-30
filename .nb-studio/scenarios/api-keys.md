---
function: API keys
---

# API keys

```json
[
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
    "title": "Only API key administrators see and change system keys",
    "expected": "An identity holding API keys · View sees System settings › API keys and its keys and rules without create, rotate or revoke controls; one holding API keys · Manage can also create, rotate and revoke them. A member without either does not see the page. Any API key, even one belonging to an administrator, is refused when it tries to create, rotate or revoke a key.",
    "permission": true
  }
]
```
