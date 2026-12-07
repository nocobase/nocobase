---
function: Example gallery
---

```json
[
  {
    "key": "examples-ui.home",
    "title": "A user opens the example gallery home and chooses a demonstration",
    "expected": "The selected example opens from the home navigation."
  },
  {
    "key": "examples-ui.numbers",
    "title": "A user compares numeric representations",
    "expected": "The numeric examples display the same values using their distinct configured formats."
  },
  {
    "key": "examples-ui.localization",
    "title": "A user changes the language in the localization examples",
    "expected": "The example labels and formats update to the chosen language."
  },
  {
    "key": "examples-ui.overlay-dialog",
    "title": "A user opens a dialog example and its child drawer",
    "expected": "The selected drawer opens over the parent dialog and closing it returns to that dialog."
  },
  {
    "key": "examples-ui.overlay-drawer",
    "title": "A user opens a drawer example and its child dialog",
    "expected": "The selected dialog opens from the drawer and closing it returns to that drawer."
  },
  {
    "key": "examples-ui.overlay-page",
    "title": "A user opens a nested page in the overlay gallery",
    "expected": "The displayed content and breadcrumb identify the selected child page."
  },
  {
    "key": "examples-ui.external-crm",
    "title": "A user opens customer data from the external CRM",
    "expected": "The CRM example lists records from the configured external connection.",
    "permission": true
  },
  {
    "key": "examples-ui.content-width",
    "title": "A user reads ordinary pages and a covering child page on a wide screen",
    "expected": "With the default theme, on a screen wider than 1440px plus the sidebar, the content of each ordinary page, including plugin pages and their covering child pages, is at most 1440px wide and centered beside the sidebar; on a phone it uses the full width."
  },
  {
    "key": "examples-ui.full-width-page",
    "title": "A user works on a full-width page and its child page on a wide screen",
    "expected": "On a screen wider than 1440px plus the sidebar, a page declared full width and the covering child page it opens both span the whole content column beside the sidebar."
  }
]
```
