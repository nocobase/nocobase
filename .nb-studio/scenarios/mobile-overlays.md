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
    "key": "mobile-overlays.immediate-back",
    "title": "A user goes back as soon as a nested preview opens",
    "expected": "The first Back closes the preview and shows the original dialog. The next Back closes the dialog and leaves the page visible."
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
    "expected": "Back dismisses details, returns to the conversation list, then to the conversation the panel opened on, then closes the panel. Dragging details to the right also returns to the conversation."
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
  },
  {
    "key": "mobile-overlays.keyboard-page",
    "title": "A user writes a message in a full-page conversation on a phone",
    "expected": "While the software keyboard is open, the app bar and the conversation header stay at the top of the screen, the messages shrink between them, and the composer sits right above the keyboard; closing the keyboard restores the full-height page.",
    "requires": ["device"]
  },
  {
    "key": "mobile-overlays.keyboard-form",
    "title": "A user fills in a form field near the bottom of a page on a phone",
    "expected": "The app bar stays at the top while the keyboard is open, the form still scrolls to every field, and the page returns to full height without a blank gap after the keyboard closes.",
    "requires": ["device"]
  },
  {
    "key": "mobile-overlays.swipe-close",
    "title": "A user drags a side drawer or a bottom panel toward its edge",
    "expected": "The panel follows the finger. It slides back after a short drag and closes after a drag past half its size or a quick flick."
  },
  {
    "key": "mobile-overlays.swipe-unsaved",
    "title": "A user drags a drawer closed with unsaved input",
    "expected": "The drawer slides back and asks whether to discard the changes. Keep editing preserves the input, and Discard closes the drawer."
  },
  {
    "key": "mobile-overlays.swipe-submitting",
    "title": "A user drags a drawer while its form is being saved",
    "expected": "The drawer slides back and stays open without a question until the save finishes."
  },
  {
    "key": "mobile-overlays.swipe-stacked",
    "title": "A user drags a picker closed over a form",
    "expected": "Only the picker closes. The form below stays open with everything already filled in."
  },
  {
    "key": "mobile-overlays.swipe-scroll",
    "title": "A user scrolls a wide table inside a drawer sideways",
    "expected": "The table scrolls and the drawer stays open, even when the table is already at its left edge."
  },
  {
    "key": "mobile-overlays.saving-stays-open",
    "title": "A user tries to close a dialog or drawer while its form is being saved",
    "expected": "The user form, department editing and removal, and Add runtime stay open for Escape, the close button and browser Back until the save finishes. When the save fails, the panel shows why and still has the entered values."
  }
]
```
