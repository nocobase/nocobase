---
function: Plugins
---

# Plugins

```json
[
  {
    "key": "plugins.view-access",
    "title": "Only a role with Plugins · View sees which plugins the application uses",
    "expected": "An identity holding Plugins · View opens System settings › System › Plugins and its older URLs lead there. A member without it does not see the entry, the page and its older URLs show \"Access denied\", and the plugin list API answers 403.",
    "permission": true
  }
]
```
