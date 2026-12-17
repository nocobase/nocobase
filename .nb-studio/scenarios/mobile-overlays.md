---
function: Mobile dialogs and drawers
---

```json
[
  {
    "key": "mobile-overlays.first-preview",
    "title": "A user returns from a file preview on a newly opened page",
    "expected": "Back closes the preview and leaves the original page visible, even when there was no earlier page in the tab."
  },
  {
    "key": "mobile-overlays.nested",
    "title": "A user cancels a confirmation and returns to a record",
    "expected": "Back dismisses the confirmation, then the editor, then the record drawer. The draft in each underlying layer stays intact until that layer closes."
  },
  {
    "key": "mobile-overlays.replace",
    "title": "A user opens a dialog from an action sheet",
    "expected": "The dialog stays open after the sheet closes, and one Back action closes it and leaves the page in place."
  },
  {
    "key": "mobile-overlays.manual-close",
    "title": "A user closes nested dialogs manually and returns to the previous page",
    "expected": "One Back action reaches the previous page without an extra stop on the same page."
  },
  {
    "key": "mobile-overlays.navigate",
    "title": "A user follows a link from a dialog",
    "expected": "The destination stays visible after the dialog closes."
  },
  {
    "key": "mobile-overlays.submitting",
    "title": "A user goes back while a confirmation is submitting",
    "expected": "The locked confirmation stays visible without a forward jump and closes normally when the submission completes."
  },
  {
    "key": "mobile-overlays.sidebar",
    "title": "A user dismisses the navigation drawer by dragging left",
    "expected": "The drawer follows the finger and disappears, leaving the current page and Back destination unchanged."
  },
  {
    "key": "mobile-overlays.safari-return",
    "title": "A user returns to the original page after following a sidebar link in iOS Safari",
    "expected": "The previous page appears during the edge swipe without a flash of the drawer or its backdrop.",
    "requires": ["device"]
  },
  {
    "key": "mobile-overlays.filters",
    "title": "A user returns from the filter drawer to the list",
    "expected": "Dragging the handle down or using Back closes the filter drawer and shows the list on the same page."
  },
  {
    "key": "mobile-overlays.chat",
    "title": "A user returns from conversation details to the workspace",
    "expected": "Back dismisses details, returns to the conversation list, then closes the panel. Dragging details to the right also returns to the conversation."
  },
  {
    "key": "mobile-overlays.plugin-dialog",
    "title": "A user closes a dialog opened from a built-in plugin page with Back",
    "expected": "The dialog closes and the plugin page stays visible; the next Back leaves the page."
  },
  {
    "key": "mobile-overlays.code-scroll",
    "title": "A user scrolls a wide code block in an Agents conversation",
    "expected": "The code scrolls sideways while the conversation and its details stay as they were."
  },
  {
    "key": "mobile-overlays.keyboard",
    "title": "A user writes a message after dismissing conversation details on an iPhone",
    "expected": "The composer and its send control remain visible above the software keyboard, and the message area still supports horizontal code scrolling and text selection.",
    "requires": ["device"]
  }
]
```
