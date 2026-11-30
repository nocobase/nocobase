---
function: "Application shell and plugin inventory"
---

```json
[
  {
    "key": "application.home",
    "title": "A signed-in user opens the application home",
    "expected": "The user sees the home content and navigation for their permitted pages.",
    "permission": true
  },
  {
    "key": "application.settings",
    "title": "An administrator opens application settings",
    "expected": "The settings index opens a permitted settings module from its navigation.",
    "permission": true
  },
  {
    "key": "application.plugin-list",
    "title": "An administrator reviews the application's plugins",
    "expected": "The plugin list identifies registered plugins and distinguishes built-in plugins.",
    "permission": true
  },
  {
    "key": "application.navigation",
    "title": "A user returns to a bookmarked application page",
    "expected": "The saved page URL reopens the matching view inside the application's base path.",
    "permission": true
  },
  {
    "key": "plugins.view-access",
    "title": "Only a role with Plugins · View sees which plugins the application uses",
    "expected": "An identity holding Plugins · View opens System settings › System › Plugins and its older URLs lead there. A member without it does not see the entry, the page and its older URLs show \"Access denied\", and the plugin list API answers 403.",
    "permission": true
  }
]
```
