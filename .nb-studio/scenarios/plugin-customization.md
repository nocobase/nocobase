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
    "title": "An application developer adds a tab to personal Mail settings",
    "expected": "Opening the tab's URL in personal Mail settings shows the application's content."
  },
  {
    "key": "plugin-customization.mail-settings-page",
    "title": "An application developer adds a tab to system Mail settings",
    "expected": "Opening the tab's URL in system Mail settings shows the application's content."
  },
  {
    "key": "plugin-customization.mail-workspace-page",
    "title": "An application developer presets the Mail workspace search",
    "expected": "The ejected Mail workspace opens with the application's keyword in Search mail."
  },
  {
    "key": "plugin-customization.mail-team-page",
    "title": "An application developer presets the Team mail search",
    "expected": "The ejected Team mail page opens with the application's keyword in Subject keyword."
  },
  {
    "key": "plugin-customization.mail-api",
    "title": "An application developer customizes the Mail provider list",
    "expected": "A permitted request to the original provider list URL returns the application's change from the ejected endpoint.",
    "permission": true
  },
  {
    "key": "plugin-customization.list-and-status",
    "title": "An application developer keeps ejected copies in step with a plugin upgrade",
    "expected": "plugin eject --list shows the plugin's ejectable pages and endpoints and where each copy lives; after an upgrade, --status names the copies that differ, --check fails with one line per problem until they agree, and --remove restores the plugin's own page."
  }
]
```
