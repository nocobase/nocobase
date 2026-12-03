---
'@nocobase/app-template-default': minor
'@nocobase/app-template-examples': minor
'@nocobase/app-skills': patch
---

Add three optional extension points to the preinstalled `DataTable`. `searchBox` renders the table's own search box from its props; `conditions` adds a Filter button with one removable tag per temporary filter condition the page keeps; `views` lets a table-settings extension decide the columns' order, visibility, display names and widths, freeze leading columns, set the row density, resize columns from their headers, place its controls on the toolbar and show phone cards with the visible columns. A table that passes none of them renders and behaves exactly as before. Existing applications receive the new `conditions.tsx` file and the updated `data-table.tsx` through the template upgrade's source reconciliation, together with the new `dataTable` translation keys. The UI Library catalog in the `nocobase-app-development` Skill describes the new props.
