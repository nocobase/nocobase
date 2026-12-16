---
function: Interface and appearance
---

```json
[
  {
    "key": "configuration-page.appearance",
    "title": "An administrator changes the application's name and layout in System settings",
    "expected": "System settings opens on Interface and appearance, the first entry under Application & appearance at the top of the menu; the preview follows every unsaved change and stays beside the form while scrolling on a wide screen, Save stores them together without a restart, and after reloading the page the browser title and the sidebar show the new values; leaving with unsaved changes asks first."
  },
  {
    "key": "configuration-page.default-language",
    "title": "An administrator changes the default language",
    "expected": "Default language, in the first row of Interface and appearance, offers only the languages the application has; after saving, people who never chose a language see the new one on their next page load without a restart, while someone who chose a language keeps it."
  },
  {
    "key": "configuration-page.appearance-permissions",
    "permission": true,
    "title": "A role is granted Interface and appearance",
    "expected": "Roles and permissions lists Interface and appearance under Application & appearance with its page, View and Change; a person without it sees no such entry and the API refuses them, with View alone every control is disabled, and with Change they can save the name, theme, layout and default language."
  }
]
```
