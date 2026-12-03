---
'@nocobase/app-template-default': minor
'@nocobase/app-template-examples': minor
'@nocobase/app-skills': patch
---

Add three optional extension points to the preinstalled `DataTable`. `searchBox` renders the table's own search box from its props; `conditions` adds a Filter button with one removable tag per temporary filter condition the page keeps; `views` lets a table-settings extension decide the columns' order, visibility, display names and widths, freeze leading columns, set the row density, resize columns from their headers, place its controls on the toolbar and show phone cards with the visible columns. A table that passes none of them renders and behaves exactly as before. An existing application needs the new `conditions.tsx`, the updated `data-table.tsx` and the new `dataTable` translation keys only when one of its tables turns on table settings; the `nocobase-app-upgrade` Skill describes merging them then. The UI Library catalog in the `nocobase-app-development` Skill describes the new props.
