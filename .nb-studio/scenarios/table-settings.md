---
function: Table settings
---

```json
[
  {
    "key": "table-settings.arrange-columns",
    "title": "A person arranges a list's columns for themselves",
    "expected": "After hiding a column, moving another, renaming one and dragging a column's width in the Table settings drawer, the list shows that arrangement at once and still shows it after a reload; a colleague opening the same list sees it unchanged.",
    "permission": true
  },
  {
    "key": "table-settings.default-filter",
    "title": "A person makes a list open with their own default filter",
    "expected": "The list opens showing only the rows that meet the conditions set under Default filter, with a dashed \"Default range\" note naming them beside the search box.",
    "permission": false
  },
  {
    "key": "table-settings.quick-changes",
    "title": "A person changes several table settings in quick succession",
    "expected": "After quickly changing the sort, the default filter and the row height one after another in the Table settings drawer and then reloading the page, the list opens with all three changes in effect together.",
    "permission": false
  },
  {
    "key": "table-settings.retry-save",
    "title": "A person saves a table settings change again after it failed to save",
    "expected": "An error message with Retry shows in the corner of the page; after Retry, a single \"Saved\" message takes its place and goes away by itself, and the change is still there after a reload.",
    "permission": false
  },
  {
    "key": "table-settings.restore-defaults",
    "title": "A person restores a list's default arrangement",
    "expected": "After Restore defaults, the list shows the everyone default, or the list's own columns when there is none, and the Table settings button no longer shows the dot for personal settings; it stays that way on the next visit, even when a change was still being saved at the time.",
    "permission": false
  },
  {
    "key": "table-settings.everyone-default",
    "title": "An administrator makes an arrangement everyone's default",
    "expected": "After Set as default for everyone, a person without settings of their own opens the list with those columns, sort and filter; a person with their own settings still sees theirs. Someone without the publish permission is not offered the button.",
    "permission": true
  },
  {
    "key": "table-settings.export",
    "title": "A person exports the rows a list shows",
    "expected": "Export downloads a CSV file with the visible columns under their display names and only the rows that meet the current conditions, search and sort.",
    "permission": false
  },
  {
    "key": "table-settings.not-granted",
    "title": "A person without the table settings permission uses a list",
    "expected": "The list shows no Table settings button and behaves as before; a direct save of settings is refused with a permission error.",
    "permission": true
  },
  {
    "key": "table-settings.grant-in-roles",
    "title": "An administrator grants table settings to a role",
    "expected": "Editing a role on Roles and permissions shows a Table settings object with Use table settings and Set everyone's table default, and members of a role granted Use table settings see the Table settings button on lists that offer it. Use table settings allows personal changes. Setting the default for everyone still requires a separate grant.",
    "permission": true
  },
  {
    "key": "table-settings.not-registered",
    "title": "An application that has not turned table settings on works as before",
    "expected": "In a new or upgraded application, a list such as Users keeps its own search, Filters and Sort with no Table settings or Export button, and editing a role on Roles and permissions shows no Table settings object.",
    "permission": false
  },
  {
    "key": "table-settings.switch-lists",
    "title": "A person moves back and forth between lists",
    "expected": "On the first visit to a list the Table settings button is visible but disabled until the list's settings are read, and nothing else in the toolbar moves; returning to a list shows the button ready at once.",
    "permission": false
  },
  {
    "key": "table-settings.return-while-saving",
    "title": "A person returns to a list while their last change is still being saved",
    "expected": "The list shows the change at once on returning, and still shows it after the save finishes, on the next visit and after a reload.",
    "permission": false
  },
  {
    "key": "table-settings.leave-resize",
    "title": "A person leaves a list during a column resize",
    "expected": "Returning to the list shows the last saved width even if the person released the pointer after leaving."
  }
]
```
