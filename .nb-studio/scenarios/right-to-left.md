---
function: Right-to-left layout
---

```json
[
  {
    "key": "right-to-left.shell",
    "title": "A user switches the application to a right-to-left language",
    "expected": "In an application that offers a language such as Persian, the sidebar moves to the right edge with its border towards the page, expanded and collapsed alike; the page fills the rest of the window without overlap or a blank strip, and the breadcrumb and header buttons are mirrored. Switching back to English restores the left-hand layout."
  },
  {
    "key": "right-to-left.agent-panel",
    "title": "A user resizes the chat panel in a right-to-left language",
    "expected": "The chat panel sits at the left edge, clear of the sidebar; dragging its inner edge to the right, or pressing the right arrow key on it, makes it wider, and the opposite makes it narrower."
  },
  {
    "key": "right-to-left.navigation-drawer",
    "title": "A user on a phone dismisses the navigation drawer in a right-to-left language",
    "expected": "The drawer slides in from the right, follows a drag to the right and disappears, without the page scrolling sideways."
  }
]
```
