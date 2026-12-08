---
function: Customize plugin pages and API operations
---

```json
[
  {
    "key": "plugin-customization.knowledge-page",
    "title": "An application developer customizes the Knowledge page",
    "expected": "Opening Knowledge shows the application's change from the ejected page."
  },
  {
    "key": "plugin-customization.knowledge-api",
    "title": "An application developer customizes the Knowledge capabilities endpoint",
    "expected": "A signed-in request to the original capabilities URL returns the application's change from the ejected endpoint.",
    "permission": true
  },
  {
    "key": "plugin-customization.mail-accounts-page",
    "title": "An application developer customizes the Mail accounts page",
    "expected": "Opening Mail accounts in personal settings shows the application's change from the ejected page."
  },
  {
    "key": "plugin-customization.mail-api",
    "title": "An application developer customizes the Mail provider list",
    "expected": "A permitted request to the original provider list URL returns the application's change from the ejected endpoint.",
    "permission": true
  }
]
```
